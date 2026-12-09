import { isDeepStrictEqual } from 'node:util'
import type { AuditEntry, AuditRestoreSource } from './audit'
import { diffAuditRecords, type AuditChange, type AuditPlacement } from './audit-diff'
import { auditFieldLabels } from './audit-labels'
import { hasPermission, type SessionUser } from './auth'
import { readContentSnapshotBefore } from './backups'
import { isSection, readSection, saveSection, type ContentItem, type ManagedSection } from './content'
import { getNews, saveNews, sortByDate, type NewsItem } from './news-storage'
import { publicationReferencedAnchors } from './publications'

type RestoreSection = ManagedSection | 'news'
type RestoreSelection = { change: AuditChange; section: RestoreSection; fields: string[] }

const contentActions = new Set(['content_saved', 'content_restored', 'backup_restored', 'news_created', 'news_updated', 'news_deleted', 'news_imported'])
const protectedField = /password|salt|secret|token|authorization|cookie|^(constructor|prototype|__proto__)$/i

export class AuditRestoreConflict extends Error {}

export function auditRestoreKey({ eventId, changeIndex }: AuditRestoreSource) {
  return `${eventId}:${changeIndex}`
}

function containsRedaction(value: unknown): boolean {
  if (value === '[скрыто]') return true
  return Boolean(value && typeof value === 'object' && Object.values(value).some(containsRedaction))
}

export function getAuditRestore(entry: AuditEntry, changeIndex: number, user: SessionUser | null): RestoreSelection | null {
  const change = entry.changes?.[changeIndex]
  if (!change || !contentActions.has(entry.action)) return null
  const section = change.section ?? entry.section
  if (section !== entry.section && entry.action !== 'backup_restored') return null
  if (section !== 'news' && !isSection(section)) return null
  if (!hasPermission(user, section)) return null

  const { before, after, kind } = change
  if ((kind !== 'added' && before?.id !== change.id) || (kind !== 'deleted' && after?.id !== change.id)) return null
  if ((kind === 'added' || kind === 'deleted') && containsRedaction(before ?? after)) return null
  const fields = change.fields.map(({ field }) => field).filter(field => {
    if (field === '_position') return section !== 'news'
    return !['id', 'pageId', 'anchorId'].includes(field) && /^[A-Za-z_][A-Za-z0-9_]*$/.test(field) &&
      !protectedField.test(field) && !containsRedaction(before?.[field]) && !containsRedaction(after?.[field])
  })
  if ((kind === 'updated' || kind === 'moved') && !fields.length) return null
  return { change, section, fields }
}

function recordedPosition(change: AuditChange, side: 'before' | 'after'): AuditPlacement | undefined {
  const placement = side === 'before' ? change.beforePlacement : change.afterPlacement
  if (placement) return placement
  const rank = change.fields.find(field => field.field === '_position')?.[side]
  return typeof rank === 'number' && Number.isSafeInteger(rank) && rank > 0 ? { index: rank - 1 } : undefined
}

function neighbors(records: ContentItem[], placement: AuditPlacement) {
  return {
    previous: records.findIndex(item => item.id === placement.previousId),
    next: records.findIndex(item => item.id === placement.nextId),
  }
}

function matchesPosition(records: ContentItem[], index: number, placement: AuditPlacement) {
  const { previous, next } = neighbors(records, placement)
  if (previous < 0 && next < 0) return index === placement.index
  return index > previous && (next < 0 || index < next)
}

function insertionIndex(records: ContentItem[], placement: AuditPlacement) {
  const { previous, next } = neighbors(records, placement)
  if (previous >= 0 && next >= 0 && previous >= next) return null
  if (next >= 0) return next
  if (previous >= 0) return previous + 1
  return Math.min(placement.index, records.length)
}

function deletedPosition(restore: RestoreSelection, timestamp: string, inScope: (item: ContentItem) => boolean) {
  const { change, section } = restore
  const saved = recordedPosition(change, 'before')
  if (saved || section === 'news') return saved

  try {
    const snapshot = readContentSnapshotBefore(timestamp)
    const records = snapshot && JSON.parse(snapshot)?.[section]
    if (!Array.isArray(records)) return undefined
    const scoped = (records as ContentItem[]).filter(inScope)
    const index = scoped.findIndex(item => isDeepStrictEqual(item, change.before))
    if (index >= 0) return { index, previousId: scoped[index - 1]?.id, nextId: scoped[index + 1]?.id }
  } catch { /* A missing or damaged backup has no usable position. */ }
}

