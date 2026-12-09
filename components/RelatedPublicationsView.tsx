'use client'
import { useRef, type ReactNode } from 'react'
import PublicationLinks from './PublicationLinks'
import EducationRichContent from './EducationRichContent'
import type { PublicationRecord } from '@/lib/publications'
import { downloadPublicationListDoc } from '@/lib/publication-doc-export'
import styles from './RelatedPublications.module.css'
export default function RelatedPublicationsView({ items = [], records, title = 'Публикации по теме', topicTitle, anchorPrefix, className = '', open, selectedId, onSelect, onReorder }: { items?: readonly ReactNode[]; records?: readonly PublicationRecord[]; title?: string; topicTitle?: string; anchorPrefix?: string; className?: string; open?: boolean; selectedId?: string; onSelect?: (id: string) => void; onReorder?: (source:string,target:string)=>void }) {
  const count=records?records.length:items.length
  const list = useRef<HTMLOListElement>(null)
  const sectionTitle = title.replace(/:\s*$/, '')
  const documentTitle = topicTitle ? `Публикации по теме — ${topicTitle}` : sectionTitle
  if(!count)return null
  return <details data-related-publications open={open} className={`border border-gray-200 rounded-xl overflow-hidden ${styles.publications} ${className}`}>
    <summary className="cursor-pointer px-5 py-4 bg-gradient-to-r from-[#F28F20]/5 to-[#14B7E0]/5 font-semibold text-gray-900">{sectionTitle} ({count})</summary>
    <div className="border-t border-gray-100 px-5 pt-4">
      <button type="button" className={styles.download} onClick={() => {
        const entries = list.current?.querySelectorAll<HTMLElement>(':scope > li')
        if (entries?.length) downloadPublicationListDoc(documentTitle, entries)
      }}>Скачать список (.doc)</button>
    </div>
    <ol ref={list} className="list-decimal space-y-3 px-8 py-5 text-sm leading-relaxed text-gray-700">
      {(records||items).map((item,index)=>{
        const record=records?.[index],id=record?.anchorId||(anchorPrefix&&!records?`${anchorPrefix}-${index+1}`:undefined)
        return <li data-publication-id={record?.id} key={record?.id||index} id={id} style={id?{scrollMarginTop:'110px'}:undefined} className={`pl-1 ${record&&record.id===selectedId?styles.selected:''}`} tabIndex={onSelect?0:undefined} draggable={!!onReorder} onDragStart={event=>{if(record&&onReorder){event.dataTransfer.setData('application/x-publication-id',record.id);event.dataTransfer.effectAllowed='move'}}} onDragOver={event=>{if(onReorder&&event.dataTransfer.types.includes('application/x-publication-id'))event.preventDefault()}} onDrop={event=>{if(onReorder&&record){const source=event.dataTransfer.getData('application/x-publication-id');if(source){event.preventDefault();onReorder(source,record.id)}}}} onClick={event=>{if(onSelect&&record&&!(event.target as Element).closest('a[href]'))onSelect(record.id)}} onKeyDown={event=>{if(onSelect&&record&&event.key==='Enter'&&event.target===event.currentTarget){event.preventDefault();onSelect(record.id)}}}>
          {record?<EducationRichContent value={record.richText} text={record.text} documents={record.documents||[]}/>:anchorPrefix&&typeof item==='string'?<PublicationLinks text={item}/>:item as ReactNode}
        </li>
      })}
    </ol>
  </details>
}
