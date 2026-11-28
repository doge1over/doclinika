import fs from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const types: Record<string, string> = { '.pdf': 'application/pdf', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
export async function GET(_request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await context.params
  if (parts.length !== 1 || !/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(parts[0])) return new NextResponse(null, { status: 404 })
  const type = types[path.extname(parts[0]).toLowerCase()]
  if (!type) return new NextResponse(null, { status: 404 })
  try {
    const bytes = await fs.readFile(path.join(process.cwd(), 'public/uploads', parts[0]))
    return new NextResponse(bytes, { headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable' } })
  } catch { return new NextResponse(null, { status: 404 }) }
}
