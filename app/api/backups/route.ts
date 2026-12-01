import { NextRequest, NextResponse } from 'next/server'
import { createBackup, deleteBackup, ensureDailyBackup, listBackups, restoreBackup } from '@/lib/backups'
import { getClientIP, getSession, getTokenFromHeaders, hasPermission } from '@/lib/auth'
import { writeAudit } from '@/lib/audit'
import { captureContentAuditState, diffContentAuditState } from '@/lib/audit-content'
import { auditChangeSummary } from '@/lib/audit-diff'
import { createUploadBackup, deleteUploadBackup, isUploadBackup, listCurrentUploads, listPublicFiles, listUploadBackups, removeCurrentUpload, restoreUploadBackup } from '@/lib/upload-backups'

function requireAdmin(req: NextRequest) {
  const user = getSession(getTokenFromHeaders(req.headers))
  return hasPermission(user, 'backups') ? user : null
}

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get('kind')
  const headers = { 'Cache-Control': 'no-store' }
  try {
    if (!requireAdmin(req)) return NextResponse.json({ error: 'Доступ только администратору' }, { status: 403, headers })
    if (kind === 'public-files') return NextResponse.json(listPublicFiles(), { headers })
    if (kind === 'current-uploads') return NextResponse.json(listCurrentUploads(), { headers })
    if (kind === 'uploads') return NextResponse.json(listUploadBackups(), { headers })
    try { ensureDailyBackup() } catch { /* listing must remain available if daily maintenance fails */ }
    return NextResponse.json(listBackups(), { headers })
  } catch (error) {
    console.error('Failed to list backups:', kind, error)
    return NextResponse.json({ error: 'Сервер не смог прочитать список' }, { status: 500, headers })
  }
}

export async function POST(req: NextRequest) {
  const user = requireAdmin(req)
  if (!user) return NextResponse.json({ error: 'Доступ только администратору' }, { status: 403 })
  let body: { action?: string; id?: string; name?: string; keepBackup?: boolean }
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 }) }

  try {
    if (body.action === 'create' || body.action === 'create-uploads') {
      const backup = body.action === 'create-uploads'
        ? await createUploadBackup(user.username)
        : createBackup('manual', user.username)
      writeAudit(user, 'backup_created', 'backups', getClientIP(req.headers), backup.id)
      return NextResponse.json({ success: true, backup })
    }
    if (body.action === 'delete-upload' && typeof body.name === 'string') {
      const backup = removeCurrentUpload(body.name, user.username, body.keepBackup !== false)
      writeAudit(user, 'file_deleted', 'backups', getClientIP(req.headers), body.name, backup?.id)
      return NextResponse.json({ success: true, backup })
    }
    if (body.action === 'restore' && typeof body.id === 'string') {
      if (isUploadBackup(body.id)) {
        const restored = restoreUploadBackup(body.id)
        writeAudit(user, 'backup_restored', 'backups', getClientIP(req.headers), restored.id, restored.createdAt)
        return NextResponse.json({ success: true, restored: { id: restored.id, createdAt: restored.createdAt } })
      }
      const before = captureContentAuditState()
      const restored = restoreBackup(body.id, user.username)
      const changes = diffContentAuditState(before, captureContentAuditState())
      writeAudit(user, 'backup_restored', 'backups', getClientIP(req.headers), restored.id, `${restored.createdAt}; ${auditChangeSummary(changes)}`, changes)
      return NextResponse.json({ success: true, restored: { id: restored.id, createdAt: restored.createdAt } })
    }
    return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Операция с резервной копией не выполнена'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const user = requireAdmin(req)
  if (!user) return NextResponse.json({ error: 'Доступ только администратору' }, { status: 403 })
  let body: { id?: string }
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 }) }
  if (typeof body.id !== 'string' || !body.id) return NextResponse.json({ error: 'Не указана резервная копия' }, { status: 400 })
  try {
    const deleted = isUploadBackup(body.id) ? deleteUploadBackup(body.id) : deleteBackup(body.id)
    writeAudit(user, 'backup_deleted', 'backups', getClientIP(req.headers), deleted.id, deleted.createdAt)
    return NextResponse.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось удалить резервную копию'
    return NextResponse.json({ error: message }, { status: 404 })
  }
}
