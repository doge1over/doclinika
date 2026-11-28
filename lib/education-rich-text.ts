export type EducationInline = { text: string; url?: string; documentId?: string; bold?: boolean }
export type EducationDocument = { id: string; title?: string; url?: string }
export const documentDragType = 'application/x-doclinika-document'
export function safeEducationUrl(value: unknown): value is string {
  return typeof value === 'string' && /^(https?:\/\/|\/(?!\/))/.test(value) && !/[\u0000-\u0020]/.test(value)
}
export function readEducationRichText(value?: string): EducationInline[] | null {
  if (!value) return null
  try {
    const parts: unknown = JSON.parse(value)
    if (!Array.isArray(parts) || parts.length > 2000) return null
    return parts.map(part => {
      if (!part || typeof part.text !== 'string') throw new Error('Invalid text')
      return { text: part.text, ...(part.bold === true ? { bold: true } : {}), ...(safeEducationUrl(part.url) ? { url: part.url } : {}), ...(typeof part.documentId === 'string' ? { documentId: part.documentId } : {}) }
    })
  } catch { return null }
}
export function educationReferencedDocuments(value?: string) {
  return new Set((readEducationRichText(value) || []).map(part => part.documentId).filter(Boolean))
}
