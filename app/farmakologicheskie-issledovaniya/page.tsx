import type { Metadata } from 'next'
import PharmacologyContent from './PharmacologyContent'

export const metadata: Metadata = {
    title: 'Фармакологические исследования | ДОМ ФАРМАЦИИ',
    description: 'Фармакодинамика и фармакологическая безопасность лекарственных средств.',
}

export default function PharmacologyPage() {
    return <PharmacologyContent />
}
