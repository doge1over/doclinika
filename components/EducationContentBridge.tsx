'use client'
import { Children, isValidElement, createContext, useContext, useEffect, useRef, useState, type ReactNode, type AnchorHTMLAttributes } from 'react'
import EducationRichContent from './EducationRichContent'
import { withEducationAttachments } from '@/lib/education-rich-document'
type Entry = { id: string; title: string; url?: string; originalUrl?: string; page?: string; _group?: string; parentId?: string; text?: string; originalText?: string; richText?: string; inlineOnly?: boolean }
type EducationPage = 'center' | 'organization'
const EducationContext = createContext<{ items: Entry[] | null; page: EducationPage }>({ items: null, page: 'center' })
function safeDocumentUrl(value?: string) { return value && /^(https?:\/\/|\/(?!\/))/.test(value) ? value : undefined }
export function EducationContentProvider({ page, children }: { page: EducationPage; children: ReactNode }) {
  const [items, setItems] = useState<Entry[] | null>(null)
  const draftReceived = useRef(false)
  const [selection, setSelection] = useState<{ id?: string; program?: string }>({})
  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-education-program], [data-education-section]'))
    const selected = targets.find(element => selection.id ? element.dataset.educationSection === selection.id : selection.program !== undefined && element.dataset.educationProgram === selection.program)
    if (!selected) return
    targets.forEach(element => element.removeAttribute('data-education-selected'))
    selected.setAttribute('data-education-selected', 'true')
    if (selected instanceof HTMLDetailsElement) selected.open = true
    selected.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [selection.id, selection.program, items?.length])
  useEffect(() => {
    let active = true
    const preview = window.parent !== window && new URLSearchParams(window.location.search).has('adminPreview')
    const receive = (event: MessageEvent) => {
      if (!preview || event.origin !== window.location.origin || event.source !== window.parent) return
      if (event.data?.type !== 'education-preview' || !Array.isArray(event.data.items)) return
      draftReceived.current = true
      setItems(event.data.items)
      setSelection({ id: event.data.selectedId, program: event.data.selectedProgram })
    }
    window.addEventListener('message', receive)
    const designPreview = preview && new URLSearchParams(window.location.search).has('designPreview')
    const select = (event: MouseEvent) => {
      if (!designPreview || !(event.target instanceof Element)) return
      const target = event.target.closest<HTMLElement>('[data-education-program], [data-education-section]')
      if (!target) return
      if (event.target.closest('a')) event.preventDefault()
      window.parent.postMessage({ type: 'education-edit-select', program: target.dataset.educationProgram, id: target.dataset.educationSection }, window.location.origin)
      document.querySelectorAll('[data-education-selected]').forEach(element => element.removeAttribute('data-education-selected'))
      target.setAttribute('data-education-selected', 'true')
    }
    const style = document.createElement('style')
    if (designPreview) {
      style.textContent = 'header,footer,main aside,main>div>div.lg\\:hidden,body>aside,[aria-label="Настройки сторонних технологий"]{display:none!important}main{max-width:none!important;padding:12px!important}main>div{display:block!important}article{width:100%!important}body{background:#f5f7fa!important}[data-education-program],[data-education-section]{cursor:pointer}[data-education-selected]{outline:2px solid #146fa8!important;outline-offset:-2px}'
      document.head.appendChild(style)
      document.addEventListener('click', select, true)
    }
    if (preview) window.parent.postMessage({ type: 'education-preview-ready' }, window.location.origin)
    fetch('/api/content/education', { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).then(data => {
      if (active && !draftReceived.current && Array.isArray(data)) setItems(data)
    }).catch(() => {})
    return () => { active = false; window.removeEventListener('message', receive); document.removeEventListener('click', select, true); style.remove() }
  }, [])
  return <EducationContext.Provider value={{ items, page }}>{children}</EducationContext.Provider>
}
export function EducationDocumentLink({ originalUrl, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { originalUrl: string }) {
  const { items } = useContext(EducationContext)
  if (items === null) return <a {...props} href={originalUrl}>{children}</a>
  const item = items.find(entry => (entry.originalUrl || entry.url) === originalUrl)
  if (!item || !safeDocumentUrl(item.url)) return null
  return <a {...props} href={safeDocumentUrl(item.url)}>{item.title || children}</a>
}
export function EducationText({ originalId, children }: { originalId: string; label: string; children: ReactNode }) {
  const { items } = useContext(EducationContext)
  const entry = items?.find(item => item.id === originalId)
  return entry ? <EducationRichContent inline value={entry.richText} text={entry.text} documents={items || []} /> : <>{children}</>
}
export function EducationSection({ originalId, title, children }: { originalId: string; title: string; children?: ReactNode }) {
  const { items } = useContext(EducationContext)
  const entry = items?.find(item => item.id === originalId && item._group === 'education-section')
  if (items !== null && !entry) return null
  const rich = entry ? withEducationAttachments(entry.richText,entry.text || '',(items || []).filter(item=>item.parentId===originalId && !item.originalUrl)) : null
  return <details data-education-section={originalId} className="rounded-xl border border-gray-200 overflow-hidden">
    <summary className="cursor-pointer px-5 py-4 bg-gradient-to-r from-[#F28F20]/5 to-[#14B7E0]/5 font-semibold text-gray-900">{entry?.title || title}</summary>
    <div data-education-content className="px-5 py-4 bg-white border-t border-gray-100 space-y-3 text-gray-700">
      {entry && rich ? <EducationRichContent value={JSON.stringify(rich)} text={entry.text} documents={items || []} /> : children}
    </div>
  </details>
}
export function EducationOrganizationSections({ children }: { children: ReactNode }) {
  const { items } = useContext(EducationContext)
  if (items === null) return <>{children}</>
  const original = new Map(Children.toArray(children).filter(child => isValidElement<{ originalId: string }>(child) && child.type === EducationSection).map(child => {
    const element = child as React.ReactElement<{ originalId: string }>
    return [element.props.originalId, element]
  }))
  const sections = items.filter(item => item._group === 'education-section')
  return <>{sections.map(item => <div key={item.id}>{original.get(item.id) || <EducationSection originalId={item.id} title={item.title} />}</div>)}</>
}
export default function EducationContentBridge() {
  const { items, page } = useContext(EducationContext)
  const added = items?.filter(item => !item.originalUrl && !item.parentId && (item.page || 'center') === page && safeDocumentUrl(item.url)) || []
  if (!added.length) return null
  return <section className="mt-6 space-y-3" aria-label="Учебные материалы">
    <h2 className="text-xl font-bold text-gray-900">Дополнительные материалы</h2>
    {added.map(item => <a key={item.id} href={safeDocumentUrl(item.url)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 font-semibold text-[#146FA8] hover:border-[#F28F20] hover:underline"><span aria-hidden="true">↗</span>{item.title}</a>)}
  </section>
}
