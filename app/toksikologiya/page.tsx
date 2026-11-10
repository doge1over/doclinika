import type { Metadata } from 'next'
import ToxicologyContent from './ToxicologyContent'

export const metadata: Metadata = {
    title: 'Токсикология | ДОМ ФАРМАЦИИ',
    description: 'Направления токсикологических исследований.',
}

export default function ToxicologyPage() {
    return <ToxicologyContent />
}
