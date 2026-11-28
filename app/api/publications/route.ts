import { NextRequest, NextResponse } from 'next/server'
import { getSession,getTokenFromHeaders,hasPermission } from '@/lib/auth'
import { readAllPublications,publicationRevision } from '@/lib/publication-storage'
import { publicationPages } from '@/lib/publications'
export async function GET(request:NextRequest){
  if(!hasPermission(getSession(getTokenFromHeaders(request.headers)),'publications'))return NextResponse.json({error:'Недостаточно прав для управления публикациями.'},{status:403})
  const items=readAllPublications()
  return NextResponse.json({items,pages:publicationPages.map(page=>({...page,count:items.filter(item=>item.pageId===page.id).length,revision:publicationRevision(items.filter(item=>item.pageId===page.id))}))},{headers:{'Cache-Control':'no-store'}})
}
