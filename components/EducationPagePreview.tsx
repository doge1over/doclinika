'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

export default function EducationPagePreview({ items, initialPage = '/glavnaya', embedded = false, onSelect, selectedId, selectedProgram }: { items: unknown[]; initialPage?: string; embedded?: boolean; selectedId?: string; selectedProgram?: string; onSelect?: (selection: { id?: string; program?: string }) => void }) {
  const [open, setOpen] = useState(embedded)
  const [page, setPage] = useState(initialPage)
  const [mobile, setMobile] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: 'education-preview', items, selectedId, selectedProgram }, window.location.origin)
  }, [items, selectedId, selectedProgram])
  useEffect(() => {
    if (!open) return
    send()
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'education-preview-ready') send()
      if (event.data?.type === 'education-edit-select') onSelect?.({ id: event.data.id, program: event.data.program })
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [open, send, page, onSelect])
  return <section className={`page-preview ${embedded ? 'embedded' : ''}`}>
    {!embedded && <button type="button" onClick={() => setOpen(value => !value)}>{open ? 'Скрыть предпросмотр' : 'Предпросмотр всей страницы'}</button>}
    {open && <>
      <div className="controls">
        {!embedded && <label>Страница<select aria-label="Страница предпросмотра" value={page} onChange={event => setPage(event.target.value)}><option value="/glavnaya">Учебный центр</option><option value="/glavnaya/svedeniya-ob-obrazovatelnoj-organizacii">Сведения об образовательной организации</option></select></label>}
        {embedded && <span>Готовый вид страницы · нажмите на блок для редактирования</span>}
        <button type="button" onClick={() => setMobile(value => !value)}>{mobile ? 'Версия для компьютера' : 'Мобильная версия'}</button>
      </div>
      {!embedded && <p>Правки отображаются до сохранения. Чтобы опубликовать их, нажмите «Сохранить всё». Разделы страницы можно раскрывать прямо в предпросмотре.</p>}
      <div className="frame-wrap"><iframe key={page} ref={frame} onLoad={send} src={`${page}?adminPreview=1${embedded ? '&designPreview=1' : ''}`} title="Предпросмотр страницы учебного центра" style={{ width: mobile ? 390 : '100%' }} /></div>
    </>}
    <style jsx>{`.page-preview{margin:20px 0;padding:18px;background:white;border:1px solid #d8dee8;border-radius:12px;color:#172033}.embedded{margin:0;padding:0;border:0;border-radius:0;min-width:0}.embedded .controls{margin:0;padding:12px;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0}.embedded .controls span{font-size:11px;color:#526173}.embedded .frame-wrap{border:0;border-radius:0}button{padding:10px 15px;border:1px solid #146fa8;border-radius:8px;color:#146fa8;background:white;cursor:pointer;font-weight:700}.controls{display:flex;align-items:end;gap:14px;flex-wrap:wrap;margin-top:15px}label{font-size:13px}select{display:block;margin-top:5px;padding:9px;border:1px solid #d8dee8;border-radius:8px;max-width:100%;background:white;color:#172033}p{font-size:13px;color:#526173;line-height:1.5}.frame-wrap{overflow:auto;background:#eef1f5;border:1px solid #d8dee8;border-radius:10px}iframe{display:block;height:780px;max-width:100%;margin:auto;border:0;background:white}`}</style>
  </section>
}
