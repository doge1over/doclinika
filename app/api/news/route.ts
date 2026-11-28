import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { getSession, getTokenFromHeaders, hasPermission } from '@/lib/auth'
import { writeAudit } from '@/lib/audit'
import { createBackup, ensureDailyBackup } from '@/lib/backups'
import { diffAuditRecords } from '@/lib/audit-diff'

const NEWS_FILE = path.join(process.cwd(), 'data', 'news.json')

interface NewsItem {
    id: string
    date: string
    title: string
    excerpt: string
    content: string
}

function parseDate(dateStr: string): number {
    const parts = dateStr.split('.')
    if (parts.length === 3) {
        return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime()
    }
    return new Date(dateStr).getTime()
}

function sortByDate(news: NewsItem[]): NewsItem[] {
    return news.sort((a, b) => parseDate(b.date) - parseDate(a.date))
}

function cleanContent(content: string): string {
    return content.replace(/<!--more-->/g, '')
}

function formatContent(content: string): string {
    if (/<[a-z][\s\S]*>/i.test(content)) return cleanContent(content)
    const paragraphs = content.split(/\n\s*\n/)
    return paragraphs
        .map(p => p.trim())
        .filter(Boolean)
        .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
        .join('\n')
}

function getNews(): NewsItem[] {
    try {
        const data = fs.readFileSync(NEWS_FILE, 'utf-8')
        return JSON.parse(data)
    } catch {
        return []
    }
}

function saveNews(news: NewsItem[]) {
    const dir = path.dirname(NEWS_FILE)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(NEWS_FILE, JSON.stringify(sortByDate(news), null, 2), 'utf-8')
}

function requireAuth(req: NextRequest): NextResponse | null {
    const token = getTokenFromHeaders(req.headers)
    if (!hasPermission(getSession(token), 'news')) {
        return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }
    return null
}

export async function GET() {
    return NextResponse.json(sortByDate(getNews()))
}

export async function POST(req: NextRequest) {
    const authError = requireAuth(req)
    if (authError) return authError

    const body = await req.json()
    const news = getNews()
    const dateStr = body.date || new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
    const formattedContent = formatContent(body.content)
    const newItem: NewsItem = {
        id: Date.now().toString(),
        date: dateStr,
        title: body.title,
        excerpt: body.excerpt || formattedContent.replace(/<[^>]*>/g, '').slice(0, 200) + '...',
        content: formattedContent,
    }
    ensureDailyBackup()
    createBackup('change', getSession(getTokenFromHeaders(req.headers))?.username || 'editor')
    news.unshift(newItem)
    saveNews(news)
    writeAudit(getSession(getTokenFromHeaders(req.headers)),'news_created','news',req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'127.0.0.1',newItem.id,newItem.title,diffAuditRecords([], [newItem], 'news'))
    return NextResponse.json({ success: true, item: newItem })
}

export async function PUT(req: NextRequest) {
    const authError = requireAuth(req)
    if (authError) return authError

    const body = await req.json()
    if (!body.id) return NextResponse.json({ error: 'ID не указан' }, { status: 400 })

    const news = getNews()
    const index = news.findIndex(n => n.id === body.id)
    if (index === -1) return NextResponse.json({ error: 'Новость не найдена' }, { status: 404 })
    const previous = { ...news[index] }

    ensureDailyBackup()
    createBackup('change', getSession(getTokenFromHeaders(req.headers))?.username || 'editor')
    if (body.title !== undefined) news[index].title = body.title
    if (body.content !== undefined) {
        news[index].content = formatContent(body.content)
        news[index].excerpt = body.excerpt || news[index].content.replace(/<[^>]*>/g, '').slice(0, 200) + '...'
    }
    if (body.date !== undefined) news[index].date = body.date
    const updated = news[index]
    saveNews(news)
    writeAudit(getSession(getTokenFromHeaders(req.headers)),'news_updated','news',req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'127.0.0.1',String(body.id),updated.title,diffAuditRecords([previous], [updated], 'news'))
    return NextResponse.json({ success: true, item: updated })
}

export async function DELETE(req: NextRequest) {
    const authError = requireAuth(req)
    if (authError) return authError

    const body = await req.json()
    const news = getNews()
    const removed = news.find(item => item.id === body.id)
    if (!removed) return NextResponse.json({ error: 'Новость не найдена' }, { status: 404 })
    ensureDailyBackup()
    createBackup('change', getSession(getTokenFromHeaders(req.headers))?.username || 'editor')
    const filtered = news.filter(n => n.id !== body.id)
    saveNews(filtered)
    writeAudit(getSession(getTokenFromHeaders(req.headers)),'news_deleted','news',req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'127.0.0.1',String(body.id),removed.title,diffAuditRecords([removed], [], 'news'))
    return NextResponse.json({ success: true })
}
