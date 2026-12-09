'use client'
import AdminSectionLayout from '@/components/AdminSectionLayout'
import { useCallback, useEffect, useState } from 'react'
import type { AuditEntry, AuditRestoreSource } from '@/lib/audit'
import type { AuditChange } from '@/lib/audit-diff'
import AuditChangeDetails from '@/components/AuditChangeDetails'
import { auditActionLabels, auditSectionLabels, auditFieldLabels, auditKindLabels, auditRestoreLabels } from '@/lib/audit-labels'

function localDay(timestamp: string) { const date = new Date(timestamp); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
function legacyKind(action: string) { return action.endsWith('_deleted') ? 'deleted' : action.endsWith('_created') || action === 'file_uploaded' ? 'added' : action.endsWith('_updated') ? 'updated' : '' }
type AuditRow = AuditEntry & { restorableChangeIndexes: number[] }

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditRow[]>([]), [error, setError] = useState(''), [loading, setLoading] = useState(false)
  const [restoring, setRestoring] = useState<AuditRestoreSource | null>(null)
  const [restoreResult, setRestoreResult] = useState<{ source: AuditRestoreSource; message: string; failed?: boolean } | null>(null)
  const [query, setQuery] = useState(''), [section, setSection] = useState(''), [user, setUser] = useState(''), [kind, setKind] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState(''), [page, setPage] = useState(1)
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { const response = await fetch('/api/audit?limit=2000', { cache: 'no-store' }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Не удалось загрузить журнал'); setEntries(data) }
    catch (error) { setError(error instanceof Error ? error.message : 'Не удалось загрузить журнал') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  useEffect(() => { setPage(1) }, [query, section, user, kind, from, to])
  async function restoreVersion(source: AuditRestoreSource, change: AuditChange) {
    if (restoring || !window.confirm(`${auditRestoreLabels[change.kind]} для «${change.title}»? Более свежие правки будут сохранены.`)) return
    setRestoring(source)
    setRestoreResult(null)
    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(source),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось восстановить предыдущую версию.')
      const skipped = data.skippedFields as string[]
      const messages = skipped.length
        ? [`Часть изменения восстановлена. Более свежие правки сохранены в полях: ${skipped.join(', ')}.`]
        : [change.kind === 'added' ? 'Добавление отменено.' : change.kind === 'moved' ? 'Порядок восстановлен.' : 'Запись восстановлена.']
      if (data.note) messages.push(data.note)
      setRestoreResult({ source, message: messages.join(' ') })
      await load()
    } catch (error) {
      setRestoreResult({ source, message: error instanceof Error ? error.message : 'Не удалось восстановить предыдущую версию.', failed: true })
    } finally {
      setRestoring(null)
    }
  }
  const filtered = entries.filter(entry => {
    if (section && entry.section !== section && !entry.changes?.some(change => change.section === section)) return false
    if (user && entry.username !== user) return false
    if (kind && !entry.changes?.some(change => change.kind === kind) && legacyKind(entry.action) !== kind) return false
    const day = localDay(entry.timestamp)
    if ((from && day < from) || (to && day > to)) return false
    const haystack = [entry.username, auditActionLabels[entry.action], auditSectionLabels[entry.section], entry.action, entry.section, entry.target, entry.details, JSON.stringify(entry.changes), ...(entry.changes || []).flatMap(change => change.fields.map(field => auditFieldLabels[field.field]))].join(' ').toLocaleLowerCase('ru').replaceAll('ё', 'е')
    return query.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim().split(/\s+/).every(word => haystack.includes(word))
  })
  const pages = Math.max(1, Math.ceil(filtered.length / 30)), currentPage = Math.min(page, pages)
  const reset = () => { setQuery(''); setSection(''); setUser(''); setKind(''); setFrom(''); setTo('') }
  return <AdminSectionLayout active="audit"><div className="audit-page"><header><div><h1>Подробный журнал изменений</h1><button disabled={loading || !!restoring} onClick={() => void load()}>{loading ? 'Загрузка…' : 'Обновить'}</button></div></header>
    <section>
      <p className="intro">Кто, когда и что добавил, изменил или удалил. Раскройте событие, чтобы сравнить значения до и после. Показываются последние 2000 событий.</p>
      <div className="filters">
        <label className="search">Поиск<input aria-label="Поиск по журналу" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Название записи, пользователь, старый или новый текст…" /></label>
        <label>Раздел<select aria-label="Раздел журнала" value={section} onChange={event => setSection(event.target.value)}><option value="">Все разделы</option>{Object.entries(auditSectionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Действие<select aria-label="Действие журнала" value={kind} onChange={event => setKind(event.target.value)}><option value="">Все действия</option>{Object.entries(auditKindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Пользователь<select aria-label="Пользователь журнала" value={user} onChange={event => setUser(event.target.value)}><option value="">Все пользователи</option>{[...new Set(entries.map(entry => entry.username))].sort().map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        <label>С даты<input aria-label="С даты" type="date" value={from} onChange={event => setFrom(event.target.value)} /></label><label>По дату<input aria-label="По дату" type="date" value={to} onChange={event => setTo(event.target.value)} /></label>
        <button className="secondary" onClick={reset}>Сбросить фильтры</button>
      </div>
      <p className="count" aria-live="polite">Найдено событий: {filtered.length}</p>
      {error && <p role="alert" className="error">{error}</p>}
      {!loading && !error && filtered.length === 0 && <p>По выбранным условиям событий нет.</p>}
      {filtered.slice((currentPage - 1) * 30, currentPage * 30).map(entry => <details key={entry.id} className="event">
        <summary><time>{new Date(entry.timestamp).toLocaleString('ru-RU')}</time><b>{entry.username}</b><span className="action">{auditActionLabels[entry.action] || entry.action}</span><span>{auditSectionLabels[entry.section] || entry.section}</span><small>{entry.changes?.length ? `${entry.changes.length} записей` : entry.target || 'Подробности'}</small></summary>
        <div className="event-body"><p className="meta">Пользователь: <b>{entry.username}</b> · IP: {entry.ip} · ID события: {entry.id}</p>{entry.target && <p className="target">Объект: {entry.target}</p>}{entry.details && <p>{entry.details}</p>}
          {entry.changes ? entry.changes.length ? entry.changes.map((change, index) => {
            if (kind && change.kind !== kind) return null
            const result = restoreResult?.source.eventId === entry.id && restoreResult.source.changeIndex === index ? restoreResult : null
            return <div key={`${change.id}-${index}`}>
              <AuditChangeDetails
                change={change}
                onRestore={entry.restorableChangeIndexes.includes(index) ? () => void restoreVersion({ eventId: entry.id, changeIndex: index }, change) : undefined}
                restoreDisabled={loading || !!restoring}
                restoring={restoring?.eventId === entry.id && restoring.changeIndex === index}
              />
              {result && <p role={result.failed ? 'alert' : 'status'} className={result.failed ? 'error' : 'restore-success'}>{result.message}</p>}
            </div>
          }) : <p className="legacy">Сохранено без изменений в записях.</p> : <p className="legacy">Для этого события подробное сравнение не записывалось.</p>}
        </div>
      </details>)}
      {pages > 1 && <nav aria-label="Страницы журнала"><button className="secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>← Назад</button><span>{currentPage} из {pages}</span><button className="secondary" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Далее →</button></nav>}
    </section>
    <style jsx>{`.audit-page{color:#172033;font-family:Arial;min-width:0}header{margin-bottom:22px}header>div,.audit-page>section{max-width:none;margin:0;padding:0}header>div{display:flex;align-items:center;gap:20px}header a{color:#fdba74;text-decoration:none;font-weight:700;font-size:13px}h1{font-size:24px;margin:0;flex:1;color:#172033}button{background:#F28F20;color:white;border:0;border-radius:8px;padding:10px 15px;font-weight:700;cursor:pointer}button:disabled{opacity:.5;cursor:default}.secondary{border:1px solid #cbd5e1;background:white;color:#146fa8}.intro{font-size:13px;color:#526173;line-height:1.6}.filters{display:flex;align-items:end;flex-wrap:wrap;gap:14px;background:white;padding:18px;border:1px solid #dce4ed;border-radius:12px}label{font-size:12px;font-weight:600;min-width:145px}.search{flex:1;min-width:280px}input,select{display:block;box-sizing:border-box;width:100%;padding:10px;margin-top:6px;border:1px solid #cbd5e1;border-radius:8px;background:white;color:#172033;font:inherit;font-weight:400}.count{font-size:12px;color:#64748b}.event{margin:12px 0;border:1px solid #dce4ed;border-radius:12px;background:white;overflow:hidden}.event>summary{display:flex;align-items:center;gap:14px;flex-wrap:wrap;cursor:pointer;padding:17px;font-size:13px}.event>summary:before{content:'▸';color:#146fa8}.event[open]>summary:before{content:'▾'}.event>summary time{font-size:12px;color:#526173}.action{padding:5px 8px;border-radius:6px;background:#fff7ed;color:#9a4d08}.event>summary small{margin-left:auto;color:#526173;font-size:11px;max-width:300px;overflow-wrap:anywhere}.event-body{padding:18px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:13px}.meta{font-size:11px;color:#64748b;overflow-wrap:anywhere}.target{overflow-wrap:anywhere}.legacy{color:#64748b;font-size:12px}.error{background:#fef2f2;padding:14px;border-radius:8px;color:#b91c1c}nav{display:flex;align-items:center;justify-content:center;gap:16px;margin:20px 0;font-size:13px}@media(max-width:650px){header>div,.audit-page>section{padding:0}header>div{flex-wrap:wrap}h1{order:-1;flex-basis:100%;font-size:21px}.filters label,.search{width:100%;min-width:0}.event>summary{gap:10px}.event>summary small{width:100%;margin-left:0}.event-body{padding:12px}}`}</style>
    <style jsx>{`.restore-success{background:#ecfdf5;color:#166534;border-radius:8px;padding:12px}`}</style>
  </div></AdminSectionLayout>
}
