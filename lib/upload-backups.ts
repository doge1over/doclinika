import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const publicDir = path.resolve('public')
const uploadsDir = path.join(publicDir, 'uploads')
const backupsDir = path.resolve('data/backups/uploads')
const uploadName = /^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/
const backupId = /^uploads-backup-[a-f0-9-]{36}$/
const wordpressOrigin = 'https://doclinika.ru'
const wordpressPrefix = '/wp-content/uploads/'

type UploadBackup = {
  id: string
  createdAt: string
  reason: 'manual' | 'change'
  actor: string
  size: number
  fileCount: number
  fileName?: string
  scope?: 'public'
  missingUrls?: string[]
}

export function isUploadBackup(id: string) {
  return backupId.test(id)
}

function backupPath(id: string) {
  if (!isUploadBackup(id)) throw new Error('Некорректный идентификатор резервной копии файлов')
  return path.join(backupsDir, id)
}

function readBackup(id: string): UploadBackup {
  return JSON.parse(fs.readFileSync(path.join(backupPath(id), 'manifest.json'), 'utf8'))
}

function listFiles(directory: string) {
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && uploadName.test(entry.name))
    .map(entry => entry.name)
}

function walk(directory: string, onError?: (error: unknown) => void): string[] {
  if (!fs.existsSync(directory)) return []
  let entries: fs.Dirent[]
  try { entries = fs.readdirSync(directory, { withFileTypes: true }) }
  catch (error) {
    if (!onError) throw error
    onError(error)
    return []
  }
  return entries.flatMap(entry => {
    const file = path.join(directory, entry.name)
    return entry.isDirectory() ? walk(file, onError) : entry.isFile() ? [file] : []
  })
}

function siteTexts() {
  const files = ['app', 'components', 'lib', 'data'].flatMap(name => {
    if (name !== 'data') return walk(path.resolve(name))
    return fs.existsSync(name) ? fs.readdirSync(name, { withFileTypes: true })
      .filter(entry => entry.isFile() && !entry.name.endsWith('-backup.json'))
      .map(entry => path.join(name, entry.name)) : []
  })
  return files.filter(file => /\.(?:ts|tsx|css|json)$/i.test(file)).map(file => fs.readFileSync(file, 'utf8'))
}

function wordpressFiles() {
  const files = new Map<string, URL>()
  for (const source of siteTexts()) {
    for (const [match] of source.matchAll(/https:\/\/doclinika\.ru\/wp-content\/uploads\/[^"'\s<>\\)]+/g)) {
      const url = new URL(match)
      if (url.origin !== wordpressOrigin || !url.pathname.startsWith(wordpressPrefix)) continue
      let parts: string[]
      try { parts = url.pathname.slice(1).split('/').map(decodeURIComponent) } catch { continue }
      if (parts.some(part => !part || /[\\/:*?"<>|\x00-\x1f]|[. ]$|^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) continue
      if (!/\.[a-z\d]{2,5}$/i.test(parts.at(-1)!)) continue
      files.set(path.join(...parts), url)
    }
  }
  return files
}

function prepareRestoreDirectory(directory: string) {
  let parent = path.dirname(publicDir)
  for (const part of path.relative(parent, directory).split(path.sep)) {
    parent = path.join(parent, part)
    try { fs.mkdirSync(parent) }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || !fs.lstatSync(parent).isDirectory()) throw error
    }
  }
}

function beginBackup(actor: string, reason: UploadBackup['reason']) {
  const id = `uploads-backup-${randomUUID()}`
  const target = backupPath(id)
  const staging = `${target}.tmp`
  const directory = path.join(staging, 'files')
  const backup: UploadBackup = { id, createdAt: new Date().toISOString(), actor, reason, size: 0, fileCount: 0 }
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 })
  return { backup, target, staging, directory }
}

function finishBackup({ backup, target, staging }: ReturnType<typeof beginBackup>) {
  fs.writeFileSync(path.join(staging, 'manifest.json'), JSON.stringify(backup), { mode: 0o600 })
  fs.renameSync(staging, target)
  return backup
}

function replaceMatchingBackups(backup: UploadBackup, fileName?: string) {
  for (const previous of listUploadBackups()) {
    if (previous.id === backup.id) continue
    const sameName = fileName
      ? previous.reason === 'change' && previous.fileCount === 1 &&
        fs.existsSync(path.join(backupPath(previous.id), 'files', fileName))
      : previous.scope === 'public'
    if (sameName) deleteUploadBackup(previous.id)
  }
}

function recordFile(backup: UploadBackup, file: string) {
  backup.size += fs.statSync(file).size
  backup.fileCount++
}

export function listUploadBackups() {
  if (!fs.existsSync(backupsDir)) return []
  return fs.readdirSync(backupsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && isUploadBackup(entry.name))
    .flatMap(entry => {
      try {
        const backup = readBackup(entry.name)
        if (!backup.scope && backup.fileCount === 1 && !backup.fileName) {
          try { [backup.fileName] = listFiles(path.join(backupPath(entry.name), 'files')) }
          catch { /* keep the copy visible if its files cannot be read */ }
        }
        return [backup]
      } catch { return [] }
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function createUploadBackup(actor: string) {
  const state = beginBackup(actor, 'manual')
  const { backup, staging, directory } = state
  backup.scope = 'public'
  backup.missingUrls = []
  try {
    for (const file of walk(publicDir)) {
      const destination = path.join(directory, path.relative(publicDir, file))
      fs.mkdirSync(path.dirname(destination), { recursive: true })
      fs.copyFileSync(file, destination)
      recordFile(backup, destination)
    }
    const remoteFiles = [...wordpressFiles()]
    let next = 0
    const workers = Array.from({ length: Math.min(6, remoteFiles.length) }, async () => {
      while (next < remoteFiles.length) {
        const [name, url] = remoteFiles[next++]
        const destination = path.join(directory, name)
        if (fs.existsSync(destination)) continue
        const response = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(60_000) })
        if (response.status === 404 || response.status === 410) {
          backup.missingUrls!.push(url.href)
          await response.body?.cancel()
          continue
        }
        if (!response.ok || !response.body) throw new Error(`Не удалось скачать ${url.pathname}: HTTP ${response.status}`)
        fs.mkdirSync(path.dirname(destination), { recursive: true })
        await pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream<Uint8Array>), fs.createWriteStream(destination, { flags: 'wx' }))
        recordFile(backup, destination)
      }
    })
    const results = await Promise.allSettled(workers)
    for (const result of results) if (result.status === 'rejected') throw result.reason
    finishBackup(state)
  } catch (error) {
    fs.rmSync(staging, { recursive: true, force: true })
    throw error
  }
  replaceMatchingBackups(backup)
  return backup
}

