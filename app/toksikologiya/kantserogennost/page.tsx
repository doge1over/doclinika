import type { Metadata } from 'next'
import ResearchDocumentPage from '@/components/ResearchDocumentPage'

export const metadata: Metadata = { title: "Канцерогенность | ДОМ ФАРМАЦИИ" }

export default function Page() {
    return <ResearchDocumentPage documentKey="toksikologiya/kantserogennost" />
}
