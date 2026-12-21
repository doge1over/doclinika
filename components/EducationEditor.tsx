'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { createPortal } from 'react-dom'
import EducationPagePreview from './EducationPagePreview'
import EducationFileEditor from './EducationFileEditor'
import EducationRichEditor from './EducationRichEditor'
import { useDragAutoScroll } from '@/lib/useDragAutoScroll'
import { matchesAdminTitle } from '@/lib/admin-content-filters'
import { asEducationDocument, educationDocumentIds, withEducationAttachments } from '@/lib/education-rich-document'
import { safeEducationUrl } from '@/lib/education-rich-text'
import { educationPriceGroup, educationPriceText, isEducationPriceCard } from '@/lib/education-prices'

type Item = { id: string; [key: string]: any }
type PriceAction = { action: 'create' | 'update'; id: string; card: Item }
  | { action: 'move'; id: string; direction: 'up' | 'down' }
  | { action: 'delete'; id: string }
const validUrl = (value: unknown) => typeof value === 'string' && /^(https?:\/\/|\/(?!\/))/.test(value)

function educationItemId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export default function EducationEditor({ items, setItems }: { items: Item[]; setItems: Dispatch<SetStateAction<Item[]>> }) {
  const [tab, setTab] = useState<'organization' | 'center' | 'prices'>('organization')
  const [editing, setEditing] = useState<string | null>(null)
  const [priceDraft, setPriceDraft] = useState<Item | null>(null)
  const [pendingPriceDelete, setPendingPriceDelete] = useState<string | null>(null)
  const [program, setProgram] = useState('intro')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [titleQuery, setTitleQuery] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const priceForm = useRef<HTMLElement>(null)
  const priceDraftId = priceDraft?.id
  useEffect(() => {
    if (tab === 'prices' && priceDraftId && !previewOpen) priceForm.current?.querySelector('input')?.focus()
  }, [tab, priceDraftId, previewOpen])
  const availableFiles = useMemo(() => items.filter(item => item._group !== educationPriceGroup && safeEducationUrl(item.url)).map(item => ({
    id: item.id,
    title: String(item.title || 'Документ'),
    url: item.url as string,
  })), [items])
  useEffect(() => {
    if (!previewOpen) return

    const pageStyle = document.documentElement.style
    const previousOverflow = pageStyle.overflow
    pageStyle.overflow = 'hidden'

    return () => {
      pageStyle.overflow = previousOverflow
    }
  }, [previewOpen])
  const editPanel = useDragAutoScroll()
  const blocks = items.filter(item => item._group === 'education-section')
  const priceCards = items.filter(item => item._group === educationPriceGroup)
  const isNewPrice = !!priceDraft && !priceCards.some(item => item.id === priceDraft.id)
  const previewItems = !priceDraft ? items : isNewPrice ? [...items, priceDraft] : items.map(item => item.id === priceDraft.id ? priceDraft : item)
  const sectionDocuments = (id: string) => items.filter(item => item.parentId === id || (Array.isArray(item.sectionIds) && item.sectionIds.includes(id)))
  const matchingBlocks = blocks.filter(block => matchesAdminTitle(block, titleQuery) || sectionDocuments(block.id).some(doc => matchesAdminTitle(doc, titleQuery)))
  const selectedBlock = matchingBlocks.find(item => item.id === editing) || matchingBlocks[0]
  const selectedSectionFiles = selectedBlock
    ? sectionDocuments(selectedBlock.id).filter(item => item._group !== 'education-section')
    : []
  const sectionFileOrder = new Map(
    Array.from(educationDocumentIds(asEducationDocument(selectedBlock?.richText).nodes), (id, index) => [id, index]),
  )
  const orderedSectionFiles = [...selectedSectionFiles].sort((first, second) =>
    (sectionFileOrder.get(first.id) ?? sectionFileOrder.size) - (sectionFileOrder.get(second.id) ?? sectionFileOrder.size),
  )
  const programFiles = [ ['Programma_perepodgotovka', 'Dogovor-oferta-perepodgotovka'], ['Programma-Specialist', 'Dogovor-oferta-kurs'], ['Programma-Auditor'], ['Programma-ARRIVE'] ]
  const selectedTexts = items.filter(item => item._group === 'education-text' && (program === 'intro' ? ['education-greeting', 'education-introduction'].includes(item.id) : [ `education-hours-${program}`, `education-description-${program}` ].includes(item.id)))
  const selectedFiles = items.filter(item => item._group !== educationPriceGroup && item.page === 'center' && item.url && (item.programId === program || programFiles[Number(program)]?.some(key => String(item.originalUrl || item.url).includes(key))))
  const selectDesign = useCallback((selection: { id?: string; program?: string }) => {
    setTitleQuery('')
    const priceItem = items.find(item => item.id === selection.id && item._group === educationPriceGroup)
    if (priceItem) {
      setTab('prices')
      setPriceDraft(current => current || priceItem)
    } else if (selection.id) setEditing(selection.id)
    if (selection.program !== undefined) {
      setTab('center')
      setProgram(selection.program)
    }
  }, [items])
  const change = (id: string, field: string, value: unknown) => setItems(current => current.map(item => item.id === id ? { ...item, [field]: value } : item))
  const richEditor = (item: Item, documents: Item[]) => <EducationRichEditor key={item.id} inline={item._group==='education-text'} label={item._group === 'education-section' ? 'Текст раздела' : item.title} value={item._group==='education-section'?JSON.stringify(withEducationAttachments(item.richText,item.text || '',documents.filter(doc=>!doc.originalUrl))):item.richText} text={item.text || ''} documents={documents.map(doc => ({ id: doc.id, title: String(doc.title || 'Документ'), url: doc.url }))} availableFiles={availableFiles} disabled={busy} onChange={value => setItems(current => current.map(record => record.id === item.id ? { ...record, ...value } : record))} onFiles={files => uploadInline(files, item)} />
  const uploadInline = async (files: File[], owner: Item) => {
    setBusy(true)
    const uploaded: { id: string; title: string; url: string }[] = []
    try {
      for (const file of files) {
        setMessage(`Загрузка «${file.name}»…`)
        const form = new FormData(); form.append('file', file); form.append('permission', 'education')
        const response = await fetch('/api/upload', { method: 'POST', body: form })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Ошибка загрузки')
        const doc = { id: educationItemId(), title: file.name.replace(/\.[^.]+$/, ''), url: String(data.url) }
        uploaded.push(doc)
        setItems(current => [...current, { ...doc, fileName: file.name, inlineOnly:true, _group: 'education-document', page: owner.page, ...(owner._group === 'education-section' ? { parentId: owner.id } : { programId: program }) }])
      }
      setMessage('Документы вставлены в текст. Нажмите «Сохранить всё» для публикации.')
      return uploaded
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Ошибка загрузки')
      if (uploaded.length) return uploaded
      throw error
    } finally { setBusy(false) }
  }
  const addSection = () => {
    setTitleQuery('')
    const id = educationItemId()
    setItems(current => [...current, { id, _group: 'education-section', page: 'organization', title: 'Новый раздел', text: '' }])
    setEditing(id)
  }
  const addPrice = () => {
    setMessage('')
    setPendingPriceDelete(null)
    setPriceDraft({ id: educationItemId(), _group: educationPriceGroup, page: 'center', title: '', price: '', url: '' })
  }
  const remove = (item: Item) => {
    if (!confirm(`Удалить «${item.title || 'Новый файл'}»? Изменение будет опубликовано после сохранения.`)) return
    setItems(current => current.flatMap(value => {
      if (value.id === item.id) return []
      if (item._group !== 'education-section' || (value.parentId !== item.id && !value.sectionIds?.includes(item.id))) return [value]
      const remaining = (Array.isArray(value.sectionIds) ? value.sectionIds : []).filter((id: string) => id !== item.id)
      return remaining.length ? [{ ...value, parentId: remaining[0], sectionIds: remaining }] : []
    }))
  }
  const upload = async (id: string, file: File, priceCard = false) => {
    setBusy(true); setMessage(`Загрузка «${file.name}»…`)
    try {
      const form = new FormData(); form.append('file', file); form.append('permission', 'education')
      const response = await fetch('/api/upload', { method: 'POST', body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Ошибка загрузки')
      const attach = (item: Item) => ({ ...item, url: data.url, fileName: file.name, title: String(item.title || '').trim() || file.name.replace(/\.[^.]+$/, '') })
      if (priceCard) setPriceDraft(current => current?.id === id ? attach(current) : current)
      else setItems(current => current.map(item => item.id === id ? attach(item) : item))
      setMessage(priceCard ? 'Файл прикреплён. Нажмите «Сохранить карточку».' : 'Файл загружен. Нажмите «Сохранить всё», чтобы опубликовать изменения.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Ошибка загрузки') }
    finally { setBusy(false) }
  }
  const publishPrice = async (operation: PriceAction, success: string) => {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/content/education', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(operation) })
      const data = await response.json().catch(() => null)
      if (!response.ok || !Array.isArray(data?.items)) throw new Error(data?.error || `Не удалось сохранить карточки (${response.status}).`)
      setItems(current => [...current.filter(item => item._group !== educationPriceGroup), ...data.items])
      setMessage(success)
      return true
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось сохранить карточки.')
      return false
    } finally { setBusy(false) }
  }
  const savePrice = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!priceDraft || busy) return
    if (!isEducationPriceCard(priceDraft)) return setMessage('Укажите название, стоимость и файл или корректную ссылку.')
    if (await publishPrice({ action: isNewPrice ? 'create' : 'update', id: priceDraft.id, card: priceDraft }, 'Карточка опубликована.')) setPriceDraft(null)
  }
  const deletePrice = async (id: string) => {
    if (await publishPrice({ action: 'delete', id }, 'Карточка удалена с сайта.')) {
      setPendingPriceDelete(null)
      setPriceDraft(current => current?.id === id ? null : current)
    }
  }
  const save = async () => {
    const materials = items.filter(item => item._group !== educationPriceGroup)
    if (materials.some(item => item._group !== 'education-settings' && !String(item.title || '').trim())) return setMessage('Укажите заголовки разделов и названия файлов.')
    if (materials.some(item => !['education-settings', 'education-section', 'education-text'].includes(item._group) && !validUrl(item.url))) return setMessage('Загрузите файл или укажите корректную ссылку у каждого документа.')
    setBusy(true)
    try {
      const response = await fetch('/api/content/education', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope: 'materials', items: materials }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Ошибка сохранения')
      setItems(current => [...current.filter(item => item._group !== educationPriceGroup), ...data.items.filter((item: Item) => item._group === educationPriceGroup)])
      setMessage('Изменения сохранены и опубликованы.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Ошибка сохранения') }
    finally { setBusy(false) }
  }
  const documentEditor = (item: Item, removable: boolean) => <EducationFileEditor key={item.id} item={item} busy={busy} onChange={(field, value) => change(item.id, field, value)} onUpload={file => { void upload(item.id, file) }} onRemove={removable ? () => remove(item) : undefined} />
  const selectedPreviewId = tab === 'organization' ? selectedBlock?.id : tab === 'prices'
    ? (priceDraft && isEducationPriceCard(priceDraft) ? priceDraft : priceCards.find(isEducationPriceCard))?.id
    : undefined
  return <div className="education-editor">
    <header><div><h1>Учебный центр</h1></div><div className="header-actions"><button type="button" disabled={!items.length} onClick={() => setPreviewOpen(true)}>Предпросмотр</button>{tab !== 'prices' && <button type="button" className="primary" disabled={busy || !items.length} onClick={save}>Сохранить всё</button>}</div></header>
    <nav aria-label="Разделы учебного центра"><button type="button" aria-pressed={tab === 'organization'} className={tab === 'organization' ? 'active' : ''} onClick={() => setTab('organization')}>Сведения об образовательной организации</button><button type="button" aria-pressed={tab === 'center'} className={tab === 'center' ? 'active' : ''} onClick={() => setTab('center')}>Программы обучения</button><button type="button" aria-pressed={tab === 'prices'} className={tab === 'prices' ? 'active' : ''} onClick={() => setTab('prices')}>Стоимость программ</button></nav>
    {message && <p role="status" className="message">{message}</p>}
    <section className="design-card">
      <div className="design-card-heading">
        <div><h2>{tab === 'prices' ? 'Стоимость программ' : tab === 'center' ? 'Программы обучения' : 'Сведения об образовательной организации'}</h2>{tab !== 'prices' && <p>Выберите блок в готовом дизайне или в списке. Правки видны сразу.</p>}</div>
        {tab === 'organization' && <button type="button" disabled={busy} className="primary" onClick={addSection}>+ Добавить раздел</button>}
        {tab === 'prices' && <button type="button" disabled={busy || !!priceDraft || !items.length} className="primary" onClick={addPrice}>+ Добавить карточку</button>}
      </div>
      <div className="design-workspace">
        <div ref={editPanel} className="edit-panel">
          {tab !== 'prices' && <div className="panel-label">Редактирование</div>}
          {tab === 'prices' ? <>
            {priceDraft && <section ref={priceForm} aria-label={isNewPrice ? 'Новая карточка' : 'Редактирование карточки'} className="mb-5">
              <form onSubmit={savePrice}>
                <EducationFileEditor key={priceDraft.id} item={priceDraft} priceCard busy={busy} onChange={(field, value) => setPriceDraft(current => current ? { ...current, [field]: value } : current)} onUpload={file => { void upload(priceDraft.id, file, true) }} />
                <div className="actions"><button type="submit" disabled={busy} className="primary">Сохранить карточку</button><button type="button" disabled={busy} onClick={() => setPriceDraft(null)}>Отмена</button></div>
              </form>
            </section>}
            {priceCards.length > 0 ? <ol aria-label="Порядок карточек на сайте" className="grid gap-2">
              {priceCards.map((item, index) => <li key={item.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 wrap-break-word"><strong className="block">{item.title || 'Без названия'}</strong><span className="text-sm text-slate-600">{educationPriceText(String(item.price ?? ''))}</span></div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy || index === 0} onClick={() => { void publishPrice({ action: 'move', id: item.id, direction: 'up' }, 'Порядок карточек сохранён.') }}>Вверх</button>
                    <button type="button" disabled={busy || index === priceCards.length - 1} onClick={() => { void publishPrice({ action: 'move', id: item.id, direction: 'down' }, 'Порядок карточек сохранён.') }}>Вниз</button>
                    <button type="button" disabled={busy || !!priceDraft} onClick={() => { setPendingPriceDelete(null); setMessage(''); setPriceDraft(item) }}>Редактировать</button>
                    <button type="button" disabled={busy} className="danger" onClick={() => setPendingPriceDelete(item.id)}>Удалить</button>
                  </div>
                </div>
                {pendingPriceDelete === item.id && <div className="flex flex-wrap items-center gap-2 pt-3">
                  <p>Удалить карточку с сайта?</p>
                  <button type="button" disabled={busy} className="danger" onClick={() => { void deletePrice(item.id) }}>Подтвердить удаление</button>
                  <button type="button" disabled={busy} onClick={() => setPendingPriceDelete(null)}>Отмена удаления</button>
                </div>}
              </li>)}
            </ol> : !priceDraft && <p>Добавьте карточку с названием программы, стоимостью и документом.</p>}
          </> : tab === 'center' ? <>
            <div className="program-selector" aria-label="Выбор программы">
              {['intro', '0', '1', '2', '3'].map(value => <button type="button" className={program === value ? 'active' : ''} key={value} onClick={() => setProgram(value)}>{value === 'intro' ? 'Приветствие' : `Программа ${Number(value) + 1}`}</button>)}
            </div>
            <h3>{program === 'intro' ? 'Приветствие и вводный текст' : `Программа ${Number(program) + 1}`}</h3>
            {selectedTexts.map(item => item.id.includes('hours') ? <label key={item.id}>{item.title}<textarea aria-label={item.title} rows={1} value={item.text || ''} onChange={event => change(item.id, 'text', event.target.value)} /></label> : richEditor(item, selectedFiles))}
            {selectedFiles.length > 0 && <h3>Файлы программы</h3>}
            {selectedFiles.map(item => documentEditor(item, false))}
          </> : <>
            <label>Поиск по названию<input type="search" aria-label="Поиск раздела или документа" placeholder="Раздел или название файла…" value={titleQuery} onChange={event => setTitleQuery(event.target.value)} /></label>
            <label>Раздел<select aria-label="Выбрать раздел для редактирования" value={selectedBlock?.id || ''} onChange={event => setEditing(event.target.value)}>{matchingBlocks.map(block => <option key={block.id} value={block.id}>{block.title || 'Без заголовка'}</option>)}</select></label>
            {selectedBlock ? <>
              <label>Заголовок раздела<input value={selectedBlock.title || ''} onChange={event => change(selectedBlock.id, 'title', event.target.value)} /></label>
              {richEditor(selectedBlock, selectedSectionFiles.filter(item => safeEducationUrl(item.url)))}
              <h3>Файлы раздела</h3>
              {orderedSectionFiles.map(item => documentEditor(item, true))}
              <div className="actions"><button type="button" className="danger" disabled={busy} onClick={() => remove(selectedBlock)}>Удалить раздел</button></div>
            </> : <p>{titleQuery ? 'Разделы и документы не найдены. Измените поисковый запрос.' : 'Добавьте первый раздел с заголовком и текстом.'}</p>}
          </>}
          {tab !== 'prices' && <small>Изменения публикуются кнопкой «Сохранить всё».</small>}
        </div>
      </div>
    </section>

    {previewOpen && createPortal(<div className="preview-modal" role="dialog" aria-modal="true" aria-label="Предпросмотр страниц учебного центра" onMouseDown={event => { if (event.target === event.currentTarget) setPreviewOpen(false) }}>
      <div className="preview-modal-window">
        <div className="preview-modal-heading"><div><strong>Предпросмотр страницы</strong><span>Изменения отображаются до сохранения</span></div><button type="button" aria-label="Закрыть предпросмотр" onClick={() => setPreviewOpen(false)}>Закрыть ×</button></div>
        <div className="preview-modal-body">
          <EducationPagePreview key={tab === 'organization' ? 'organization' : 'center'} items={previewItems} embedded onSelect={selectDesign} selectedId={selectedPreviewId} selectedProgram={tab === 'center' ? program : undefined} initialPage={tab === 'organization' ? '/glavnaya/svedeniya-ob-obrazovatelnoj-organizacii' : '/glavnaya'} />
        </div>
      </div>
    </div>, document.body)}

    <style jsx>{`.education-editor{color:#172033;container-type:inline-size;min-width:0}header{display:flex;justify-content:space-between;align-items:center;gap:16px}.header-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}h1{font-size:26px;margin:0}h2{font-size:21px;margin:22px 0 10px}h3{font-size:16px}p,small{color:#526173;line-height:1.5}nav,.actions{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}button{padding:10px 14px;border:1px solid #d8dee8;border-radius:8px;background:white;color:#172033;cursor:pointer;font-weight:600}button:disabled{opacity:.5;cursor:default}.primary,nav .active{background:#146fa8;color:white;border-color:#146fa8}.danger{color:#b91c1c;border-color:#fecaca;background:#fff7f7}article{margin:14px 0;border:1px solid #d8dee8;border-radius:12px;background:white;overflow:hidden}.section-title{display:flex;width:100%;justify-content:space-between;text-align:left;border:0;border-radius:0;padding:18px;background:#fff8ef;font-size:15px}.section-body{padding:20px}.document{padding:18px;margin:14px 0;border:1px solid #e0e5ec;border-radius:10px;background:white}label{display:block;font-size:13px;font-weight:600;margin-bottom:14px}input,textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border:1px solid #cbd5e1;border-radius:7px;font:inherit;background:white;color:#172033}textarea{resize:vertical;line-height:1.6}a{color:#146fa8;font-weight:600}.message{padding:14px;border-radius:8px;background:#e8f7ef}@media(max-width:650px){header{align-items:flex-start;flex-direction:column}nav{flex-direction:column}}.design-card{margin-top:20px;border:1px solid #d8dee8;border-radius:16px;background:white;overflow:hidden}.design-card-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px;border-bottom:1px solid #e2e8f0}.design-card-heading h2{margin:0;font-size:19px}.design-card-heading p{margin:5px 0 0;font-size:12px}.design-workspace{display:block}.edit-panel{padding:24px;background:#f8fafc;box-sizing:border-box;width:100%;min-width:0}.panel-label{font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:#526173;font-weight:700;margin-bottom:14px}.program-selector{display:flex;flex-wrap:wrap;gap:5px}.program-selector button{font-size:11px;padding:7px 9px}.program-selector .active{background:#146fa8;color:white;border-color:#146fa8}.edit-panel h3{margin:18px 0 12px}.edit-panel .document{padding:16px;margin:12px 0}.edit-panel input,.edit-panel textarea,.edit-panel select{font-size:14px}.edit-panel select{display:block;max-width:100%;width:100%;background:white;color:#172033;padding:10px;border:1px solid #cbd5e1;border-radius:7px;margin-top:6px}.edit-panel input[type=file]{font-size:12px;padding:8px}.edit-panel .actions{gap:8px;font-size:13px}.edit-panel .actions button{padding:9px 12px}.file-url{font-size:11px;margin-bottom:12px;color:#526173}.file-url summary{cursor:pointer;margin-bottom:8px}.edit-panel>small{display:block;font-size:11px;margin-top:18px}.design-card-heading button{flex-shrink:0}.preview-modal{position:fixed;inset:0;z-index:1000;box-sizing:border-box;height:100dvh;padding:min(24px,4dvh) 24px;background:rgba(15,23,42,.72);display:grid;grid-template-rows:minmax(0,1fr);place-items:center}.preview-modal-window{width:min(1480px,100%);height:min(940px,100%);min-height:0;overflow:hidden;background:white;border-radius:16px;box-shadow:0 28px 80px rgba(0,0,0,.35);display:flex;flex-direction:column}.preview-modal-heading{flex:none;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;border-bottom:1px solid #e2e8f0}.preview-modal-heading strong,.preview-modal-heading span{display:block}.preview-modal-heading span{font-size:12px;color:#526173;margin-top:3px}.preview-modal-heading button{flex:none}.preview-modal-body{flex:1;min-height:0;overflow:auto}@media(max-width:650px){.design-card-heading{align-items:stretch;flex-direction:column}.header-actions{width:100%}.header-actions button{flex:1}.edit-panel{padding:16px}.preview-modal{padding:0}.preview-modal-window{height:100%;border-radius:0}.preview-modal-heading{align-items:flex-start}}`}</style>
  </div>
}
