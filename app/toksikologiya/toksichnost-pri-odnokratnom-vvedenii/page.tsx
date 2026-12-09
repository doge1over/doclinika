import type { Metadata } from 'next'
import ResearchDocumentPage from '@/components/ResearchDocumentPage'

export const metadata: Metadata = { title: 'Токсичность при однократном введении | ДОМ ФАРМАЦИИ' }

export default function Page() {
    return <ResearchDocumentPage documentKey="toksikologiya/toksichnost-pri-odnokratnom-vvedenii" />
}
