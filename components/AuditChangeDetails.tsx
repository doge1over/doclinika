'use client'
import type { AuditChange } from '@/lib/audit-diff'
import { auditFieldLabels, auditKindLabels, auditRestoreLabels, auditSectionLabels } from '@/lib/audit-labels'
import { adminGroupLabels } from '@/lib/admin-content-filters'
import { readEducationRichText } from '@/lib/education-rich-text'
import { readEducationDocument, educationDocumentText } from '@/lib/education-rich-document'

function display(value: unknown, field: string): string {
  if (value === undefined || value === null) return '—'
  if (typeof value === 'boolean') return value ? 'Да' : 'Нет'
  if (field === 'richText' && typeof value === 'string') {
    const rich=readEducationDocument(value)
    if(rich)return educationDocumentText(rich.nodes)+'\n\nРазметка:\n'+JSON.stringify(rich,null,2)
    const parts = readEducationRichText(value)
    if (parts) return parts.map(part => `${part.bold ? '[Жирный] ' : ''}${part.text}${part.url ? ` → ${part.url}` : ''}${part.documentId ? ` (документ ${part.documentId})` : ''}`).join('')
  }
  if (field === '_group' || field === 'category') return adminGroupLabels[String(value)] || String(value)
  if (field === 'role') return value === 'admin' ? 'Администратор' : 'Редактор'
  if (field === 'page') return value === 'organization' ? 'Сведения об образовательной организации' : value === 'center' ? 'Программы обучения' : String(value)
  if (field === 'permissions' && Array.isArray(value)) return value.map(section => auditSectionLabels[String(section)] || section).join(', ')
  return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
}
export default function AuditChangeDetails({ change, onRestore, restoreDisabled, restoring }: {
  change: AuditChange
  onRestore?: () => void
  restoreDisabled?: boolean
  restoring?: boolean
}) {
  return <article className={change.kind}>
    <h3><span>{auditKindLabels[change.kind]}</span>{change.title}</h3>
    <p className="meta">{change.section && `${auditSectionLabels[change.section] || change.section} · `}ID: {change.id}</p>
    <div className="fields"><table><thead><tr><th>Поле</th><th>Было</th><th>Стало</th></tr></thead><tbody>{change.fields.map((field, index) => <tr key={`${field.field}-${index}`}><th scope="row">{auditFieldLabels[field.field] || field.field}</th><td><pre>{display(field.before, field.field)}</pre></td><td><pre>{display(field.after, field.field)}</pre></td></tr>)}</tbody></table></div>
    {(change.before || change.after) && <details className="snapshot"><summary>Полная запись до и после изменения</summary><div className="snapshots"><section><h4>До</h4><pre>{change.before ? JSON.stringify(change.before, null, 2) : 'Записи не было'}</pre></section><section><h4>После</h4><pre>{change.after ? JSON.stringify(change.after, null, 2) : 'Запись удалена'}</pre></section></div></details>}
    {onRestore && <button type="button" className="restore" onClick={onRestore} disabled={restoreDisabled}>
      {restoring ? 'Выполняется…' : auditRestoreLabels[change.kind]}
    </button>}
    <style jsx>{`.restore{margin-top:14px;padding:8px 12px;border:1px solid #b9cee0;border-radius:8px;background:white;color:#146fa8;font-weight:600;cursor:pointer}.restore:disabled{opacity:.55;cursor:default}`}</style>
    <style jsx>{`article{padding:18px;margin:14px 0;border:1px solid #dce4ed;border-left:4px solid #146fa8;border-radius:10px;background:white;color:#172033}article.deleted{border-left-color:#dc2626}article.added{border-left-color:#16a34a}h3{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:16px;margin:0;overflow-wrap:anywhere}h3 span{font-size:11px;padding:5px 9px;border-radius:6px;background:#edf5fc;color:#146fa8}.deleted h3 span{background:#fef2f2;color:#b91c1c}.added h3 span{background:#f0fdf4;color:#15803d}.meta{font-size:11px;color:#64748b;overflow-wrap:anywhere}.fields{overflow:auto}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:12px}th,td{border:1px solid #e2e8f0;padding:10px;text-align:left;vertical-align:top}th:first-child{width:19%}thead{background:#f1f5f9}tbody th{font-weight:600;overflow-wrap:anywhere}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;max-height:280px;overflow:auto;margin:0;line-height:1.6}td:nth-child(2){background:#fffafa}td:nth-child(3){background:#f8fff9}.snapshot{margin-top:14px;font-size:12px}summary{cursor:pointer;color:#146fa8;font-weight:600}.snapshots{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}.snapshots section{min-width:0;padding:12px;border:1px solid #e2e8f0;border-radius:8px}h4{margin:0 0 8px}@media(max-width:650px){article{padding:12px}.fields table{min-width:620px}.snapshots{grid-template-columns:1fr}}`}</style>
  </article>
}
