export type AuditFieldChange = { field: string; before?: unknown; after?: unknown }
export type AuditPlacement = { index: number; previousId?: string; nextId?: string }
export type AuditChange = { kind: 'added' | 'updated' | 'deleted' | 'moved'; id: string; title: string; section?: string; before?: Record<string, unknown>; after?: Record<string, unknown>; fields: AuditFieldChange[]; beforePlacement?: AuditPlacement; afterPlacement?: AuditPlacement }
const secretKey = /password|salt|secret|token|authorization|cookie/i
function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined).map(([key, entry]) => [key, secretKey.test(key) ? '[скрыто]' : sanitize(entry)]))
  return value
}
function canonical(value: unknown): string {
  if (value && !Array.isArray(value) && typeof value === 'object') return JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, JSON.parse(canonical(item))])))
  return JSON.stringify(value) ?? 'null'
}
export function diffAuditRecords(beforeRecords: readonly object[], afterRecords: readonly object[], section?: string): AuditChange[] {
  const normalize = (items: readonly object[]) => items.map(item => sanitize(item) as Record<string, unknown>)
  const before = normalize(beforeRecords), after = normalize(afterRecords)
  const previous = new Map(before.map(item => [String(item.id), item]))
  const current = new Map(after.map(item => [String(item.id), item]))
  const commonBefore = before.filter(item => current.has(String(item.id))).map(item => String(item.id))
  const commonAfter = after.filter(item => previous.has(String(item.id))).map(item => String(item.id))
  const previousRank = new Map(commonBefore.map((id, index) => [id, index]))
  const currentRank = new Map(commonAfter.map((id, index) => [id, index]))
  const changes: AuditChange[] = []
  const placement = (items: Record<string, unknown>[], index: number): AuditPlacement => {
    const previousId = items[index - 1]?.id
    const nextId = items[index + 1]?.id
    return { index, ...(typeof previousId === 'string' ? { previousId } : {}), ...(typeof nextId === 'string' ? { nextId } : {}) }
  }
  const title = (item: Record<string, unknown>) => String(item.title || item.name || item.username || item.position || item.text || item.id || 'Без названия').slice(0,240)
  for (const [index, item] of before.entries()) if (!current.has(String(item.id))) changes.push({ kind: 'deleted', id: String(item.id), title: title(item), section, before: item, beforePlacement: placement(before, index), fields: Object.entries(item).map(([field, value]) => ({ field, before: value })) })
  for (const item of after) {
    const id = String(item.id), old = previous.get(id)
    if (!old) { changes.push({ kind: 'added', id, title: title(item), section, after: item, fields: Object.entries(item).map(([field, value]) => ({ field, after: value })) }); continue }
    const fields = [...new Set([...Object.keys(old), ...Object.keys(item)])].filter(key => canonical(old[key]) !== canonical(item[key])).map(field => ({ field, before: old[field], after: item[field] }))
    const moved = previousRank.get(id) !== currentRank.get(id)
    const beforePlacement = moved ? placement(before, before.indexOf(old)) : undefined
    const afterPlacement = moved ? placement(after, after.indexOf(item)) : undefined
    if (beforePlacement && afterPlacement) fields.push({ field: '_position', before: beforePlacement.index + 1, after: afterPlacement.index + 1 })
    if (fields.length) changes.push({ kind: fields.every(field => field.field === '_position') ? 'moved' : 'updated', id, title: title(item), section, before: old, after: item, fields, beforePlacement, afterPlacement })
  }
  return changes
}
export function auditChangeSummary(changes: AuditChange[]) {
  return `Добавлено: ${changes.filter(change => change.kind === 'added').length}; изменено: ${changes.filter(change => change.kind === 'updated').length}; удалено: ${changes.filter(change => change.kind === 'deleted').length}; перемещено: ${changes.filter(change => change.kind === 'moved').length}`
}
