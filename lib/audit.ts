import fs from 'fs'
import path from 'path'
import type { SessionUser } from './auth'
import type { AuditChange } from './audit-diff'

const AUDIT_FILE = path.join(process.cwd(), 'data', 'audit.log')
export interface AuditRestoreSource { eventId: string; changeIndex: number; partial?: boolean }
export interface AuditEntry { id:string; timestamp:string; userId:string; username:string; action:string; section:string; target?:string; ip:string; details?:string; changes?: AuditChange[]; restoredFrom?: AuditRestoreSource }

export function writeAudit(user: SessionUser | null, action: string, section: string, ip: string, target?: string, details?: string, changes?: AuditChange[], restoredFrom?: AuditRestoreSource) {
  const entry: AuditEntry = { id: crypto.randomUUID(), timestamp: new Date().toISOString(), userId: user?.id || 'anonymous', username: user?.username || 'anonymous', action, section, target, ip, details, ...(changes ? { changes } : {}), ...(restoredFrom ? { restoredFrom } : {}) }
  fs.mkdirSync(path.dirname(AUDIT_FILE), { recursive: true })
  fs.appendFileSync(AUDIT_FILE, `${JSON.stringify(entry)}\n`, { encoding: 'utf8', mode: 0o600 })
}
export function readAudit(limit = 500): AuditEntry[] {
  try { return fs.readFileSync(AUDIT_FILE,'utf8').split('\n').filter(Boolean).reverse().flatMap(line => { try { const entry = JSON.parse(line); return entry && typeof entry.id === 'string' && typeof entry.timestamp === 'string' ? [entry as AuditEntry] : [] } catch { return [] } }).slice(0, Math.min(Math.max(limit,1),2000)) } catch { return [] }
}
