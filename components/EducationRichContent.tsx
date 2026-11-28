import { readEducationRichText, safeEducationUrl, type EducationDocument } from '@/lib/education-rich-text'
import { Fragment, createElement } from 'react'
import { readEducationDocument, educationNodeChildren, safeRichHref, type EducationRichNode } from '@/lib/education-rich-document'
export default function EducationRichContent({ value, text, documents, inline = false }: { value?: string; text?: string; documents: EducationDocument[]; inline?: boolean }) {
  const rich = readEducationDocument(value)
  if(rich){
    const render=(node:EducationRichNode,key:string):React.ReactNode=>{
      if(node.type==='text')return <Fragment key={key}>{node.text}</Fragment>
      const attrs=node.attrs||{},doc=documents.find(item=>item.id===attrs.documentId)
      if(attrs.sourceDocument&&attrs.documentId&&!doc)return null
      const href=attrs.documentId?doc?.url:attrs.href,block=inline&&/^(p|div|h[2-4]|ul|ol|li|blockquote)$/.test(node.tag)
      return createElement(block?'span':node.tag,{key,className:attrs.className,style:{...(node.tag==='a'&&!attrs.className?{color:'#146fa8',textDecoration:'underline'}:{}),...attrs.style,...(block?{display:'block'}:{})},...(node.tag==='a'&&safeRichHref(href)?{href,target:'_blank',rel:'noopener noreferrer'}:{})},...(node.tag==='br'||node.tag==='hr'?[]:educationNodeChildren(node,documents).map((child,index)=>render(child,`${key}-${index}`))))
    }
    return <>{rich.nodes.map((node,index)=>render(node,String(index)))}</>
  }
  const parts = readEducationRichText(value)
  if (!parts) return <>{text}</>
  return <>{parts.map((part, index) => {
    const document = part.documentId ? documents.find(item => item.id === part.documentId) : undefined
    const url = part.documentId ? document?.url : part.url
    const content = part.bold ? <strong>{part.text}</strong> : part.text
    return safeEducationUrl(url) ? <a key={index} href={url} target="_blank" rel="noopener noreferrer" className="text-[#146FA8] underline decoration-1 underline-offset-2 hover:text-[#F28F20]">{content}</a> : <span key={index}>{content}</span>
  })}</>
}
