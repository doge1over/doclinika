import type { Metadata } from 'next'
import ResearchDocumentPage from '@/components/ResearchDocumentPage'

export const metadata: Metadata = { title: "Генотоксичность | ДОМ ФАРМАЦИИ" }

export default function Page() {
    return <ResearchDocumentPage documentKey="toksikologiya/genotoksichnost" />
}
