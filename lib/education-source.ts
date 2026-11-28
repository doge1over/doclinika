import ts from 'typescript'
import { educationRichTags, educationDocumentText, type EducationRichNode } from './education-rich-document'
type SourceItem = { id: string; [key: string]: unknown }
const entities:Record<string,string>={nbsp:'\u00a0',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",ndash:'–',mdash:'—'}
function decode(value: string) { return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(all,key)=>key.startsWith('#x')?String.fromCodePoint(parseInt(key.slice(2),16)):key.startsWith('#')?String.fromCodePoint(Number(key.slice(1))):entities[key]??all) }
function jsxText(value:string) {
  const lines=value.split(/\r\n|\n|\r/),last=lines.reduce((last,line,index)=>/[^ \t]/.test(line)?index:last,0)
  return decode(lines.map((line,index)=>{let text=line.replace(/\t/g,' ');if(index!==0)text=text.replace(/^ +/,'');if(index!==lines.length-1)text=text.replace(/ +$/,'');return text+(text&&index!==last?' ':'')}).join(''))
}
function attributes(node:ts.JsxOpeningElement|ts.JsxSelfClosingElement) {
  const result:Record<string,string>={}
  for(const attribute of node.attributes.properties) if(ts.isJsxAttribute(attribute)&&attribute.initializer&&ts.isStringLiteral(attribute.initializer))result[attribute.name.getText()]=decode(attribute.initializer.text)
  return result
}
export function educationSourceDefaults(centerSource:string, organizationSource:string): SourceItem[] {
  const center=ts.createSourceFile('center.tsx',centerSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),organization=ts.createSourceFile('organization.tsx',organizationSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
  const items:SourceItem[]=[],documents=new Map<string,SourceItem>()
  for(const ast of [center,organization]) {
    const visit=(node:ts.Node)=>{
      if(ts.isJsxElement(node)) {
        const opening=node.openingElement,tag=opening.tagName.getText(ast),attrs=attributes(opening),url=attrs.originalUrl||attrs.href
        if((tag==='EducationDocumentLink'||tag==='a')&&url?.startsWith('https://doclinika.ru/wp-content/uploads/')&&!documents.has(url)) {
          const title=node.children.map(child=>ts.isJsxText(child)?jsxText(child.text):'').join('').trim()
          const item={id:`seed-education-${documents.size}`,title,url,originalUrl:url,page:ast===center?'center':'organization'}
          documents.set(url,item);items.push(item)
        }
      }
      node.forEachChild(visit)
    };visit(ast)
  }
  const convert=(node:ts.JsxChild,ast:ts.SourceFile):EducationRichNode[]=>{
    if(ts.isJsxText(node)){const text=jsxText(node.text);return text?[{type:'text',text}]:[]}
    if(ts.isJsxExpression(node)){return node.expression&&ts.isStringLiteral(node.expression)?[{type:'text',text:node.expression.text}]:[]}
    if(!ts.isJsxElement(node)&&!ts.isJsxSelfClosingElement(node))return []
    const opening=ts.isJsxElement(node)?node.openingElement:node,originalTag=opening.tagName.getText(ast),attrs=attributes(opening),tag=originalTag==='EducationDocumentLink'?'a':originalTag.toLowerCase()
    if(!educationRichTags.has(tag))return []
    const doc=documents.get(attrs.originalUrl||attrs.href)
    return [{type:'element',tag,attrs:{...(attrs.className?{className:attrs.className}:{}),...((attrs.originalUrl||attrs.href)?{href:attrs.originalUrl||attrs.href}:{}),...(doc?{documentId:doc.id,followTitle:true,originalDocumentTitle:String(doc.title),sourceDocument:true}:{})},children:ts.isJsxElement(node)?node.children.flatMap(child=>convert(child,ast)):[]}]
  }
  const sourceDocuments=[...documents.values()].map(item=>({id:item.id,title:String(item.title),url:String(item.url)}))
  const visit=(node:ts.Node,ast:ts.SourceFile)=>{
    if(ts.isJsxElement(node)) {
      const tag=node.openingElement.tagName.getText(ast),attrs=attributes(node.openingElement)
      if(tag==='EducationSection'||tag==='EducationText') {
        const nodes=node.children.flatMap(child=>convert(child,ast)),richText=JSON.stringify({version:2,nodes}),text=educationDocumentText(nodes,sourceDocuments)
        const raw=node.children.map(child=>child.getText(ast)).join('')
        const originalText=raw.replace(/\{\/\*[\s\S]*?\*\/\}/g,'').replace(/<EducationDocumentLink[\s\S]*?<\/EducationDocumentLink>/g,'').replace(/<\/(?:p|div|li)>/g,'\n').replace(/<[^>]*>/g,'').split('\n').map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')
        items.push({id:attrs.originalId,_group:tag==='EducationSection'?'education-section':'education-text',page:ast===center?'center':'organization',title:attrs.title||attrs.label,text,richText,originalText})
        if(tag==='EducationSection')for(const item of documents.values())if(raw.includes(String(item.originalUrl))){item.parentId ||= attrs.originalId;item.sectionIds=[...(Array.isArray(item.sectionIds)?item.sectionIds:[]),attrs.originalId]}
      }
    }
    node.forEachChild(child=>visit(child,ast))
  }
  visit(center,center);visit(organization,organization)
  items.push({id:'education-settings',_group:'education-settings',version:3})
  return items
}
