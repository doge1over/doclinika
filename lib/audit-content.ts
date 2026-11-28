import fs from 'node:fs'
import path from 'node:path'
import { readSection } from './content'
import { diffAuditRecords } from './audit-diff'
export function captureContentAuditState(): Record<string, object[]> {
  let news: object[] = []
  try { const parsed = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/news.json'), 'utf8')); if (Array.isArray(parsed)) news = parsed } catch { /* no saved news */ }
  return { education: readSection('education'), documents: readSection('documents'), specialists: readSection('specialists'), animals: readSection('animals'), about: readSection('about'), publications: readSection('publications'), news }
}
export function diffContentAuditState(before: Record<string, object[]>, after: Record<string, object[]>) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap(section => diffAuditRecords(before[section] || [], after[section] || [], section))
}
