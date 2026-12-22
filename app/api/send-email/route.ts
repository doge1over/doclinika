import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { randomUUID } from 'crypto'
import { mkdir, open } from 'fs/promises'
import path from 'path'
import { APPLICATION_CONSENT_VERSION, applicationForms, PRIVACY_POLICY_VERSION } from '@/lib/application-forms'

export const runtime = 'nodejs'
const MAX_BODY_BYTES = 100 * 1024
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const attempts = new Map<string, { count: number; resetAt: number }>()
let nextCleanup = 0

function response(status: number, message: string) {
    return NextResponse.json({ success: status < 400, message }, { status, headers: { 'Cache-Control': 'no-store' } })
}

function clientIp(req: NextRequest) {
    return req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

function isRateLimited(ip: string) {
    const now = Date.now()
    if (now >= nextCleanup) {
        for (const [key, entry] of attempts) {
            if (entry.resetAt <= now) attempts.delete(key)
        }
        nextCleanup = now + RATE_LIMIT_WINDOW_MS
    }

    const current = attempts.get(ip)
    if (!current || current.resetAt <= now) {
        attempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
        return false
    }
    current.count += 1
    return current.count > 5
}

function cleanText(value: unknown, max = 5000) {
    return typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : ''
}

async function recordConsent(requestId: string, formType: string, formPath: string) {
    const logPath = process.env.CONSENT_LOG_PATH || path.join(process.cwd(), 'data', 'consent-audit.log')
    await mkdir(path.dirname(logPath), { recursive: true, mode: 0o700 })
    const record = {
        event: 'personal_data_consent',
        requestId,
        formType,
        page: formPath,
        acceptedAt: new Date().toISOString(),
        consentVersion: APPLICATION_CONSENT_VERSION,
        privacyVersion: PRIVACY_POLICY_VERSION,
    }
    const file = await open(logPath, 'a', 0o600)
    try {
        await file.appendFile(`${JSON.stringify(record)}\n`, 'utf8')
        await file.sync()
    } finally {
        await file.close()
    }
}

export async function POST(req: NextRequest) {
    try {
        const raw = await req.text()
        if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return response(413, 'Заявка слишком большая.')
        let body: Record<string, unknown>
        try {
            body = JSON.parse(raw)
            if (!body || typeof body !== 'object' || Array.isArray(body)) return response(400, 'Некорректный формат заявки.')
        } catch {
            return response(400, 'Некорректный формат заявки.')
        }
        const ip = clientIp(req)
        if (isRateLimited(ip)) return response(429, 'Слишком много попыток. Повторите отправку позже.')
        if (body.website) return response(200, 'Заявка отправлена.')
        if (body.consent !== true) {
            return response(422, 'Необходимо подтвердить согласие на обработку персональных данных.')
        }
        if (body.consentVersion !== APPLICATION_CONSENT_VERSION || body.privacyVersion !== PRIVACY_POLICY_VERSION) {
            return response(409, 'Документы об обработке данных обновились. Перезагрузите страницу и заполните заявку заново.')
        }
        const { formType } = body
        const source = body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data as Record<string, unknown> : null
        if ((formType !== 'nir' && formType !== 'doklinicheskie') || !source) return response(400, 'Некорректный формат заявки.')

        const form = applicationForms[formType]
        const email = cleanText(source.contactEmail, 254)
        const person = cleanText(source.contactPerson, 150)
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!person || !emailPattern.test(email)) return response(422, 'Проверьте ФИО и электронную почту.')
        if (!cleanText(source.organizationName, 200)) return response(422, 'Укажите название организации.')

        const data = Object.entries(form.fields).map(([key, label]) => {
            if (key === 'contactPerson') return `${label}: ${person}`
            if (key === 'contactEmail') return `${label}: ${email}`
            const value = source[key]
            const text = typeof value === 'boolean' ? (value ? 'Да' : 'Нет') : cleanText(value)
            return `${label}: ${text || 'Не указано'}`
        })

        const smtpUser = process.env.SMTP_USER
        const smtpPass = process.env.SMTP_PASS
        if (!smtpUser || !smtpPass) {
            console.error('SMTP_USER or SMTP_PASS is not configured')
            return response(500, 'Отправка почты ещё не настроена.')
        }

        const requestId = randomUUID()
        try {
            await recordConsent(requestId, formType, form.path)
        } catch {
            console.error('Consent could not be recorded:', requestId)
            return response(503, 'Не удалось сохранить согласие. Попробуйте позже.')
        }

        const smtpPort = Number(process.env.SMTP_PORT) || 465
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.mail.ru',
            port: smtpPort,
            secure: smtpPort === 465,
            requireTLS: smtpPort !== 465,
            auth: { user: smtpUser, pass: smtpPass },
        })
        await transporter.sendMail({
            from: `Сайт ДОМ ФАРМАЦИИ <${smtpUser}>`,
            to: process.env.MAIL_TO || smtpUser,
            replyTo: email,
            subject: form.title,
            text: [form.title, `Идентификатор заявки: ${requestId}`, '', ...data].join('\n'),
        })

        return response(200, 'Заявка успешно отправлена.')
    } catch {
        console.error('Form submission failed')
        return response(500, 'Не удалось отправить письмо. Попробуйте позже.')
    }
}
