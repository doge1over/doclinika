'use client'
import { useCallback,useEffect,useRef } from 'react'
import type { PublicationRecord } from '@/lib/publications'
export default function PublicationPagePreview({page,items,selectedId,onSelect}:{page:{id:string;path:string};items:PublicationRecord[];selectedId?:string;onSelect:(id:string)=>void}){
  const frame=useRef<HTMLIFrameElement>(null)
  const send=useCallback(()=>frame.current?.contentWindow?.postMessage({type:'publications-preview',pageId:page.id,items,selectedId},location.origin),[page.id,items,selectedId])
  useEffect(()=>{send();const receive=(event:MessageEvent)=>{if(event.origin!==location.origin||event.source!==frame.current?.contentWindow||event.data?.pageId!==page.id)return;if(event.data.type==='publications-preview-ready')send();if(event.data.type==='publication-select')onSelect(event.data.id)};window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive)},[page.id,send,onSelect])
  return <><iframe key={page.id} ref={frame} onLoad={send} src={`${page.path}?publicationsPreview=1`} title="Предпросмотр страницы с публикациями"/><style jsx>{`iframe{display:block;width:100%;height:780px;border:0;background:white}`}</style></>
}
