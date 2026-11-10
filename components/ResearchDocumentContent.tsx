 'use client'

import styles from './ResearchDocumentContent.module.css'

export default function ResearchDocumentContent({ html }: { html: string }) {
    return <div className={styles.document} onClick={event => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        const link = (event.target as HTMLElement).closest('a[href^="#farmakodinamika-publication-"]')
        if (!link) return
        const hash = link.getAttribute('href')!
        const publication = document.getElementById(hash.slice(1))
        if (!publication) return
        event.preventDefault()
        const details = publication.closest('details')
        if (details) details.open = true
        history.replaceState(null, '', hash)
        publication.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }} dangerouslySetInnerHTML={{ __html: html }} />
}
