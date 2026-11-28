import { NextRequest, NextResponse } from 'next/server'
import { getClientIP,getSession,getTokenFromHeaders,hasPermission } from '@/lib/auth'
import { publicationPages } from '@/lib/publications'
import { readAllPublications,publicationRevision,validatePublicationPage,publicationContentItems } from '@/lib/publication-storage'
import { saveSection } from '@/lib/content'
import { ensureDailyBackup,createBackup } from '@/lib/backups'
import { diffAuditRecords,auditChangeSummary } from '@/lib/audit-diff'
import { writeAudit } from '@/lib/audit'
export async function GET(_request:NextRequest,context:{params:Promise<{page:string}>}){
  const {page}=await context.params
  if(!publicationPages.some(item=>item.id===page))return NextResponse.json({error:'Страница не найдена.'},{status:404})
  const items=readAllPublications().filter(item=>item.pageId===page)
  return NextResponse.json(items,{headers:{'Cache-Control':'no-store',ETag:`"${publicationRevision(items)}"`}})
}
export async function PUT(request:NextRequest,context:{params:Promise<{page:string}>}){
  const user=getSession(getTokenFromHeaders(request.headers))
  if(!hasPermission(user,'publications'))return NextResponse.json({error:'Недостаточно прав для управления публикациями.'},{status:403})
  const {page:pageId}=await context.params,page=publicationPages.find(page=>page.id===pageId)
  if(!page)return NextResponse.json({error:'Страница не найдена.'},{status:404})
  let body:any;try{body=await request.json()}catch{return NextResponse.json({error:'Некорректные данные.'},{status:400})}
  if(!body||typeof body!=='object')return NextResponse.json({error:'Некорректные данные.'},{status:400})
  const all=readAllPublications(),previous=all.filter(item=>item.pageId===pageId)
  if(typeof body.revision!=='string')return NextResponse.json({error:'Обновите список перед сохранением.'},{status:400})
  if(body.revision!==publicationRevision(previous))return NextResponse.json({error:'Эту страницу уже изменил другой пользователь. Ваш черновик сохранён в редакторе; обновите данные перед повторным сохранением.'},{status:409})
  try{
    const items=validatePublicationPage(body.items,pageId,previous,all),changes=diffAuditRecords(previous,items,'publications')
    ensureDailyBackup();createBackup('change',user!.username)
    saveSection('publications',publicationContentItems([...all.filter(item=>item.pageId!==pageId),...items]))
    writeAudit(user,'content_saved','publications',getClientIP(request.headers),page.title,auditChangeSummary(changes),changes)
    return NextResponse.json({success:true,items,revision:publicationRevision(items)})
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Не удалось сохранить публикации.'},{status:400})}
}
