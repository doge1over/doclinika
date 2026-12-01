'use client'

import AdminSectionLayout from '@/components/AdminSectionLayout'
import { useCallback, useEffect, useState } from 'react'

type Backup = {
  id: string
  createdAt: string
  reason: 'change' | 'daily' | 'manual' | 'pre_restore'
  actor: string
  size: number
} & ({ sections: string[]; fileCount?: never } | { sections?: never; fileCount: number; fileName?: string; scope?: 'public'; missingUrls?: string[] })

type CurrentUpload = { name: string; size: number; inUse: boolean }
type PublicFile = { name: string; url: string; size: number; upload?: CurrentUpload }

const reasonLabels: Record<Backup['reason'], string> = {
  change: 'Перед изменением',
  daily: 'Ежедневная',
  manual: 'Ручная',
  pre_restore: 'Перед восстановлением',
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`
}

async function readResponse(response: Response, message: string) {
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new Error(data?.error ? `${message}: ${data.error}` : `${message} (HTTP ${response.status})`)
  }
  return data
}

export default function BackupsPage() {
  const [items, setItems] = useState<Backup[]>([])
  const [uploadBackups, setUploadBackups] = useState<Backup[]>([])
  const [publicFiles, setPublicFiles] = useState<PublicFile[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setError('')
    const sources = [
      ['/api/backups', setItems, 'Не удалось загрузить копии контента'],
      ['/api/backups?kind=uploads', setUploadBackups, 'Не удалось загрузить копии файлов'],
      ['/api/backups?kind=public-files', setPublicFiles, 'Не удалось загрузить список файлов сайта'],
    ] as const
    const results = await Promise.allSettled(sources.map(async ([url, setBackups, message]) => {
      const response = await fetch(url, { cache: 'no-store' })
      const data = await readResponse(response, message)
      if (!Array.isArray(data)) throw new Error(`${message}: неверный формат ответа`)
      setBackups(data)
    }))
    const failures = results.flatMap(result => result.status === 'rejected' ? [String(result.reason?.message || result.reason)] : [])
    setError(failures.join('. '))
  }, [])

  useEffect(() => { load().catch(error => setError(error.message)).finally(() => setLoading(false)) }, [load])

  const create = async (action: 'create' | 'create-uploads') => {
    setBusy(action); setError(''); setMessage('')
    try {
      const response = await fetch('/api/backups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
      await readResponse(response, 'Не удалось создать копию')
      setMessage(action === 'create-uploads' ? 'Резервная копия файлов создана' : 'Резервная копия контента создана')
      await load()
    } catch (error) { setError(error instanceof Error ? error.message : 'Ошибка') } finally { setBusy('') }
  }

  const restore = async (backup: Backup) => {
    const date = new Date(backup.createdAt).toLocaleString('ru-RU')
    const prompt = backup.fileCount === undefined
      ? `Восстановить данные из копии от ${date}?\n\nТекущее состояние будет автоматически сохранено, поэтому это действие можно отменить.`
      : `Вернуть недостающие файлы из копии от ${date}? Существующие файлы сохранятся.`
    if (!window.confirm(prompt)) return
    setBusy(backup.id); setError(''); setMessage('')
    try {
      const response = await fetch('/api/backups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'restore', id: backup.id }) })
      await readResponse(response, 'Не удалось восстановить копию')
      setMessage(backup.fileCount === undefined ? `Данные восстановлены из копии от ${date}` : `Копия файлов от ${date} восстановлена`)
      await load()
    } catch (error) { setError(error instanceof Error ? error.message : 'Ошибка') } finally { setBusy('') }
  }

  const remove = async (backup: Backup) => {
    const date = new Date(backup.createdAt).toLocaleString('ru-RU')
    if (!window.confirm(`Удалить резервную копию от ${date}?\n\nЭто действие нельзя отменить.`)) return
    setBusy(`delete-${backup.id}`); setError(''); setMessage('')
    try {
      const response = await fetch('/api/backups', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: backup.id }) })
      await readResponse(response, 'Не удалось удалить копию')
      setMessage(`Резервная копия от ${date} удалена`)
      await load()
    } catch (error) { setError(error instanceof Error ? error.message : 'Ошибка') } finally { setBusy('') }
  }

  const removeUpload = async (file: CurrentUpload, keepBackup: boolean) => {
    const prompt = keepBackup
      ? `Создать копию и удалить «${file.name}» с сайта?`
      : `Удалить «${file.name}» с диска без создания новой копии?`
    if (!window.confirm(prompt)) return
    setBusy(`upload-${file.name}`); setError(''); setMessage('')
    try {
      const response = await fetch('/api/backups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete-upload', name: file.name, keepBackup }) })
      await readResponse(response, 'Не удалось удалить файл')
      setMessage(keepBackup ? `Файл «${file.name}» удалён. Его копия доступна для восстановления.` : `Файл «${file.name}» удалён с диска.`)
      await load()
    } catch (error) { setError(error instanceof Error ? error.message : 'Ошибка') } finally { setBusy('') }
  }

  const groups = [
    { id: 'content', title: 'Контент сайта', action: 'create', button: 'Создать копию контента', backups: items },
    { id: 'uploads', title: 'Файлы сайта', action: 'create-uploads', button: 'Создать полную копию файлов', backups: uploadBackups },
  ] as const

  return (
    <AdminSectionLayout active="backups">
      <div className="backups-page">
        <h1>Резервные копии</h1>
        {message && <p className="notice success" role="status">{message}</p>}
        {error && <p className="notice error" role="alert">{error}</p>}

        {groups.map(group => {
          const totalSize = group.backups.reduce((sum, item) => sum + item.size, 0)
          return (
            <section key={group.id} aria-labelledby={`backup-${group.id}`} aria-busy={loading}>
              <header className="section-heading">
                <div>
                  <h2 id={`backup-${group.id}`}>{group.title}</h2>
                  {group.id === 'uploads' && <p>Копии папки public, доступных документов WordPress и отдельных файлов. Новая копия заменяет предыдущую с тем же именем.</p>}
                  {!loading && <p>Копий: {group.backups.length} <span aria-hidden="true">·</span> {formatSize(totalSize)}</p>}
                </div>
                <button className="create" onClick={() => create(group.action)} disabled={loading || !!busy}>
                  {busy === group.action ? 'Создание…' : group.button}
                </button>
              </header>

              {group.backups.length ? (
                <ul className="backup-list">
                  {group.backups.map(item => (
                    <li key={item.id} className="backup-row">
                      <div className="backup-date">
                        <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('ru-RU')}</time>
                        <span className="reason">{reasonLabels[item.reason]}</span>
                      </div>
                      <div className="backup-details">
                        <strong>{item.sections
                          ? item.sections.map(name => name === 'managed-content.json' ? 'Страницы' : name === 'news.json' ? 'Новости' : name).join(', ')
                          : item.fileName || `${item.scope === 'public' ? 'Полная копия · ' : ''}Файлов: ${item.fileCount}`}</strong>
                        <span>{formatSize(item.size)} <span aria-hidden="true">·</span> {item.actor}</span>
                        {item.fileCount !== undefined && !!item.missingUrls?.length && <details>
                          <summary>Недоступные файлы WordPress ({item.missingUrls.length})</summary>
                          <ul>{item.missingUrls.map(url => <li key={url}>{url}</li>)}</ul>
                        </details>}
                      </div>
                      <div className="actions">
                        <button className="restore" disabled={!!busy} onClick={() => restore(item)}>
                          {busy === item.id ? 'Восстановление…' : 'Восстановить'}
                        </button>
                        <button className="delete" disabled={!!busy} onClick={() => remove(item)}>
                          {busy === `delete-${item.id}` ? 'Удаление…' : 'Удалить'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="empty">{loading ? 'Загрузка…' : error ? 'Список недоступен' : 'Резервных копий пока нет'}</p>}
            </section>
          )
        })}
        <section aria-labelledby="public-files" aria-busy={loading}>
          <header className="section-heading">
            <div>
              <h2 id="public-files">Файлы в папке public</h2>
              {!loading && <p>Файлов: {publicFiles.length} <span aria-hidden="true">·</span> {formatSize(publicFiles.reduce((total, file) => total + file.size, 0))}</p>}
              <p>Удалять можно загрузки из админки, на которые больше нет ссылок.</p>
            </div>
          </header>
          {publicFiles.length ? <ul className="backup-list">
            {publicFiles.map(({ name, url, size, upload }) => <li key={name} className="backup-row">
              <div className="backup-details">
                <a href={url} target="_blank" rel="noopener noreferrer">{name}</a>
                <span>{formatSize(size)}</span>
              </div>
              <span className="reason">{upload ? (upload.inUse ? 'Используется на сайте' : 'Свободен') : 'Файл сайта'}</span>
              <div className="actions">
                {!upload || upload.inUse ? null : busy === `upload-${upload.name}` ? <span role="status">Удаление…</span> : <>
                  <button className="restore" disabled={!!busy} onClick={() => removeUpload(upload, true)}>Скопировать и удалить</button>
                  <button className="delete" disabled={!!busy} onClick={() => removeUpload(upload, false)}>Удалить без копии</button>
                </>}
              </div>
            </li>)}
          </ul> : <p className="empty">{loading ? 'Загрузка…' : error ? 'Список недоступен' : 'Файлов пока нет'}</p>}
        </section>
        <style jsx>{`
          .backups-page { display:grid; gap:20px; min-width:0; color:#172033; container-type:inline-size }
          h1 { margin:0; font-size:26px; line-height:1.2 }
          section { min-width:0; background:#fff; border:1px solid #e0e5ec; border-radius:14px; box-shadow:0 3px 12px #1122330a }
          .section-heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px 20px; padding:18px 20px }
          h2 { margin:0; font-size:19px; line-height:1.3 }
          .section-heading p { margin:4px 0 0; color:#526173; font-size:13px }
          .backup-list { margin:0; padding:0; list-style:none }
          .backup-row { display:grid; grid-template-columns:minmax(155px,1fr) minmax(130px,1fr) auto; gap:12px 20px; align-items:center; padding:13px 20px; border-top:1px solid #edf0f4; font-size:13px }
          .backup-date,.backup-details { display:grid; justify-items:start; gap:4px; min-width:0; overflow-wrap:anywhere }
          time { font-weight:700 }
          .backup-details > span,.reason { color:#526173; font-size:12px }
          .backup-details a { color:#105c8e }
          details { color:#805115; font-size:12px }
          details ul { padding-inline-start:16px }
          .actions { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:8px }
          button { border:1px solid transparent; border-radius:8px; padding:8px 12px; font-size:13px; font-weight:700; cursor:pointer }
          button:disabled { cursor:default; opacity:.55 }
          button:focus-visible { outline:2px solid #146fa8; outline-offset:2px }
          .create { background:#146fa8; color:#fff; min-height:40px }
          .restore { border-color:#bfd7e8; color:#105c8e; background:#f4f9fc }
          .delete { color:#a22020; background:#fff; border-color:#f3d2d2 }
          .empty { margin:0; padding:20px; border-top:1px solid #edf0f4; color:#526173; font-size:14px }
          .notice { margin:0; padding:12px 16px; border-radius:8px; font-size:14px }
          .success { background:#dcfce7; color:#166534 }
          .error { background:#fee2e2; color:#991b1b }
          @container (max-width:640px) {
            .backup-row { grid-template-columns:repeat(2,minmax(0,1fr)) }
            .actions { grid-column:1 / -1; justify-content:flex-start }
          }
          @container (max-width:380px) {
            .section-heading,.backup-row,.empty { padding-inline:14px }
            .create { width:100% }
          }
        `}</style>
      </div>
    </AdminSectionLayout>
  )
}
