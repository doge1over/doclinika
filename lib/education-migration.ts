import { asEducationDocument, educationDocumentIds, educationDocumentText, readEducationDocument, withEducationAttachments, type EducationRichNode } from './education-rich-document'
import { readEducationRichText } from './education-rich-text'
import { educationPriceGroup } from './education-prices'
type Item = { id: string; [key: string]: any }
export function normalizeEducationRecords(stored: Item[], defaults: Item[]): Item[] {
  const hasSettings = stored.some(item => item.id === 'education-settings')
  const result: Item[] = stored.map(item => {
    const original = defaults.find(value => value.originalUrl && value.originalUrl === (item.originalUrl || item.url))
    return { ...original, ...item, page: item.page || original?.page || 'organization', parentId: item.parentId || original?.parentId }
  })
  if (!hasSettings) {
    for (const item of defaults) if ((item._group === 'education-section' || item._group === 'education-text' || item._group === 'education-settings') && !result.some(value => value.id === item.id)) result.push({ ...item })
    const unattached = result.filter(item => item._group !== educationPriceGroup && item.url && !item.originalUrl && !item.parentId && item.programId === undefined)
    if (unattached.length) {
      const id = 'education-legacy-materials'
      result.push({ id, _group:'education-section', page:'organization', title:'Учебные материалы', text:'' })
      unattached.forEach(item => { item.page='organization'; item.parentId=id })
    }
  }
  const documents = result.filter(item => item.url)
  const ids = new Map(defaults.filter(item => item.originalUrl).map(item => [item.id, result.find(record => record.originalUrl === item.originalUrl)?.id || item.id]))
  const remap = (nodes: EducationRichNode[]): EducationRichNode[] => nodes.map(node => node.type === 'text' ? node : { ...node, attrs: { ...node.attrs, ...(node.attrs?.documentId ? { documentId: ids.get(node.attrs.documentId) || node.attrs.documentId } : {}) }, children: remap(node.children) })
  for (const item of result) {
    if (item.id === 'education-settings') { item.version=3;continue }
    if (item._group !== 'education-section' && item._group !== 'education-text') continue
    const original = defaults.find(value => value.id === item.id)
    const source = original ? readEducationDocument(original.richText) : null
    let rich = readEducationDocument(item.richText)
    if (!rich) {
      const unchanged = original && !item.richText && (item.text === item.originalText || String(item.text || '').trim() === String(original.originalText || '').trim() || String(item.text || '').trim() === String(original.text || '').trim())
      if (unchanged && source) rich = {version:2,nodes:remap(source.nodes)}
      else {
        const legacy = asEducationDocument(readEducationRichText(item.richText) ? item.richText : undefined, String(item.text || ''))
        rich = {version:2,nodes:[{type:'element',tag:'div',attrs:{style:{whiteSpace:'pre-wrap'}},children:legacy.nodes}]}
        if (source && item._group === 'education-section') {
          const referenced = educationDocumentIds(rich.nodes)
          const visit = (node: EducationRichNode) => {
            if (node.type !== 'element') return
            const mappedId = node.attrs?.documentId ? ids.get(node.attrs.documentId) || node.attrs.documentId : undefined
            if (node.tag === 'a' && mappedId && !referenced.has(mappedId) && documents.some(doc => doc.id === mappedId)) { rich!.nodes.push({type:'element',tag:'p',children:remap([node])});referenced.add(mappedId);return }
            node.children.forEach(visit)
          }
          source.nodes.forEach(visit)
        }
      }
    }
    if (item._group === 'education-section') rich = withEducationAttachments(JSON.stringify(rich),'',documents.filter(doc=>doc.parentId===item.id && !doc.originalUrl))
    item.richText=JSON.stringify(rich)
    item.text=educationDocumentText(rich.nodes,documents)
  }
  return result
}
