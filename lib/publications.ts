import { asEducationDocument, educationDocumentText, type EducationRichNode } from './education-rich-document'
import type { EducationDocument } from './education-rich-text'
export type PublicationRecord = { id: string; pageId: string; text: string; richText?: string; anchorId?: string; documents?: EducationDocument[] }
export const publicationPages = [
  {id:'histology',path:'/gruppa-gistologii-i-patomorfologii',title:'Отдел гистологии и патоморфологии'},
  {id:'development',path:'/farmacevticheskaya-razrabotka',title:'Разработка лекарственных форм'},
  {id:'pharmacokinetics',path:'/farmakokinetika',title:'Фармакокинетика'},
  {id:'immunogenicity',path:'/immunogennost-aktivnost',title:'Иммуноактивность'},
  {id:'diagnostics',path:'/gruppa-biohimii-i-gematologii',title:'Отдел лабораторной диагностики'},
  {id:'genotoxicity',path:'/toksikologiya/genotoksichnost',title:'Генотоксичность'},
  {id:'immunotoxicity',path:'/toksikologiya/immunotoksichnost-antigennost',title:'Иммунотоксичность и антигенность'},
  {id:'carcinogenicity',path:'/toksikologiya/kantserogennost',title:'Канцерогенность'},
  {id:'reproductive-toxicity',path:'/toksikologiya/reproduktivnaya-toksichnost',title:'Репродуктивная токсичность'},
  {id:'repeated-dose-toxicity',path:'/toksikologiya/toksichnost-pri-mnogokratnom-vvedenii',title:'Токсичность при многократном введении'},
  {id:'pharmacodynamics',path:'/farmakologicheskie-issledovaniya/farmakodinamika',title:'Фармакодинамика',anchorPrefix:'farmakodinamika-publication'},
  {id:'safety-pharmacology',path:'/farmakologicheskie-issledovaniya/farmakologicheskaya-bezopasnost',title:'Фармакологическая безопасность'},
  {id:'microbiology',path:'/mikrobiologicheskaya-laboratoriya',title:'Отдел микробиологии'},
  {id:'innovation',path:'/innovatsionnaya-deyatelnost',title:'Инновационная деятельность'},
  {id:'pharmacy',path:'/provizorskaya-sluzhba',title:'Провизорская служба'},
  {id:'animals',path:'/laboratornye-zhivotnye',title:'Лабораторные животные'},
  {id:'quality',path:'/obespechenie-kachestva',title:'Обеспечение качества'},
] as const
export function publicationKey(text: string) { return text.normalize('NFKC').toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]/gu,'') }
export function publicationPlainText(item: Pick<PublicationRecord,'richText'|'text'|'documents'>) { return educationDocumentText(asEducationDocument(item.richText,item.text).nodes,item.documents).trim() }
export function stripPublicationNumber(value: string) { return value.replace(/^\s*(?:\[\s*\d{1,3}\s*\]\s*|\d{1,3}[.)]\s+)/,'').trim() }
export function removePublicationNumber(nodes: EducationRichNode[]): EducationRichNode[] {
  const copy=structuredClone(nodes)
  let remaining=educationDocumentText(copy).match(/^\s*(?:\[\s*\d{1,3}\s*\]\s*|\d{1,3}[.)]\s+)/)?.[0].length||0
  const trim=(node:EducationRichNode)=>{
    if(!remaining)return
    if(node.type==='text'){const count=Math.min(remaining,node.text.length);node.text=node.text.slice(count);remaining-=count;return}
    node.children.forEach(trim)
  };copy.forEach(trim);return copy
}

export const publicationReferencedAnchors: readonly string[] = ["farmakodinamika-publication-48","farmakodinamika-publication-49","farmakodinamika-publication-39","farmakodinamika-publication-1","farmakodinamika-publication-30","farmakodinamika-publication-31","farmakodinamika-publication-58","farmakodinamika-publication-50","farmakodinamika-publication-28","farmakodinamika-publication-42","farmakodinamika-publication-40","farmakodinamika-publication-43","farmakodinamika-publication-7","farmakodinamika-publication-8","farmakodinamika-publication-21","farmakodinamika-publication-19","farmakodinamika-publication-3","farmakodinamika-publication-23","farmakodinamika-publication-16","farmakodinamika-publication-54","farmakodinamika-publication-56","farmakodinamika-publication-52","farmakodinamika-publication-34","farmakodinamika-publication-22","farmakodinamika-publication-18","farmakodinamika-publication-44","farmakodinamika-publication-38","farmakodinamika-publication-57","farmakodinamika-publication-33","farmakodinamika-publication-45","farmakodinamika-publication-35","farmakodinamika-publication-37","farmakodinamika-publication-2","farmakodinamika-publication-46","farmakodinamika-publication-47","farmakodinamika-publication-53","farmakodinamika-publication-51","farmakodinamika-publication-4","farmakodinamika-publication-24","farmakodinamika-publication-32","farmakodinamika-publication-5","farmakodinamika-publication-10","farmakodinamika-publication-27","farmakodinamika-publication-41","farmakodinamika-publication-29","farmakodinamika-publication-15","farmakodinamika-publication-12","farmakodinamika-publication-13","farmakodinamika-publication-59","farmakodinamika-publication-60","farmakodinamika-publication-25","farmakodinamika-publication-26","farmakodinamika-publication-6","farmakodinamika-publication-11","farmakodinamika-publication-55","farmakodinamika-publication-9","farmakodinamika-publication-61","farmakodinamika-publication-36","farmakodinamika-publication-20"]
