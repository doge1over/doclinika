import crypto from 'node:crypto'
import { readSection, type ContentItem } from './content'
import { publicationPages, removePublicationNumber, type PublicationRecord } from './publications'
import { readEducationDocument, educationDocumentText } from './education-rich-document'
import { safeEducationUrl } from './education-rich-text'
export function publicationRevision(items: PublicationRecord[]) { return crypto.createHash('sha256').update(JSON.stringify(items)).digest('hex') }
export function readAllPublications() { return readSection('publications') as unknown as PublicationRecord[] }
export function validatePublicationPage(raw: unknown, pageId: string, previous: PublicationRecord[], all: PublicationRecord[]): PublicationRecord[] {
  if(!Array.isArray(raw)||raw.length>1000)throw new Error('Список должен содержать не более 1000 публикаций.')
  const page=publicationPages.find(page=>page.id===pageId)
  if(!page)throw new Error('Страница не найдена.')
  const seen=new Set<string>(),anchors=new Set<string>(),usedElsewhere=new Set(all.filter(item=>item.pageId!==pageId).map(item=>item.id))
  let maxAnchor=Math.max(0,...previous.map(item=>Number(item.anchorId?.match(/-(\d+)$/)?.[1])||0))
  return raw.map(value=>{
    if(!value||typeof value!=='object')throw new Error('Некорректная публикация.')
    const id=typeof value.id==='string'?value.id:crypto.randomUUID()
    if(!/^[\w-]{1,100}$/.test(id)||seen.has(id)||usedElsewhere.has(id))throw new Error('Повторяющийся или некорректный ID публикации.')
    seen.add(id)
    const documents=Array.isArray(value.documents)?value.documents.slice(0,50).map((doc:any)=>{
      if(!doc||typeof doc.id!=='string'||typeof doc.title!=='string'||!safeEducationUrl(doc.url))throw new Error('Некорректный файл публикации.')
      return {id:doc.id,title:doc.title.slice(0,500),url:doc.url.slice(0,3000)}
    }):undefined
    if(value.richText!==undefined&&(typeof value.richText!=='string'||value.richText.length>200000))throw new Error('Текст публикации слишком большой.')
    const rich=value.richText?readEducationDocument(value.richText):null
    if(value.richText&&!rich)throw new Error('Не удалось прочитать форматирование публикации.')
    let text=rich?educationDocumentText(rich.nodes,documents).trim():String(value.text||'').trim()
    if(rich)rich.nodes=removePublicationNumber(rich.nodes)
    text=rich?educationDocumentText(rich.nodes,documents).trim():text.replace(/^\s*(?:\[\s*\d{1,3}\s*\]\s*|\d{1,3}[.)]\s+)/,'')
    if(!text||text.length>50000)throw new Error('У каждой публикации должен быть текст до 50 000 символов.')
    let anchorId=previous.find(item=>item.id===id)?.anchorId
    if('anchorPrefix'in page&&!anchorId)anchorId=`${page.anchorPrefix}-${++maxAnchor}`
    if(anchorId){if(anchors.has(anchorId))throw new Error('Повторяющийся якорь публикации.');anchors.add(anchorId)}
    return {id,pageId,text,...(rich?{richText:JSON.stringify(rich)}:{}),...(anchorId?{anchorId}:{}),...(documents?.length?{documents}:{})}
  })
}
export function publicationContentItems(items: PublicationRecord[]): ContentItem[] { return items as unknown as ContentItem[] }
