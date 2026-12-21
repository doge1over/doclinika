import { NextRequest, NextResponse } from 'next/server'
import { getSession, getTokenFromHeaders, hasPermission, type SessionUser } from '@/lib/auth'
import { isSection, readSection, readStored, saveSection, type ContentItem, type ManagedSection } from '@/lib/content'
import { writeAudit } from '@/lib/audit'
import { createBackup, ensureDailyBackup } from '@/lib/backups'
import { readEducationRichText } from '@/lib/education-rich-text'
import { diffAuditRecords, auditChangeSummary } from '@/lib/audit-diff'
import { readEducationDocument } from '@/lib/education-rich-document'
import { educationPriceBorderColor, educationPriceGroup, isEducationPriceCard } from '@/lib/education-prices'

function publishContent(req: NextRequest, user: SessionUser, section: ManagedSection, previous: ContentItem[], items: ContentItem[]) {
    const changes = diffAuditRecords(previous, items, section)
    if (!changes.length) return
    ensureDailyBackup()
    createBackup('change', user.username)
    saveSection(section, items)
    writeAudit(user,'content_saved',section,req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||req.headers.get('x-real-ip')||'127.0.0.1',undefined,auditChangeSummary(changes),changes)
}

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
    const payload = await req.json()
    const materialsOnly = section === 'education' && payload?.scope === 'materials'
    const body = materialsOnly ? payload.items : payload
    if (!Array.isArray(body) || body.length > 1000) return NextResponse.json({ error: 'Некорректные данные' }, { status: 400 })
    if (body.some(item => !item || typeof item !== 'object' || Array.isArray(item))) return NextResponse.json({ error: 'Некорректная запись' }, { status: 400 })
    if (section === 'education') {
        if (materialsOnly && body.some(item => item._group === educationPriceGroup)) {
            return NextResponse.json({ error: 'Карточки стоимости сохраняются отдельно.' }, { status: 400 })
        }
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
    const next = materialsOnly ? [...items, ...previous.filter(item => item._group === educationPriceGroup)] : items
    publishContent(req, user, section, previous, next)
    return NextResponse.json({ success: true, items: next })
}

export async function POST(req: NextRequest, context: { params: Promise<{ section: string }> }) {
    const { section } = await context.params
    if (section !== 'education') return NextResponse.json({ error: 'Раздел не найден' }, { status: 404 })
    const user = getSession(getTokenFromHeaders(req.headers))
    if (!user) return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
    if (!hasPermission(user, section)) return NextResponse.json({ error: 'Недостаточно прав' }, { status: 403 })

    const body = await req.json().catch(() => null)
    if (!body || typeof body.id !== 'string' || !body.id || body.id.length > 128) {
        return NextResponse.json({ error: 'Некорректная карточка' }, { status: 400 })
    }

    try {
        const previous = readStored().education ?? readSection(section)
        const items = [...previous]
        const index = items.findIndex(item => item.id === body.id)
        const exists = index !== -1 && items[index]._group === educationPriceGroup

        if (body.action === 'create' || body.action === 'update') {
            const card = body.card
            if (!card || !isEducationPriceCard(card)) {
                return NextResponse.json({ error: 'Укажите название, стоимость и файл или корректную ссылку.' }, { status: 400 })
            }
            if (body.action === 'create' && index !== -1 && !exists) {
                return NextResponse.json({ error: 'Не удалось добавить карточку с таким идентификатором.' }, { status: 409 })
            }
            if (body.action === 'update' && !exists) {
                return NextResponse.json({ error: 'Карточка уже удалена. Обновите страницу.' }, { status: 404 })
            }
            const saved: ContentItem = {
                id: body.id,
                _group: educationPriceGroup,
                page: 'center',
                title: card.title.trim().slice(0, 20000),
                price: card.price.trim().slice(0, 20000),
                url: card.url.slice(0, 20000),
                color: educationPriceBorderColor(card.color),
                ...(typeof card.fileName === 'string' && card.fileName ? { fileName: card.fileName.slice(0, 20000) } : {}),
            }
            if (body.action === 'update') items[index] = saved
            else if (!exists) items.push(saved)
        } else if (body.action === 'delete') {
            if (exists) items.splice(index, 1)
        } else if (body.action === 'move' && (body.direction === 'up' || body.direction === 'down')) {
            if (!exists) return NextResponse.json({ error: 'Карточка уже удалена. Обновите страницу.' }, { status: 404 })
            const neighbor = body.direction === 'up'
                ? items.findLastIndex((item, position) => position < index && item._group === educationPriceGroup)
                : items.findIndex((item, position) => position > index && item._group === educationPriceGroup)
            if (neighbor !== -1) [items[index], items[neighbor]] = [items[neighbor], items[index]]
        } else {
            return NextResponse.json({ error: 'Действие с карточкой не распознано.' }, { status: 400 })
        }

        publishContent(req, user, section, previous, items)
        return NextResponse.json({ items: items.filter(item => item._group === educationPriceGroup) })
    } catch (error) {
        console.error('Failed to update education prices', error)
        return NextResponse.json({ error: 'Сервер не смог сохранить карточки стоимости.' }, { status: 500 })
    }
}
