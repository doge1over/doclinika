'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { setMapConsent, useMapConsent } from '@/lib/map-consent'

const openSettingsEvent = 'doclinika-open-privacy-settings'

export function CookieSettingsButton({ className }: { className?: string }) {
    return <button type="button" aria-controls="privacy-settings" className={className} onClick={() => window.dispatchEvent(new Event(openSettingsEvent))}>Настройки cookies</button>
}

export default function CookieConsent() {
    const choice = useMapConsent()
    const [opened, setOpened] = useState(false)

    useEffect(() => {
        const open = () => setOpened(true)
        window.addEventListener(openSettingsEvent, open)
        return () => window.removeEventListener(openSettingsEvent, open)
    }, [])

    const choose = (value: 'accepted' | 'declined') => {
        setMapConsent(value)
        setOpened(false)
    }

    if (!opened && choice !== null) return null

    return <aside id="privacy-settings" className="cookie-consent fixed bottom-4 left-4 right-4 z-[100] mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl" aria-label="Настройки сторонних технологий">
        <p className="font-semibold text-gray-900">Яндекс.Карты</p>
        {opened && choice && <p className="mt-1 text-sm font-medium text-gray-700">{choice === 'accepted' ? 'Карта разрешена' : 'Карта отключена'}</p>}
        <p className="mt-2 text-sm leading-relaxed text-gray-600">Если разрешить карту, браузер передаст Яндексу IP-адрес и сведения о браузере. Виджет может использовать cookies и аналитические сервисы Яндекса. Выбор можно изменить в настройках cookies. <Link href="/politika-cookie" className="text-[#146FA8] underline">Подробнее</Link></p>
        <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => choose('accepted')} className="rounded-lg bg-[#F28F20] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e07d10]">Разрешить карту</button>
            <button type="button" onClick={() => choose('declined')} className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Отказаться</button>
            {opened && choice && <button type="button" onClick={() => setOpened(false)} className="px-3 py-2.5 text-sm text-gray-700 hover:underline">Закрыть</button>}
        </div>
    </aside>
}
