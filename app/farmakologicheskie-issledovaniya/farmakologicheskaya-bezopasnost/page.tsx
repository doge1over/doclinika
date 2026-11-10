import type { Metadata } from 'next'
import ResearchDocumentPage from '@/components/ResearchDocumentPage'

export const metadata: Metadata = { title: "Фармакологическая безопасность | ДОМ ФАРМАЦИИ" }

export default function Page() {
    return <ResearchDocumentPage documentKey="farmakologicheskie-issledovaniya/farmakologicheskaya-bezopasnost" />
}
