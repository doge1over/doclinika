'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { publicationPages, type PublicationRecord } from '@/lib/publications'
import RelatedPublicationsView from './RelatedPublicationsView'
export default function RelatedPublications({ topicTitle, ...props }: { items: readonly ReactNode[]; title?: string; topicTitle?: string; anchorPrefix?: string; className?: string }) {
  const pathname=usePathname(),page=publicationPages.find(page=>page.path===pathname?.replace(/\/$/,''))
  const [records,setRecords]=useState<PublicationRecord[]|null>(null),[selectedId,setSelectedId]=useState<string>()
  const draft=useRef(false),preview=useRef(false)
  useEffect(()=>{if(preview.current&&selectedId){const element=document.querySelector<HTMLElement>(`[data-publication-id="${CSS.escape(selectedId)}"]`);element?.scrollIntoView({block:'nearest'})}},[selectedId,records?.length])
  useEffect(()=>{
    if(!page)return
    let active=true;draft.current=false;setRecords(null)
    preview.current=window.parent!==window&&new URLSearchParams(window.location.search).has('publicationsPreview')
    const receive=(event:MessageEvent)=>{if(!preview.current||event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='publications-preview'||event.data.pageId!==page.id||!Array.isArray(event.data.items))return;draft.current=true;setRecords(event.data.items);setSelectedId(event.data.selectedId)}
    window.addEventListener('message',receive)
    if(preview.current)window.parent.postMessage({type:'publications-preview-ready',pageId:page.id},location.origin)
    fetch(`/api/publications/${page.id}`,{cache:'no-store'}).then(response=>response.ok?response.json():Promise.reject()).then(data=>{if(active&&!draft.current&&Array.isArray(data))setRecords(data)}).catch(()=>{})
    return()=>{active=false;window.removeEventListener('message',receive)}
  },[page])
  return <RelatedPublicationsView {...props} topicTitle={topicTitle ?? page?.title} records={records??undefined} open={preview.current?true:undefined} selectedId={selectedId} onSelect={preview.current?id=>{setSelectedId(id);window.parent.postMessage({type:'publication-select',id,pageId:page?.id},location.origin)}:undefined}/>
}
