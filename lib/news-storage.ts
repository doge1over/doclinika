import fs from 'node:fs'
import path from 'node:path'

const NEWS_FILE = path.join(process.cwd(), 'data', 'news.json')

export interface NewsItem {
  id: string
  date: string
  title: string
  excerpt: string
  content: string
}

function parseDate(date: string) {
  const parts = date.split('.')
  return new Date(parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : date).getTime()
}

export function sortByDate(news: NewsItem[]) {
  return news.sort((a, b) => parseDate(b.date) - parseDate(a.date))
}

export function getNews(): NewsItem[] {
  try {
    return JSON.parse(fs.readFileSync(NEWS_FILE, 'utf8'))
  } catch {
    return []
  }
}

export function saveNews(news: NewsItem[]) {
  fs.mkdirSync(path.dirname(NEWS_FILE), { recursive: true })
  const temp = `${NEWS_FILE}.${process.pid}.tmp`
  fs.writeFileSync(temp, JSON.stringify(sortByDate([...news]), null, 2), 'utf8')
  fs.renameSync(temp, NEWS_FILE)
}
