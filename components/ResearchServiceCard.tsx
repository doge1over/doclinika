import Link from 'next/link'
import type { CSSProperties } from 'react'

type Props = { title: string; description: string; icon: string; color: string; href?: string }

export default function ResearchServiceCard({ title, description, icon, color, href }: Props) {
    const className = 'group relative min-h-64 bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden flex flex-col border border-gray-100 hover:border-[var(--card-color)]'
    const style = { '--card-color': color } as CSSProperties
    const content = <>
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[var(--card-color)] to-[var(--card-color)]/70 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
        <svg className="w-12 h-12 text-[var(--card-color)] mb-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={icon} />
        </svg>
        <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-3 group-hover:text-[var(--card-color)] transition-colors">{title}</h2>
        <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
        {href && <span className="mt-auto pt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--card-color)]">Подробнее <span aria-hidden="true">→</span></span>}
    </>
    return href ? <Link href={href} className={className} style={style}>{content}</Link> : <div className={className} style={style}>{content}</div>
}
