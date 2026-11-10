import ResearchDepartmentPage from './ResearchDepartmentPage'
import type { ResearchBlock } from './ResearchDepartmentPage'
import documents from '@/data/research-documents.json'
import safetyServices from '@/data/research-safety-services.json'

export default function ResearchDocumentPage({ documentKey }: { documentKey: keyof typeof documents }) {
    const document = documents[documentKey]
    const toxicology = document.section === 'toksikologiya'
    const blocks: ResearchBlock[] = [
        ...(document.publications.length ? [{ kind: 'publications' as const, title: 'Публикации по теме', items: document.publications, anchorPrefix: documentKey.endsWith('/farmakodinamika') ? 'farmakodinamika-publication' : undefined }] : []),
        { kind: 'document-html', html: document.html },
        ...(documentKey === 'toksikologiya/mestnaya-perenosimost' ? [{
            kind: 'pharmacokinetics-services' as const,
            label: 'Методы оценки местной переносимости',
            items: [{ title: 'Методы оценки:', details: ['Общеклиническое наблюдение', 'Патоморфологическое исследование'] }],
        }] : []),
        ...(documentKey === 'farmakologicheskie-issledovaniya/farmakologicheskaya-bezopasnost' ? [
            { kind: 'pharmacological-safety-flow' as const },
            { kind: 'pharmacokinetics-services' as const, label: 'Методы оценки фармакологической безопасности', items: safetyServices },
        ] : []),
    ]

    return (
        <ResearchDepartmentPage
            active={toxicology ? 'toxicology' : 'pharmacology'}
            title={document.title}
            parent={{ href: `/${document.section}`, title: toxicology ? 'Токсикология' : 'Фармакологические исследования' }}
            blocks={blocks}
        />
    )
}
