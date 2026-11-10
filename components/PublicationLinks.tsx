import type { ReactNode } from 'react'

export default function PublicationLinks({ text }: { text: string }) {
    const parts: ReactNode[] = []
    let position = 0
    for (const match of text.matchAll(/https?:\/\/[^\s]+|10\.\d{4,9}\/[^\s]+/g)) {
        const value = match[0].replace(/[.,;]+$/, '')
        parts.push(text.slice(position, match.index))
        parts.push(<a key={match.index} href={value.startsWith('http') ? value : `https://doi.org/${value}`} target="_blank" rel="noopener noreferrer" className="text-[#146FA8] underline underline-offset-4 hover:text-[#F28F20]">{value}</a>)
        position = match.index + value.length
    }
    parts.push(text.slice(position))
    return <>{parts}</>
}