export function restoreUploadBackup(id: string) {
  const backup = readBackup(id)
  const directory = path.join(backupPath(id), 'files')
  const files = backup.scope === 'public' ? walk(directory).map(file => path.relative(directory, file)) : listFiles(directory)
  if (files.length !== backup.fileCount) throw new Error('В резервной копии отсутствуют файлы')
  const destinationRoot = backup.scope === 'public' ? publicDir : uploadsDir
  for (const name of files) {
    const destination = path.join(destinationRoot, name)
    prepareRestoreDirectory(path.dirname(destination))
    try {
      fs.copyFileSync(path.join(directory, name), destination, fs.constants.COPYFILE_EXCL)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
  }
  return backup
}

export function listCurrentUploads() {
  const references = siteTexts().join('\n')
  const files = fs.existsSync(uploadsDir) ? listFiles(uploadsDir) : []
  return files.map(name => ({
    name,
    size: fs.statSync(path.join(uploadsDir, name)).size,
    inUse: references.includes(name),
  }))
}

export function listPublicFiles() {
  const reportError = (error: unknown) => console.error('Failed to scan public files:', error)
  let uploads = new Map<string, ReturnType<typeof listCurrentUploads>[number]>()
  try { uploads = new Map(listCurrentUploads().map(file => [file.name, file])) }
  catch (error) { reportError(error) }

  return walk(publicDir, reportError).flatMap(file => {
    const parts = path.relative(publicDir, file).split(path.sep)
    const upload = parts.length === 2 && parts[0] === 'uploads' ? uploads.get(parts[1]) : undefined
    try {
      return [{
        name: parts.join('/'),
        url: upload ? `/api/uploads/${upload.name}` : `/${parts.map(encodeURIComponent).join('/')}`,
        size: upload?.size ?? fs.statSync(file).size,
        upload,
      }]
    } catch (error) {
      reportError(error)
      return []
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

export function removeCurrentUpload(name: string, actor: string, keepBackup: boolean) {
  if (!uploadName.test(name)) throw new Error('Недопустимое имя файла')
  const file = listCurrentUploads().find(item => item.name === name)
  if (!file) throw new Error('Файл не найден')
  if (file.inUse) throw new Error('Сначала удалите ссылки на файл и сохраните изменения')
  const source = path.join(uploadsDir, name)
  if (!keepBackup) {
    fs.unlinkSync(source)
    return null
  }
  const state = beginBackup(actor, 'change')
  state.backup.fileName = name
  const destination = path.join(state.directory, name)
  try {
    fs.copyFileSync(source, destination)
    recordFile(state.backup, destination)
    finishBackup(state)
  } catch (error) {
    fs.rmSync(state.staging, { recursive: true, force: true })
    throw error
  }
  replaceMatchingBackups(state.backup, name)
  fs.unlinkSync(source)
  return state.backup
}

export function deleteUploadBackup(id: string) {
  const backup = readBackup(id)
  const target = backupPath(id)
  const staging = `${target}.deleting`
  fs.renameSync(target, staging)
  fs.rmSync(staging, { recursive: true })
  return backup
}
