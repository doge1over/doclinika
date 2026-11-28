import { safeRichHref, type EducationRichNode } from './education-rich-document'

// A citation is one inline record. Clipboard layout, CSS classes and Word list
// wrappers must never become part of the editor or the public bibliography.
export function publicationPasteNodes(text: string, html: string): EducationRichNode[] {
  if (!html) return [{type:'text',text}]
  const root=new DOMParser().parseFromString(html,'text/html').body
  const read=(node:Node):EducationRichNode[]=>{
    if(node.nodeType===Node.TEXT_NODE)return [{type:'text',text:node.textContent||''}]
    if(!(node instanceof HTMLElement)||/^(SCRIPT|STYLE|IMG|IFRAME|OBJECT|EMBED|INPUT|BUTTON)$/.test(node.tagName))return []
    if(/mso-list\s*:\s*ignore/i.test(node.getAttribute('style')||''))return []
    const children=Array.from(node.childNodes).flatMap(read),tag=node.tagName.toLowerCase()
    if(['strong','b','em','i','u','s','sub','sup'].includes(tag))return [{type:'element',tag,children}]
    const href=node.getAttribute('href')
    if(tag==='a'&&safeRichHref(href))return [{type:'element',tag:'a',attrs:{href},children}]
    if(tag==='br')return [{type:'text',text:' '}]
    return /^(p|div|li|h[1-6]|tr)$/.test(tag)?[...children,{type:'text',text:' '}]:children
  }
  const nodes=Array.from(root.childNodes).flatMap(read)
  while(nodes.at(-1)?.type==='text'){
    const last=nodes.at(-1) as Extract<EducationRichNode,{type:'text'}>
    last.text=last.text.trimEnd()
    if(last.text)break
    nodes.pop()
  }
  const readable=(nodes:EducationRichNode[]):string=>nodes.map(node=>node.type==='text'?node.text:readable(node.children)).join('')
  return readable(nodes).trim()?nodes:[{type:'text',text}]
}
