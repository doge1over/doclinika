import { NextRequest, NextResponse } from 'next/server'
import { getSession, getTokenFromHeaders, hasPermission } from '@/lib/auth'
import { readAudit } from '@/lib/audit'
export async function GET(req: NextRequest) {
 const user=getSession(getTokenFromHeaders(req.headers))
 if(!hasPermission(user,'audit')) return NextResponse.json({error:'Недостаточно прав для просмотра журнала действий'},{status:403})
 return NextResponse.json(readAudit(Number(req.nextUrl.searchParams.get('limit'))||500),{headers:{'Cache-Control':'no-store'}})
}
