import { educationRichTags, educationNodeChildren, safeRichHref, safeRichStyle, type EducationRichNode } from './education-rich-document'
import { safeEducationUrl, type EducationDocument } from './education-rich-text'

export function educationNodesToDom(nodes: EducationRichNode[], documents: EducationDocument[]): DocumentFragment {
  const fragment=document.createDocumentFragment()
  const render=(node:EducationRichNode):Node|null=>{
    if(node.type==='text')return document.createTextNode(node.text)
    const attrs=node.attrs||{},doc=documents.find(item=>item.id===attrs.documentId)
    if(attrs.sourceDocument&&attrs.documentId&&!doc)return null
    if(node.tag==='img'){
      if(!safeEducationUrl(attrs.image?.src))return null
      const image=document.createElement('img')
      image.setAttribute('src',attrs.image.src)
      image.alt=attrs.image.alt
      if(attrs.image.width&&/^(?:\d{1,4}px|100%)$/.test(attrs.image.width))image.style.width=attrs.image.width
      image.style.width ||= '100%'
      image.style.maxWidth='100%'
      image.style.height='auto'
      return image
    }
    const element=document.createElement(node.tag)
    if(attrs.className)element.className=attrs.className
    if(attrs.style)Object.assign(element.style,attrs.style)
    if(node.tag==='a'){
      const href=attrs.documentId?doc?.url:attrs.href
      if(safeRichHref(href))element.setAttribute('href',href)
      if(attrs.documentId)element.dataset.documentId=attrs.documentId
      if(attrs.followTitle){element.dataset.followTitle='true';element.dataset.originalDocumentTitle=attrs.originalDocumentTitle||'';element.dataset.originalLinkText=node.children.map(child=>child.type==='text'?child.text:'').join('')}
      if(attrs.sourceDocument)element.dataset.sourceDocument='true'
    }
    for(const child of educationNodeChildren(node,documents)){const dom=render(child);if(dom)element.appendChild(dom)}
    if(attrs.followTitle)element.dataset.renderedTitle=element.textContent||''
    return element
  }
  nodes.forEach(node=>{const dom=render(node);if(dom)fragment.appendChild(dom)})
  return fragment
}
export function educationNodesFromDom(root:HTMLElement, allowImages = false):EducationRichNode[]{
  const parse=(node:Node):EducationRichNode[]=>{
    if(node.nodeType===Node.TEXT_NODE)return node.textContent?[{type:'text',text:node.textContent}]:[]
    if(!(node instanceof HTMLElement)||/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|INPUT|BUTTON)$/.test(node.tagName))return []
    if(node instanceof HTMLImageElement){
      const src=node.getAttribute('src')
      const width=node.style.width || (node.width ? `${node.width}px` : undefined)
      return allowImages&&safeEducationUrl(src)?[{type:'element',tag:'img',attrs:{image:{src,alt:node.alt,width}},children:[]}]:[]
    }
    let tag=node.tagName.toLowerCase()
    if(tag==='font')tag='span'
    if(!educationRichTags.has(tag))return Array.from(node.childNodes).flatMap(parse)
    const style:Record<string,string>={}
    for(let index=0;index<node.style.length;index++){const property=node.style[index],key=property.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());style[key]=node.style.getPropertyValue(property)}
    if(node.tagName==='FONT'){
      if(node.getAttribute('color'))style.color=node.getAttribute('color')!
      if(node.getAttribute('face'))style.fontFamily=node.getAttribute('face')!
      const size=node.getAttribute('size');if(size)style.fontSize=({1:'10px',2:'13px',3:'16px',4:'18px',5:'24px',6:'32px',7:'48px'} as Record<string,string>)[size]||'16px'
    }
    if((tag==='ul'||tag==='ol')&&!node.className){style.listStyleType=tag==='ol'?'decimal':'disc';style.paddingLeft ||= '24px'}
    if(/^h[2-4]$/.test(tag)&&!node.className){style.fontSize ||= ({h2:'24px',h3:'20px',h4:'18px'} as Record<string,string>)[tag];style.fontWeight ||= '700';style.marginTop ||= '14px';style.marginBottom ||= '8px'}
    const href=node.getAttribute('href'),followTitle=node.dataset.followTitle==='true'&&node.textContent===node.dataset.renderedTitle
    return [{type:'element',tag,attrs:{...(node.className?{className:node.className}:{}),...(safeRichStyle(style)?{style:safeRichStyle(style)}:{}),...(safeRichHref(href)?{href}:{}),...(node.dataset.documentId?{documentId:node.dataset.documentId}:{}),...(followTitle?{followTitle:true,originalDocumentTitle:node.dataset.originalDocumentTitle}:{}),...(node.dataset.sourceDocument==='true'?{sourceDocument:true}:{})},children:Array.from(node.childNodes).flatMap(parse)}]
  }
  return Array.from(root.childNodes).flatMap(parse)
}
