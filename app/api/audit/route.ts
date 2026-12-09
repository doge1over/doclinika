import { NextRequest, NextResponse } from 'next/server'
import { getClientIP, getSession, getTokenFromHeaders, hasPermission } from '@/lib/auth'
import { readAudit, writeAudit, type AuditRestoreSource } from '@/lib/audit'
import { auditRestoreKey, getAuditRestore, prepareAuditRestore, AuditRestoreConflict } from '@/lib/audit-restore'
import { createBackup, ensureDailyBackup } from '@/lib/backups'

export async function GET(req: NextRequest) {
  const user = getSession(getTokenFromHeaders(req.headers))
  if (!hasPermission(user, 'audit')) return NextResponse.json({ error: 'Недостаточно прав для просмотра журнала действий' }, { status: 403 })
  const entries = readAudit(Number(req.nextUrl.searchParams.get('limit')) || 500)
  const restored = new Set(entries.flatMap(entry => entry.restoredFrom && !entry.restoredFrom.partial ? [auditRestoreKey(entry.restoredFrom)] : []))
  return NextResponse.json(entries.map(entry => ({
    ...entry,
    restorableChangeIndexes: (entry.changes ?? []).flatMap((_, changeIndex) => {
      const key = auditRestoreKey({ eventId: entry.id, changeIndex })
      return !restored.has(key) && getAuditRestore(entry, changeIndex, user) ? [changeIndex] : []
    }),
  })), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: NextRequest) {
  const user = getSession(getTokenFromHeaders(req.headers))
  if (!user || !hasPermission(user, 'audit')) return NextResponse.json({ error: 'Недостаточно прав для восстановления записи.' }, { status: 403 })
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return NextResponse.json({ error: 'Ожидался запрос в формате JSON.' }, { status: 415 })
  }
  const source: Partial<AuditRestoreSource> | null = await req.json().catch(() => null)
  if (typeof source?.eventId !== 'string' || typeof source.changeIndex !== 'number' || !Number.isSafeInteger(source.changeIndex) || source.changeIndex < 0) {
    return NextResponse.json({ error: 'Выберите изменение для восстановления.' }, { status: 400 })
  }
  const { eventId, changeIndex } = source as AuditRestoreSource
  const entries = readAudit(2000)
  const index = entries.findIndex(entry => entry.id === eventId)
  if (index === -1) return NextResponse.json({ error: 'Событие не найдено в журнале.' }, { status: 404 })
  const restore = getAuditRestore(entries[index], changeIndex, user)
  if (!restore) return NextResponse.json({ error: 'Для этого изменения восстановление недоступно.' }, { status: 403 })

  try {
    const prepared = prepareAuditRestore(restore, entries[index], entries.slice(0, index))
    ensureDailyBackup()
    createBackup('change', user.username)
    prepared.save()
    try {
      const skipped = prepared.skippedFields.length ? ` Более свежие правки сохранены в полях: ${prepared.skippedFields.join(', ')}.` : ''
      writeAudit(user, 'content_restored', restore.section, getClientIP(req.headers), restore.change.id,
        [`Восстановление по событию ${eventId}.${skipped}`, prepared.note].filter(Boolean).join(' '),
        prepared.changes, { eventId, changeIndex, ...(skipped ? { partial: true } : {}) })
    } catch (error) {
      prepared.undoSave()
      throw error
    }
    return NextResponse.json({ success: true, skippedFields: prepared.skippedFields, note: prepared.note })
  } catch (error) {
    if (error instanceof AuditRestoreConflict) return NextResponse.json({ error: error.message }, { status: 409 })
    console.error('Audit restore failed', error)
    return NextResponse.json({ error: 'Не удалось восстановить предыдущую версию.' }, { status: 500 })
  }
}
