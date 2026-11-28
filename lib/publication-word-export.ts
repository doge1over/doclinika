import JSZip from 'jszip'
import { asEducationDocument, educationNodeChildren, safeRichHref, type EducationRichNode } from './education-rich-document'
import { removePublicationNumber, type PublicationRecord } from './publications'

const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const packageRelationships = 'http://schemas.openxmlformats.org/package/2006/relationships'
const documentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function xml(value: string) {
  return value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function run(text: string, properties = '') {
  const content = text.split(/\r\n?|\n/).map(line => `<w:t xml:space="preserve">${xml(line)}</w:t>`).join('<w:br/>')
  return `<w:r>${properties ? `<w:rPr>${properties}</w:rPr>` : ''}${content}</w:r>`
}

const formatting: Record<string, string> = {
  b: '<w:b/>', strong: '<w:b/>', i: '<w:i/>', em: '<w:i/>',
  u: '<w:u w:val="single"/>', s: '<w:strike/>', strike: '<w:strike/>',
  sub: '<w:vertAlign w:val="subscript"/>', sup: '<w:vertAlign w:val="superscript"/>',
}

export async function downloadPublicationsWord(page: { id: string; title: string }, items: PublicationRecord[]) {
  const links: string[] = []
  const paragraphs = items.filter(item => item.text.trim()).map((item, index) => {
    const documents = item.documents ?? []
    const render = (nodes: EducationRichNode[], styles: string[] = []): string => nodes.map(node => {
      if (node.type === 'text') return run(node.text, styles.map(tag => formatting[tag]).join(''))
      if (node.tag === 'br') return '<w:r><w:br/></w:r>'

      const style = formatting[node.tag]
      const nextStyles = style && !styles.some(tag => formatting[tag] === style) ? [...styles, node.tag] : styles
      const href = documents.find(document => document.id === node.attrs?.documentId)?.url || node.attrs?.href
      const children = educationNodeChildren(node, documents)
      if (node.tag === 'a' && safeRichHref(href)) {
        links.push(new URL(href, location.origin).href)
        return `<w:hyperlink r:id="rId${links.length}">${render(children, nextStyles)}</w:hyperlink>`
      }

      const content = render(children, nextStyles)
      return content && /^(p|div|li|blockquote|h[2-4]|tr)$/.test(node.tag) ? content + '<w:r><w:br/></w:r>' : content
    }).join('')

    const nodes = removePublicationNumber(asEducationDocument(item.richText, item.text).nodes)
    const content = render(nodes).replace(/(?:<w:r><w:br\/><\/w:r>)+$/, '')
    return `<w:p>${run(`${index + 1}. `)}${content}</w:p>`
  })

  const zip = new JSZip()
  zip.file('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="${documentType}.main+xml"/></Types>`)
  zip.file('_rels/.rels', `<Relationships xmlns="${packageRelationships}"><Relationship Id="rId1" Type="${office}/officeDocument" Target="word/document.xml"/></Relationships>`)
  zip.file('word/document.xml', `<w:document xmlns:w="${word}" xmlns:r="${office}"><w:body>${paragraphs.join('')}</w:body></w:document>`)
  if (links.length) {
    const relationships = links.map((href, index) => `<Relationship Id="rId${index + 1}" Type="${office}/hyperlink" Target="${xml(href)}" TargetMode="External"/>`)
    zip.file('word/_rels/document.xml.rels', `<Relationships xmlns="${packageRelationships}">${relationships.join('')}</Relationships>`)
  }

  const blob = await zip.generateAsync({ type: 'blob', mimeType: documentType, compression: 'DEFLATE' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Публикации — ${page.title.replace(/[<>:"/\\|?*]/g, ' ')}.docx`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
