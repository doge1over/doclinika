import { readEducationRichText, safeEducationUrl, type EducationDocument, type EducationInline } from './education-rich-text'

export type EducationRichNode = { type: 'text'; text: string } | { type: 'element'; tag: string; attrs?: { className?: string; style?: Record<string, string>; href?: string; documentId?: string; followTitle?: boolean; originalDocumentTitle?: string; sourceDocument?: boolean; image?: { src: string; alt: string; width?: string } }; children: EducationRichNode[] }
export type EducationRichDocument = { version: 2; nodes: EducationRichNode[] }
export const educationRichTags = new Set(['p','div','span','strong','b','em','i','u','s','strike','br','h2','h3','h4','ul','ol','li','blockquote','a','table','thead','tbody','tr','td','th','hr','sub','sup'])
const styleKeys = new Set(['color','backgroundColor','fontSize','fontFamily','fontWeight','fontStyle','textDecoration','textAlign','lineHeight','whiteSpace','marginTop','marginBottom','marginLeft','paddingLeft','paddingRight','borderLeft','borderColor','listStyleType'])
export function safeRichStyle(style: unknown): Record<string, string> | undefined {
  if (!style || typeof style !== 'object') return undefined
  const result: Record<string,string> = {}
  for (const [key, value] of Object.entries(style)) if (styleKeys.has(key) && typeof value === 'string' && value.length <= 150 && !/url\s*\(|expression|[;{}<>@\\]/i.test(value)) result[key] = value
  return Object.keys(result).length ? result : undefined
}
export function safeRichHref(value: unknown): value is string {
  return safeEducationUrl(value) || (typeof value === 'string' && /^(mailto:[^\s<>]+@[^\s<>]+|tel:\+?[\d()-]+)$/.test(value))
}
export function readEducationDocument(value?: string): EducationRichDocument | null {
  if (!value) return null
  try {
    const parsed = JSON.parse(value)
    if (parsed?.version !== 2 || !Array.isArray(parsed.nodes)) return null
    let count = 0
    const read = (node: any, depth = 0): EducationRichNode => {
      if (++count > 10000 || depth > 40 || !node) throw new Error('Invalid document')
      if (node.type === 'text' && typeof node.text === 'string') return { type: 'text', text: node.text }
      if (node.type !== 'element' || !educationRichTags.has(node.tag) || !Array.isArray(node.children)) throw new Error('Invalid element')
      const attrs = node.attrs || {}
      return { type: 'element', tag: node.tag, attrs: {
        ...(typeof attrs.className === 'string' && attrs.className.length < 2000 ? { className: attrs.className } : {}),
        ...(safeRichStyle(attrs.style) ? { style: safeRichStyle(attrs.style) } : {}),
        ...(safeRichHref(attrs.href) ? { href: attrs.href } : {}),
        ...(typeof attrs.documentId === 'string' ? { documentId: attrs.documentId } : {}),
        ...(attrs.followTitle === true ? { followTitle: true } : {}),
        ...(typeof attrs.originalDocumentTitle === 'string' ? { originalDocumentTitle: attrs.originalDocumentTitle } : {}),
        ...(attrs.sourceDocument === true ? { sourceDocument: true } : {}),
      }, children: node.children.map((child: unknown) => read(child, depth + 1)) }
    }
    return { version: 2, nodes: parsed.nodes.map((node: unknown) => read(node)) }
  } catch { return null }
}
export function plainEducationNode(text: string): EducationRichNode { return { type: 'text', text } }
export function legacyEducationNodes(parts: EducationInline[]): EducationRichNode[] {
  return parts.map(part => {
    let node: EducationRichNode = plainEducationNode(part.text)
    if (part.bold) node = { type:'element', tag:'strong', children:[node] }
    if (part.url || part.documentId) node = { type:'element', tag:'a', attrs:{ href:part.url, documentId:part.documentId }, children:[node] }
    return node
  })
}
export function asEducationDocument(value?: string, text = ''): EducationRichDocument {
  return readEducationDocument(value) || { version:2, nodes:legacyEducationNodes(readEducationRichText(value) || [{text}]) }
}
export function educationNodeChildren(node: Extract<EducationRichNode,{type:'element'}>, documents: EducationDocument[]) {
  const document = documents.find(item => item.id === node.attrs?.documentId)
  if (node.attrs?.sourceDocument && node.attrs.documentId && !document) return []
  return node.attrs?.followTitle && document?.title && document.title !== node.attrs.originalDocumentTitle ? [plainEducationNode(document.title)] : node.children
}
export function educationDocumentText(nodes: EducationRichNode[], documents: EducationDocument[] = []): string {
  return nodes.map(node => {
    if (node.type === 'text') return node.text
    if (node.tag === 'br') return '\n'
    const content = educationDocumentText(educationNodeChildren(node, documents), documents)
    return /^(p|div|h[2-4]|li|blockquote|tr)$/.test(node.tag) && content ? content + (content.endsWith('\n') ? '' : '\n') : content
  }).join('')
}
export function educationDocumentIds(nodes: EducationRichNode[]): Set<string> {
  const ids = new Set<string>()
  const visit = (node: EducationRichNode) => { if(node.type==='element'){ if(node.attrs?.documentId)ids.add(node.attrs.documentId);node.children.forEach(visit) } }
  nodes.forEach(visit); return ids
}
export function withEducationAttachments(value: string | undefined, text: string, documents: (EducationDocument & { inlineOnly?: boolean })[] = []): EducationRichDocument {
  const rich = asEducationDocument(value, text), ids = educationDocumentIds(rich.nodes)
  const attachments: EducationRichNode[] = documents.filter(doc => !doc.inlineOnly && safeRichHref(doc.url) && !ids.has(doc.id)).map(doc => ({ type:'element',tag:'p',children:[{type:'element',tag:'a',attrs:{documentId:doc.id,href:doc.url,followTitle:true},children:[plainEducationNode(doc.title || 'Документ')]}] }))
  return {version:2,nodes:[...rich.nodes,...attachments]}
}
