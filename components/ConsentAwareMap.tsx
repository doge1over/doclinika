'use client'

import { CookieSettingsButton } from '@/components/CookieConsent'
import { useMapConsent } from '@/lib/map-consent'

const defaultMapId = 'dc7b04b68a41ad1bdf18c8112ff573806757e0f708dfd54378d8ba4859993f58'

export default function ConsentAwareMap({ mapId = defaultMapId, height = 180 }: { mapId?: string; height?: number }) {
    const choice = useMapConsent()
    if (choice === 'accepted') {
        return <iframe
            src={`https://yandex.ru/map-widget/v1/?lang=ru_RU&scroll=true&source=constructor-api&um=constructor%3A${mapId}`}
            width="100%" height={height} referrerPolicy="no-referrer" loading="lazy" allowFullScreen
            className="block rounded-xl border-0 sm:rounded-2xl" title="Яндекс.Карты"
        />
    }

    return <div style={{ minHeight: height }} className="flex items-center justify-center rounded-xl border border-gray-700 bg-gray-800 p-5 text-center sm:rounded-2xl">
        <div><p className="text-sm text-gray-300">Разрешите загрузку Яндекс.Карт в настройках.</p><CookieSettingsButton className="mt-3 rounded-lg bg-[#F28F20] px-4 py-2 text-sm font-semibold text-white" /></div>
    </div>
}