function validateRecord(section: RestoreSection, previous: ContentItem | undefined, record: ContentItem | undefined, records: ContentItem[]) {
  if (section === 'news' && record && ['date', 'title', 'content', 'excerpt'].some(field => typeof record[field] !== 'string')) {
    throw new AuditRestoreConflict('В выбранной версии новости не хватает данных для восстановления.')
  }
  if (section === 'education') {
    if (record?.parentId && !records.some(item => item.id === record.parentId && item._group === 'education-section')) {
      throw new AuditRestoreConflict('Раздел, к которому относилась запись, больше не существует.')
    }
    if (previous?._group === 'education-section' && record?._group !== previous._group && records.some(item => item.parentId === previous.id)) {
      throw new AuditRestoreConflict('У раздела есть связанные записи. Сначала переместите их.')
    }
  }
  if (section === 'publications') {
    if (record?.anchorId && records.some(item => item.id !== record.id && item.anchorId === record.anchorId)) {
      throw new AuditRestoreConflict('Адрес публикации уже используется другой записью.')
    }
    if (!record && typeof previous?.anchorId === 'string' && publicationReferencedAnchors.includes(previous.anchorId)) {
      throw new AuditRestoreConflict('На публикацию ведёт ссылка с сайта.')
    }
  }
}

function restoreEditedFields(restore: RestoreSelection, records: ContentItem[], index: number) {
  const { change, section, fields } = restore
  const current = records[index]
  const restored = { ...current }
  const skipped: string[] = []
  const relatedFields = section === 'news' ? ['content', 'excerpt']
    : section === 'publications' ? ['text', 'richText', 'documents']
    : section === 'education' ? ['text', 'richText'] : []
  for (const field of fields) {
    if (field === '_position' || isDeepStrictEqual(current[field], change.before?.[field])) continue
    const watched = relatedFields.includes(field) ? relatedFields : [field]
    if (watched.some(key => !isDeepStrictEqual(current[key], change.after?.[key]))) {
      skipped.push(field)
      continue
    }
    if (Object.hasOwn(change.before!, field)) restored[field] = change.before![field]
    else delete restored[field]
  }
  records[index] = restored

  const before = recordedPosition(change, 'before')
  const after = recordedPosition(change, 'after')
  if (fields.includes('_position') && before && after && !matchesPosition(records, index, before)) {
    const others = records.filter(item => item.id !== change.id)
    const target = matchesPosition(records, index, after) ? insertionIndex(others, before) : null
    if (target === null) skipped.push('_position')
    else {
      records.splice(index, 1)
      records.splice(target, 0, restored)
    }
  }
  return skipped
}

export function prepareAuditRestore(restore: RestoreSelection, event: AuditEntry, newerEntries: AuditEntry[]) {
  const { section, change } = restore
  const all = section === 'news' ? getNews() as unknown as ContentItem[] : readSection(section)
  const pageId = section === 'publications' ? (change.before ?? change.after)?.pageId : undefined
  const inScope = (item: ContentItem) => pageId === undefined || item.pageId === pageId
  const previous = all.filter(inScope)
  const restored = [...previous]
  const index = restored.findIndex(item => item.id === change.id)
  const current = restored[index]
  let skipped: string[] = []
  let note: string | undefined

  if (change.kind === 'deleted') {
    if (all.some(item => item.id === change.id)) throw new AuditRestoreConflict('Запись с таким ID уже существует.')
    const record = change.before as ContentItem
    const placement = deletedPosition(restore, event.timestamp, inScope)
    const target = placement ? insertionIndex(restored, placement) : null
    if (target === null && section !== 'news') note = 'Запись добавлена в конец списка. Прежнюю позицию нельзя безопасно восстановить.'
    restored.splice(target ?? restored.length, 0, record)
  } else {
    if (!current) throw new AuditRestoreConflict('Запись больше не существует.')
    if (change.kind === 'added') {
      if (!isDeepStrictEqual(current, change.after)) throw new AuditRestoreConflict('После добавления запись была изменена. Сначала восстановите более поздние изменения.')
      if (newerEntries.some(entry => entry.changes?.some(item => item.id === change.id && (item.section ?? entry.section) === section && item.fields.some(field => field.field === '_position')))) {
        throw new AuditRestoreConflict('После добавления изменился порядок этой записи. Отмена затронула бы более свежие изменения.')
      }
      restored.splice(index, 1)
    } else {
      skipped = restoreEditedFields(restore, restored, index)
    }
  }

  if (section === 'news') sortByDate(restored as unknown as NewsItem[])
  validateRecord(section, current, restored.find(item => item.id === change.id), restored)
  const changes = diffAuditRecords(previous, restored, section).filter(item => item.id === change.id)
  if (!changes.length) throw new AuditRestoreConflict(skipped.length
    ? 'Затронутые поля уже изменились. Восстановление затронуло бы более свежие правки.'
    : 'Запись уже соответствует предыдущей версии.')

  let offset = 0
  const updated = all.flatMap(item => {
    if (!inScope(item)) return [item]
    return offset < restored.length ? [restored[offset++]] : []
  })
  const last = updated.findLastIndex(inScope)
  updated.splice(last < 0 ? updated.length : last + 1, 0, ...restored.slice(offset))
  const save = (records: ContentItem[]) => section === 'news'
    ? saveNews(records as unknown as NewsItem[])
    : saveSection(section, records)
  return {
    changes,
    skippedFields: skipped.map(field => auditFieldLabels[field] || field),
    note,
    save: () => save(updated),
    undoSave: () => save(all),
  }
}
