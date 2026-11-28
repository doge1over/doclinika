import { educationDocumentText,safeRichHref,type EducationRichNode } from './education-rich-document'
export type ImportedPublication = { text: string; richText: string }
type ImportNode = { nodeType:number; nodeName:string; textContent:string|null; childNodes:ArrayLike<ImportNode>; getAttribute?:(name:string)=>string|null }
type Unit = { nodes:EducationRichNode[]; text:string; marked:boolean; startsParagraph?:boolean }
const heading=/^(?:список\s+(?:публикаций|литературы)|публикации(?:\s+по\s+теме)?|библиографи[яи]|references|bibliography)\s*[:.]?$/i
const numbered=/^\s*(?:\[\s*\d{1,3}\s*\]\s*|\d{1,3}[.)]\s+)/
function convert(node:ImportNode,inheritedBold=false):EducationRichNode[]{
  if(node.nodeType===3){
    if(!node.textContent)return []
    const text:EducationRichNode={type:'text',text:node.textContent.replace(/\u00a0/g,' ')}
    return inheritedBold?[{type:'element',tag:'strong',children:[text]}]:[text]
  }
  const tag=node.nodeName.toLowerCase(),style=node.getAttribute?.('style')||''
  if(/^(script|style|img|iframe|object|svg|button|input)$/.test(tag)||/mso-list\s*:\s*ignore/i.test(style))return []
  if(tag==='br')return [{type:'text',text:' '}]
  const weight=Array.from(style.matchAll(/(?:^|;)\s*font-weight\s*:\s*([^;]+)/gi)).at(-1)?.[1].replace(/\s*!important\s*$/i,'').trim().toLowerCase()
  let bold=inheritedBold||tag==='b'||tag==='strong'
  if(weight==='normal'||weight==='lighter')bold=false
  else if(weight==='bold'||weight==='bolder')bold=true
  else if(weight&&/^\d+$/.test(weight))bold=Number(weight)>=600
  let nodes=Array.from(node.childNodes).flatMap(child=>convert(child,bold))
  if((tag==='a')&&safeRichHref(node.getAttribute?.('href')))return [{type:'element',tag:'a',attrs:{href:node.getAttribute!('href')!},children:nodes}]
  if(/^(i|em)$/.test(tag)||/font-style\s*:\s*italic/i.test(style))nodes=[{type:'element',tag:'em',children:nodes}]
  if(tag==='u'||/text-decoration[^:]*:\s*underline/i.test(style))nodes=[{type:'element',tag:'u',children:nodes}]
  if(tag==='sup'||tag==='sub')nodes=[{type:'element',tag,children:nodes}]
  if(tag==='p'||tag==='div')nodes.push({type:'text',text:' '})
  return nodes
}
function stripNodes(nodes:EducationRichNode[]):EducationRichNode[]{
  const raw=educationDocumentText(nodes),prefix=raw.match(numbered)?.[0]||raw.match(/^\s+/)?.[0]||''
  let remaining=prefix.length
  const remove=(node:EducationRichNode):EducationRichNode=>node.type==='text'?{...node,text:remaining>0?(()=>{const cut=Math.min(remaining,node.text.length);remaining-=cut;return node.text.slice(cut)})():node.text}:{...node,children:node.children.map(remove)}
  return nodes.map(remove)
}
function linkify(nodes:EducationRichNode[]):EducationRichNode[]{
  return nodes.flatMap(node=>{
    if(node.type==='element')return [{...node,children:node.tag==='a'?node.children:linkify(node.children)}]
    const result:EducationRichNode[]=[];let start=0
    for(const match of node.text.matchAll(/https?:\/\/[^\s<>]+|10\.\d{4,9}\/[^\s<>]+/g)){
      const value=match[0].replace(/[.,;]+$/,'');if(match.index>start)result.push({type:'text',text:node.text.slice(start,match.index)})
      result.push({type:'element',tag:'a',attrs:{href:value.startsWith('http')?value:`https://doi.org/${value}`},children:[{type:'text',text:value}]});start=match.index+value.length
    }
    if(start<node.text.length)result.push({type:'text',text:node.text.slice(start)})
    return result.length?result:[node]
  })
}
function normalizeInlineSpaces(nodes:EducationRichNode[]):EducationRichNode[]{
  let previousTextEndsWithSpace=true
  let lastText:Extract<EducationRichNode,{type:'text'}>|undefined
  const normalize=(node:EducationRichNode):EducationRichNode=>{
    if(node.type==='element')return {...node,children:node.children.map(normalize)}
    const collapsed=node.text.replace(/\s+/g,' ')
    const text=previousTextEndsWithSpace?collapsed.trimStart():collapsed
    const result={...node,text}
    if(text){previousTextEndsWithSpace=text.endsWith(' ');lastText=result}
    return result
  }
  const normalized=nodes.map(normalize)
  if(lastText)lastText.text=lastText.text.trimEnd()
  return normalized
}
function assemble(units:Unit[]):ImportedPublication[]{
  units=units.filter(unit=>unit.text.trim()&&!heading.test(unit.text.trim()))
  const groups:EducationRichNode[][]=[]
  const explicit=units.some(unit=>unit.marked)
  const authorStart=(text:string)=>/^[A-ZА-ЯЁ][\p{L}'’\-]+\s+[A-ZА-ЯЁ][.\s]/u.test(text.trim())||/^[A-ZА-ЯЁ][\p{L}'’\-]+\s+[A-ZА-ЯЁ]\./u.test(text.trim())
  const wrapCitations=!explicit&&units.length>0&&authorStart(units[0].text)
  for(const unit of units){
    const nodes=stripNodes(unit.nodes)
    if((explicit&&!unit.marked&&groups.length)||(wrapCitations&&!unit.startsParagraph&&!authorStart(unit.text)&&groups.length))groups.at(-1)!.push({type:'text',text:' '},...nodes)
    else groups.push(nodes)
  }
  return groups.map(group=>{
    const nodes=linkify(normalizeInlineSpaces(group))
    return {text:educationDocumentText(nodes),richText:JSON.stringify({version:2,nodes})}
  }).filter(item=>item.text.length>0)
}
export function parsePublicationHtml(root:ImportNode):ImportedPublication[]{
  const units:Unit[]=[]
  const visit=(node:ImportNode)=>{
    const tag=node.nodeName.toLowerCase()
    if(['li','p','h1','h2','h3','h4'].includes(tag)){
      const nodes=convert(node),text=educationDocumentText(nodes).replace(/\s+/g,' ').trim()
      units.push({nodes,text,marked:tag==='li'||numbered.test(text)||/mso-list\s*:/i.test(node.getAttribute?.('style')||'')});return
    }
    const children=Array.from(node.childNodes)
    if(tag==='div'&&!children.some(child=>child.nodeType===1&&/^(p|div|ol|ul|li|h[1-4])$/i.test(child.nodeName))){const nodes=convert(node),text=educationDocumentText(nodes).trim();if(text)units.push({nodes,text,marked:numbered.test(text)});return}
    children.forEach(visit)
  };visit(root)
  if(!units.length){const nodes=convert(root),text=educationDocumentText(nodes);if(text.trim())units.push({nodes,text,marked:numbered.test(text)})}
  return assemble(units)
}
export function parsePublicationText(value:string):ImportedPublication[]{
  const normalized=value.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').trim()
  if(!normalized)return []
  const lines=normalized.split('\n').map(text=>text.trim()).filter(Boolean)
  const explicit=lines.some(line=>numbered.test(line))
  const hasParagraphs=!explicit&&/\n\s*\n/.test(normalized)
  const texts=hasParagraphs?normalized.split(/\n\s*\n/).map(text=>text.replace(/\s*\n\s*/g,' ')):lines
  return assemble(texts.map(text=>({text,nodes:[{type:'text',text}],marked:numbered.test(text),startsParagraph:hasParagraphs})))
}
