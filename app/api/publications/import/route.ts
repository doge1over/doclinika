import { NextRequest,NextResponse } from 'next/server'
import mammoth from 'mammoth'
import { parseHTML } from 'linkedom'
import { getSession,getTokenFromHeaders,hasPermission } from '@/lib/auth'
import { parsePublicationHtml } from '@/lib/publication-import'
export const runtime='nodejs'
export async function POST(request:NextRequest){
  if(!hasPermission(getSession(getTokenFromHeaders(request.headers)),'publications'))return NextResponse.json({error:'Недостаточно прав для импорта публикаций.'},{status:403})
  try{
    const form=await request.formData(),file=form.get('file')
    if(!(file instanceof File)||!file.name.toLowerCase().endsWith('.docx'))return NextResponse.json({error:'Выберите файл Word в формате .docx. Старый .doc можно скопировать и вставить в поле импорта.'},{status:400})
    if(file.size>10*1024*1024)return NextResponse.json({error:'Размер документа не должен превышать 10 МБ.'},{status:413})
    const result=await mammoth.convertToHtml({buffer:Buffer.from(await file.arrayBuffer())},{convertImage:mammoth.images.imgElement(()=>Promise.resolve({src:''}))})
    if(result.value.length>2_000_000)return NextResponse.json({error:'Документ слишком большой для импорта. Разделите список на части.'},{status:413})
    const {document}=parseHTML(`<html><body>${result.value}</body></html>`),items=parsePublicationHtml(document.body)
    if(items.length>1000)return NextResponse.json({error:'В одном списке допускается не более 1000 публикаций.'},{status:400})
    if(!items.length)return NextResponse.json({error:'В документе не найден список публикаций.'},{status:400})
    return NextResponse.json({items,messages:result.messages.map(message=>message.message),count:items.length})
  }catch{return NextResponse.json({error:'Не удалось прочитать Word-документ. Проверьте файл .docx или скопируйте список из Word и вставьте его в поле импорта.'},{status:400})}
}
