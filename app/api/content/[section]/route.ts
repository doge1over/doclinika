import { NextRequest, NextResponse } from 'next/server'
import { getSession, getTokenFromHeaders, hasPermission } from '@/lib/auth'
import { isSection, readSection, saveSection, type ContentItem } from '@/lib/content'
import { writeAudit } from '@/lib/audit'
import { createBackup, ensureDailyBackup } from '@/lib/backups'
import { readEducationRichText } from '@/lib/education-rich-text'
import { diffAuditRecords, auditChangeSummary } from '@/lib/audit-diff'
import { readEducationDocument } from '@/lib/education-rich-document'
import { educationPriceGroup, isEducationPriceCard } from '@/lib/education-prices'

export async function GET(_req: NextRequest, context: { params: Promise<{ section: string }> }) {
    const { section } = await context.params
    if (!isSection(section)) return NextResponse.json({ error: 'Раздел не найден' }, { status: 404 })
    return NextResponse.json(readSection(section), { headers: { 'Cache-Control': 'no-store' } })
}

export async function PUT(req: NextRequest, context: { params: Promise<{ section: string }> }) {
    const { section } = await context.params
    if (!isSection(section)) return NextResponse.json({ error: 'Раздел не найден' }, { status: 404 })
    const user = getSession(getTokenFromHeaders(req.headers))
    if (!user) return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
    if (!hasPermission(user, section)) return NextResponse.json({ error: 'Недостаточно прав' }, { status: 403 })
    if(section==='publications')return NextResponse.json({error:'Сохраняйте публикации отдельно для выбранной страницы.'},{status:400})
    const body = await req.json()
    if (!Array.isArray(body) || body.length > 1000) return NextResponse.json({ error: 'Некорректные данные' }, { status: 400 })
    if (body.some(item => !item || typeof item !== 'object' || Array.isArray(item))) return NextResponse.json({ error: 'Некорректная запись' }, { status: 400 })
    if (section === 'education') {
        if (body.some(item => item._group === educationPriceGroup && !isEducationPriceCard(item))) {
            return NextResponse.json({ error: 'Укажите название, стоимость и файл или корректную ссылку для каждой карточки стоимости.' }, { status: 400 })
        }
        const invalid = body.some(item => {
            if (item.richText !== undefined && (typeof item.richText !== 'string' || item.richText.length > 200000 || (!readEducationRichText(item.richText) && !readEducationDocument(item.richText)))) return true
            if (item._group === 'education-settings') return item.id !== 'education-settings'
            if (typeof item.title !== 'string' || !item.title.trim()) return true
            if (item.page !== undefined && !['center', 'organization'].includes(item.page)) return true
            if (item._group === 'education-section' || item._group === 'education-text') return typeof item.text !== 'string'
            return typeof item.url !== 'string' || !/^(https?:\/\/|\/(?!\/))/.test(item.url)
        })
        if (invalid) return NextResponse.json({ error: 'Укажите заголовки разделов, названия и корректные ссылки файлов' }, { status: 400 })
        const ids = new Set(body.filter(item => item._group === 'education-section').map(item => item.id))
        if (body.some(item => item.parentId && !ids.has(item.parentId))) return NextResponse.json({ error: 'Выберите существующий раздел для каждого файла' }, { status: 400 })
    }
    const items: ContentItem[] = body.map((raw: Record<string, unknown>) => {
        const item: ContentItem = { id: String(raw.id || crypto.randomUUID()) }
        for (const [key,value] of Object.entries(raw)) {
            if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key) || key === 'id') continue
            if (typeof value === 'string') item[key] = value.slice(0, key==='richText'?200000:20000)
            else if (typeof value === 'number' || typeof value === 'boolean' || Array.isArray(value)) item[key] = value
        }
        return item
    })
    const previous = readSection(section)
    const changes = diffAuditRecords(previous, items, section)
    ensureDailyBackup()
    createBackup('change', user.username)
    saveSection(section, items)
    writeAudit(user,'content_saved',section,req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||req.headers.get('x-real-ip')||'127.0.0.1',undefined,auditChangeSummary(changes),changes)
    return NextResponse.json({ success: true, items })
}
