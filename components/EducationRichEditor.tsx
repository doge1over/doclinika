'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { safeEducationUrl, type EducationInline, type EducationDocument } from '@/lib/education-rich-text'
import { asEducationDocument, educationDocumentText, legacyEducationNodes, type EducationRichNode } from '@/lib/education-rich-document'
import { educationNodesFromDom, educationNodesToDom } from '@/lib/education-rich-dom'
import { publicationPasteNodes } from '@/lib/publication-paste'

type Doc = EducationDocument & { title: string }
type ImageControl = (insert: (src: string, width: number | null) => void) => ReactNode
type EditorProps = {
  label: string
  value?: string
  text?: string
  documents: Doc[]
  availableFiles?: Doc[]
  inline?: boolean
  disabled: boolean
  onFiles?: (files: File[]) => Promise<Doc[]>
} & (
  | { onChange: (value: { text: string; richText: string }) => void; html?: never; imageControl?: never }
  | { html: string; onChange: (value: { text: string; html: string }) => void; imageControl?: ImageControl }
)
const hoverUnderlineClass = 'hover:underline'
const hoverUnderlineSelector = '[class~="hover:underline"]'
const paintStyleKeys = ['color', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle'] as const
type PaintStyle = { style: Partial<CSSStyleDeclaration>; hoverUnderline: boolean }

function selectedTextRanges(root: HTMLElement, range: Range) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const selected: { node: Text; start: number; end: number }[] = []
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (!range.intersectsNode(node)) continue
    const start = node === range.startContainer ? range.startOffset : 0
    const end = node === range.endContainer ? range.endOffset : node.length
    if (start < end) selected.push({ node, start, end })
  }
  return selected
}

function hoverUnderlinesInRange(root: HTMLElement, range: Range) {
  if (range.collapsed) {
    const node = range.startContainer
    const element = (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>(hoverUnderlineSelector)
    return element && root.contains(element) ? [element] : []
  }
  return Array.from(root.querySelectorAll<HTMLElement>(hoverUnderlineSelector)).filter(element => range.intersectsNode(element))
}

export default function EducationRichEditor(props: EditorProps) {
  const { label, value, text = '', documents, availableFiles, disabled, onFiles, inline = false, html, imageControl } = props
  const linkedDocuments = availableFiles ?? documents
  const root = useRef<HTMLDivElement>(null)
  const savedRange = useRef<Range | null>(null)
  const renderedValue = useRef<string | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [filePickerOpen, setFilePickerOpen] = useState(false)
  const [selectedFileId, setSelectedFileId] = useState('')
  const [hasSelection, setHasSelection] = useState(false)
  const [hasHoverUnderline, setHasHoverUnderline] = useState(false)
  const [paintStyle, setPaintStyle] = useState<PaintStyle | null>(null)
  const [url, setUrl] = useState('')
  const [linkText, setLinkText] = useState('')
  const [selectionTools, setSelectionTools] = useState<{left:number;top:number}|null>(null)
  const [error, setError] = useState('')
  const [boldActive, setBoldActive] = useState(false)
  const [italicActive, setItalicActive] = useState(false)
  const [underlineActive, setUnderlineActive] = useState(false)
  useEffect(()=>{
    const hide=()=>setSelectionTools(null)
    const changed=()=>{const selection=window.getSelection();if(!selection||selection.isCollapsed||!root.current?.contains(selection.anchorNode))hide()}
    document.addEventListener('selectionchange',changed)
    window.addEventListener('scroll',hide,true)
    window.addEventListener('resize',hide)
    return()=>{document.removeEventListener('selectionchange',changed);window.removeEventListener('scroll',hide,true);window.removeEventListener('resize',hide)}
  },[])
  useEffect(() => {
    const element = root.current
    if (!element) return
    const signature = html ?? value ?? text
    if (renderedValue.current === signature) {
      element.querySelectorAll<HTMLAnchorElement>('a[data-document-id]').forEach(link => {
        const doc = linkedDocuments.find(item => item.id === link.dataset.documentId)
        if (safeEducationUrl(doc?.url)) link.href = doc.url
        else link.removeAttribute('href')
        if(link.dataset.followTitle==='true' && doc?.title && link.textContent===link.dataset.renderedTitle){
          const title=doc.title!==link.dataset.originalDocumentTitle?doc.title:link.dataset.originalLinkText||doc.title
          if(link.textContent!==title)link.textContent=title
          link.dataset.renderedTitle=title
        }
      })
      return
    }
    const nodes = html === undefined
      ? asEducationDocument(value,text).nodes
      : educationNodesFromDom(new DOMParser().parseFromString(html,'text/html').body,true)
    element.replaceChildren(educationNodesToDom(nodes,linkedDocuments))
    renderedValue.current = signature
    savedRange.current = null
  }, [value, text, html, linkedDocuments])
  const remember = () => {
    const selection = window.getSelection()
    if (selection?.rangeCount && root.current?.contains(selection.anchorNode) && root.current.contains(selection.focusNode)) {
      savedRange.current = selection.getRangeAt(0).cloneRange()
      setHasSelection(!selection.isCollapsed)
      setHasHoverUnderline(!!availableFiles && hoverUnderlinesInRange(root.current, savedRange.current).length > 0)
      if(inline&&!selection.isCollapsed&&selection.toString().trim()){
        const rect=selection.getRangeAt(0).getBoundingClientRect()
        setSelectionTools({left:Math.max(8,Math.min(rect.left,window.innerWidth-175)),top:Math.max(8,rect.top-42)})
      }else setSelectionTools(null)
      setBoldActive(document.queryCommandState('bold'))
      setItalicActive(document.queryCommandState('italic'))
      setUnderlineActive(document.queryCommandState('underline'))
    }
  }
  const publish = (uploaded: Doc[] = []) => {
    if (!root.current) return
    const nodes = educationNodesFromDom(root.current,html !== undefined)
    const files = [...linkedDocuments,...uploaded]
    const text = educationDocumentText(nodes,files)
    if (props.html !== undefined) {
      const output = document.createElement('div')
      output.append(educationNodesToDom(nodes,files))
      const walker = document.createTreeWalker(output, NodeFilter.SHOW_TEXT)
      const multiline: Text[] = []
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        if (node.data.includes('\n')) multiline.push(node)
      }
      for (const node of multiline) {
        const lines = node.data.split('\n')
        const fragment = document.createDocumentFragment()
        lines.forEach((line, index) => {
          if (index) fragment.append(document.createElement('br'))
          fragment.append(line)
        })
        node.replaceWith(fragment)
      }
      renderedValue.current = output.innerHTML
      props.onChange({ text, html: output.innerHTML })
    } else {
      const richText = JSON.stringify({version:2,nodes})
      renderedValue.current = richText
      props.onChange({ text, richText })
    }
    remember()
  }
  const toggleBold = () => {
    applyFormat('bold')
  }
  const applyFormat = (command: string, value?: string) => {
    const element = root.current
    if (!element || disabled) return
    element.focus()
    if (savedRange.current && element.contains(savedRange.current.commonAncestorContainer)) {
      const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(savedRange.current)
    }
    if(command==='fontPixels'){
      document.execCommand('fontSize',false,'7')
      element.querySelectorAll<HTMLElement>('font[size="7"]').forEach(font=>{font.removeAttribute('size');font.style.fontSize=`${value}px`})
    } else document.execCommand(command, false, value)
    publish()
  }
  const insertNodes = (nodes: EducationRichNode[], uploaded: Doc[] = []) => {
    const element = root.current
    if (!element) return
    element.focus()
    let range = savedRange.current
    if (!range || !element.contains(range.commonAncestorContainer)) { range = document.createRange(); range.selectNodeContents(element); range.collapse(false) }
    range.deleteContents()
    const fragment = educationNodesToDom(nodes,[...linkedDocuments,...uploaded])
    const last = fragment.lastChild
    range.insertNode(fragment)
    if (last) range.setStartAfter(last)
    range.collapse(true)
    window.getSelection()?.removeAllRanges(); window.getSelection()?.addRange(range)
    savedRange.current = range.cloneRange()
    publish(uploaded)
  }
  const insert = (parts: EducationInline[]) => insertNodes(legacyEducationNodes(parts))
  const openLink = () => {
    remember()
    setLinkText(savedRange.current?.toString() || '')
    const node=savedRange.current?.startContainer
    const anchor=(node instanceof Element?node:node?.parentElement)?.closest('a')
    setUrl(anchor?.getAttribute('href')||'')
    setLinkOpen(true)
    setSelectionTools(null)
  }
  const applyLink = () => {
    const href=url.trim()
    if(disabled||!safeEducationUrl(href))return
    if(savedRange.current&&!savedRange.current.collapsed&&linkText===savedRange.current.toString())applyFormat('createLink',href)
    else insert([{text:linkText||href,url:href}])
    setLinkOpen(false);setUrl('');setLinkText('')
    setSelectionTools(null)
  }
  const insertDocument = (doc: Doc) => {
    const selected = savedRange.current?.toString()
    insert([{ text: selected || doc.title || 'Документ', url: doc.url, documentId: doc.id }])
  }
  const styleSelection = (prepareSpan: (span: HTMLSpanElement) => void, skip: (node: Text) => boolean = () => false) => {
    const element = root.current
    const range = savedRange.current
    if (!element || !range || range.collapsed || !element.contains(range.commonAncestorContainer)) return

    const selected = selectedTextRanges(element, range).filter(({ node }) => !skip(node))
    if (!selected.length) return

    const spans = selected.map(({ node, start, end }) => {
      if (end < node.length) node.splitText(end)
      const text = start ? node.splitText(start) : node
      const span = document.createElement('span')
      prepareSpan(span)
      text.replaceWith(span)
      span.append(text)
      return span
    })
    element.focus()
    const selection = window.getSelection()
    selection?.setBaseAndExtent(spans[0], 0, spans[spans.length - 1], 1)
    publish()
  }
  const underlineOnHover = () => styleSelection(
    span => { span.className = hoverUnderlineClass },
    node => !!node.parentElement?.closest(hoverUnderlineSelector),
  )
  const removeHoverUnderline = () => {
    const element = root.current
    const range = savedRange.current
    if (!element || !range || !element.contains(range.commonAncestorContainer)) return

    const collapsed = range.collapsed
    const changes = hoverUnderlinesInRange(element, range).map(span => {
      const middle = document.createRange()
      middle.selectNodeContents(span)
      if (!collapsed && span.contains(range.startContainer)) middle.setStart(range.startContainer, range.startOffset)
      if (!collapsed && span.contains(range.endContainer)) middle.setEnd(range.endContainer, range.endOffset)
      if (middle.collapsed) return null

      const before = middle.cloneRange()
      before.selectNodeContents(span)
      before.setEnd(middle.startContainer, middle.startOffset)
      const after = middle.cloneRange()
      after.selectNodeContents(span)
      after.setStart(middle.endContainer, middle.endOffset)
      const parts = [before, middle, after].map(part => {
        const copy = span.cloneNode(false) as HTMLElement
        if (!part.collapsed) copy.append(part.cloneContents())
        return copy
      })
      const plain = parts[1]
      plain.classList.remove(hoverUnderlineClass)
      if (!plain.className) plain.removeAttribute('class')
      const content = plain.hasAttributes() ? [plain] : Array.from(plain.childNodes)
      return { span, before: parts[0], content, after: parts[2] }
    })

    const edited: Node[] = []
    for (const change of changes) {
      if (!change) continue
      const { span, before, content, after } = change
      span.replaceWith(
        ...(before.textContent || before.querySelector('br') ? [before] : []),
        ...content,
        ...(after.textContent || after.querySelector('br') ? [after] : []),
      )
      edited.push(...content)
    }
    if (!edited.length) return
    element.focus()
    const nextRange = document.createRange()
    nextRange.setStartBefore(edited[0])
    nextRange.setEndAfter(edited[edited.length - 1])
    if (collapsed) nextRange.collapse(false)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(nextRange)
    publish()
  }
  const copyOrApplyStyle = () => {
    const element = root.current
    const range = savedRange.current
    if (!element || !range || !element.contains(range.commonAncestorContainer)) return

    if (paintStyle) {
      if (range.collapsed) return
      removeHoverUnderline()
      applyFormat('removeFormat')
      styleSelection(span => {
        Object.assign(span.style, paintStyle.style)
        if (paintStyle.hoverUnderline) span.classList.add(hoverUnderlineClass)
      })
      setPaintStyle(null)
      return
    }

    const start = range.collapsed ? range.startContainer : selectedTextRanges(element, range)[0]?.node
    const source = start instanceof Element ? start : start?.parentElement
    if (!source || !element.contains(source)) return
    const computed = getComputedStyle(source)
    const style: Partial<CSSStyleDeclaration> = {}
    for (const key of paintStyleKeys) style[key] = computed[key]
    const decoration = new Set<string>()
    for (let ancestor: Element | null = source; ancestor && ancestor !== element; ancestor = ancestor.parentElement) {
      const line = getComputedStyle(ancestor).textDecorationLine
      for (const name of ['underline', 'line-through', 'overline']) {
        if (line.split(' ').includes(name) && !(name === 'underline' && ancestor.matches(hoverUnderlineSelector))) decoration.add(name)
      }
    }
    if (decoration.size) style.textDecoration = [...decoration].join(' ')
    setPaintStyle({ style, hoverUnderline: !!source.closest(hoverUnderlineSelector) })
    setSelectionTools(null)
  }
  const sectionFiles = documents.filter(file => safeEducationUrl(file.url))
  const selectedFile = sectionFiles.find(file => file.id === selectedFileId)
  const insertFiles = async (files: File[]) => {
    setError('')
    const selectedText = savedRange.current && !savedRange.current.collapsed ? savedRange.current.toString() : ''
    try {
      if (!onFiles) return
      const docs = await onFiles(files)
      const links = docs.flatMap((doc, index) => {
        const text = index === 0 && selectedText ? selectedText : doc.title
        return [...(index ? [{ text: '\n' }] : []), { text, url: doc.url, documentId: doc.id }]
      })
      insertNodes(legacyEducationNodes(links),docs)
    } catch (error) { setError(error instanceof Error ? error.message : 'Не удалось загрузить файл') }
  }
  return <div className={`rich-editor ${inline ? 'is-inline' : 'is-section'}`}>
    {selectionTools&&!linkOpen&&!disabled&&<button type="button" style={{position:'fixed',left:selectionTools.left,top:selectionTools.top,zIndex:1000,boxShadow:'0 3px 15px #0003',background:'#146fa8',color:'white'}} onMouseDown={event=>event.preventDefault()} onClick={openLink}>Привязать ссылку</button>}
    <div className="label">{label}</div>
    <div className="toolbar"><button type="button" aria-label="Жирный" title="Ctrl+B" aria-pressed={boldActive} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={toggleBold}><strong>Ж</strong></button><button type="button" aria-label="Курсив" title="Ctrl+I" aria-pressed={italicActive} disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('italic')}><em>К</em></button>
<button type="button" aria-label="Подчёркнутый" title="Ctrl+U" aria-pressed={underlineActive} disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('underline')}><u>Ч</u></button>
<button type="button" aria-label="Зачёркнутый" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('strikeThrough')}><s>А</s></button>
{!inline && <select aria-label="Формат абзаца" disabled={disabled} defaultValue="p" onChange={event=>applyFormat('formatBlock',event.target.value)}><option value="p">Обычный текст</option><option value="h2">Заголовок 2</option><option value="h3">Заголовок 3</option><option value="h4">Заголовок 4</option></select>}
<select aria-label="Размер текста" disabled={disabled} defaultValue="16" onChange={event=>applyFormat('fontPixels',event.target.value)}>{[12,14,16,18,20,24,28,32].map(size=><option key={size} value={size}>{size} px</option>)}</select>
<label className="color-picker" title="Цвет текста">Цвет<input aria-label="Цвет текста" type="color" defaultValue="#374151" disabled={disabled} onChange={event=>applyFormat('foreColor',event.target.value)}/></label>
{!inline && <><button type="button" aria-label="Маркированный список" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('insertUnorderedList')}>• Список</button><button type="button" aria-label="Нумерованный список" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('insertOrderedList')}>1. Список</button><button type="button" aria-label="По левому краю" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('justifyLeft')}>⇤</button><button type="button" aria-label="По центру" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('justifyCenter')}>↔</button><button type="button" aria-label="По правому краю" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('justifyRight')}>⇥</button></>}
<button type="button" aria-label="Убрать ссылку" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('unlink')}>Убрать ссылку</button>
<button type="button" aria-label="Сбросить форматирование" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>applyFormat('removeFormat')}>Без оформления</button>
<button type="button" title="Назначить ссылку тексту (Ctrl+K)" disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={openLink}>Вставить ссылку</button>{onFiles&&<label className="upload">Добавить файл<input type="file" multiple disabled={disabled} aria-label="Загрузить файл и вставить в текст" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp" onChange={event => { if (event.target.files?.length) void insertFiles(Array.from(event.target.files)); event.target.value = '' }} onClick={remember} /></label>}
      {(availableFiles || sectionFiles.length > 0) && <button type="button" aria-expanded={filePickerOpen} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={() => {
        remember()
        setSelectedFileId('')
        setFilePickerOpen(open => !open)
        setSelectionTools(null)
      }}>Вставить файл</button>}
      {availableFiles && <button type="button" disabled={disabled || !hasSelection} onMouseDown={event => event.preventDefault()} onClick={underlineOnHover}>Подчеркнуть при наведении</button>}
      {availableFiles && <button type="button" disabled={disabled || !hasHoverUnderline} onMouseDown={event => event.preventDefault()} onClick={removeHoverUnderline}>Убрать подчёркивание при наведении</button>}
      {availableFiles && (
        <button type="button" title={paintStyle ? 'Выделите текст, к которому нужно применить стиль' : 'Скопировать оформление выделения или текста под курсором'} disabled={disabled || (!!paintStyle && !hasSelection)} onMouseDown={event => event.preventDefault()} onClick={copyOrApplyStyle}>
          {paintStyle ? 'Применить стиль' : 'Пипетка'}
        </button>
      )}
      {paintStyle && <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => setPaintStyle(null)}>Отменить копирование стиля</button>}
      {imageControl?.((src, width) => insertNodes([{
        type: 'element', tag: 'img', attrs: { image: { src, alt: '', width: width === null ? '100%' : `${width}px` } }, children: [],
      }]))}
    </div>
    {filePickerOpen && <div className="link-tools" style={{ flexWrap: 'wrap' }}>
      {sectionFiles.length ? <>
        <select aria-label="Загруженный файл" value={selectedFileId} disabled={disabled} onChange={event => setSelectedFileId(event.target.value)}>
          <option value="">Выберите загруженный файл</option>
          {sectionFiles.map(file => <option key={file.id} value={file.id}>{file.title}</option>)}
        </select>
        <button type="button" disabled={disabled || !selectedFile} onClick={() => {
          if (!selectedFile) return
          insertDocument(selectedFile)
          setFilePickerOpen(false)
        }}>Вставить ссылку на файл</button>
      </> : <span>В этом разделе пока нет загруженных файлов.</span>}
      <button type="button" onClick={() => setFilePickerOpen(false)}>Отмена</button>
    </div>}
    {linkOpen && <div className="link-tools" style={{flexWrap:'wrap'}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();applyLink()}if(event.key==='Escape')setLinkOpen(false)}}><input aria-label="Текст гиперссылки" value={linkText} onChange={event=>setLinkText(event.target.value)} placeholder="Текст, который станет ссылкой"/><input aria-label="Адрес гиперссылки" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://…"/><button type="button" disabled={disabled || !safeEducationUrl(url.trim())} onClick={applyLink}>Применить ссылку</button><button type="button" onClick={()=>setLinkOpen(false)}>Отмена</button></div>}
    <div ref={root} role="textbox" aria-label={label} aria-multiline="true" contentEditable={!disabled} suppressContentEditableWarning className={inline?'editable':'editable space-y-3'} onMouseUp={remember} onKeyUp={remember} onBlur={remember} onInput={() => publish()} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.code==='KeyK') { event.preventDefault(); openLink(); return } if ((event.ctrlKey || event.metaKey) && ['KeyB','KeyI','KeyU'].includes(event.code)) { event.preventDefault(); remember(); applyFormat(({KeyB:'bold',KeyI:'italic',KeyU:'underline'} as Record<string,string>)[event.code]) } }} onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault() }} onDragStart={event => { if ((event.target as Element).closest('a[data-document-id]')) event.preventDefault() }} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }} onDrop={event => {
      event.preventDefault(); if (disabled) return
      const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null; caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null }
      const position = doc.caretPositionFromPoint?.(event.clientX, event.clientY)
      const range = position ? document.createRange() : doc.caretRangeFromPoint?.(event.clientX, event.clientY)
      if (position && range) { range.setStart(position.offsetNode, position.offset); range.collapse(true) }
      if (range && root.current?.contains(range.commonAncestorContainer)) savedRange.current = range
      const text = event.dataTransfer.getData('text/plain')
      if (text) insert([{ text, ...(safeEducationUrl(text) ? { url: text } : {}) }])
    }} onPaste={event => {
      event.preventDefault(); remember()
      if (event.clipboardData.files.length) { void insertFiles(Array.from(event.clipboardData.files)); return }
      const value = event.clipboardData.getData('text/plain')
      if (inline) { insertNodes(publicationPasteNodes(value,event.clipboardData.getData('text/html'))); return }
      if (safeEducationUrl(value)) insert([{ text: savedRange.current?.toString() || value, url: value }])
      else if(event.clipboardData.getData('text/html')) { const parsed = new DOMParser().parseFromString(event.clipboardData.getData('text/html'),'text/html'); insertNodes(educationNodesFromDom(parsed.body,html !== undefined)) }
      else insert([{ text: value }])
    }} />
    {error && <p role="alert">{error}</p>}
    <style jsx>{`.is-section .editable{min-height:360px;max-height:680px}`}</style>
    <style jsx>{`.rich-editor{margin:14px 0;color:#172033}.label{font-size:12px;font-weight:600;margin-bottom:6px}.toolbar{display:flex;flex-wrap:wrap;gap:6px;padding:7px;background:#edf3f8;border:1px solid #cbd5e1;border-bottom:0;border-radius:8px 8px 0 0}button,.upload{font:inherit;font-size:11px;padding:7px 9px;background:white;color:#146fa8;border:1px solid #c6dce9;border-radius:6px;cursor:pointer}.upload{position:relative;overflow:hidden;margin:0}.upload input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.editable{min-height:150px;max-height:380px;overflow:auto;padding:12px;border:1px solid #cbd5e1;border-radius:0 0 8px 8px;background:white;font-size:16px;line-height:1.5;color:#374151;white-space:pre-wrap;overflow-wrap:anywhere;outline:none}.editable:focus{border-color:#146fa8;box-shadow:0 0 0 2px #146fa81a}.editable :global(ul){list-style-type:disc;padding-left:24px}.editable :global(ol){list-style-type:decimal;padding-left:24px}.editable :global(h2){font-size:24px;font-weight:700;margin:16px 0 10px}.editable :global(h3){font-size:20px;font-weight:700;margin:14px 0 8px}.editable :global(h4){font-size:18px;font-weight:700;margin:12px 0 8px}.toolbar select,.link-tools select{min-width:0;width:auto;max-width:100%;font-size:11px;padding:6px;border:1px solid #c6dce9;border-radius:6px;background:white;color:#172033}.color-picker{display:flex;align-items:center;gap:5px;font-size:11px;padding:4px;margin:0}.color-picker input{width:25px;height:25px;padding:0;border:0;background:none}.toolbar button[aria-pressed=true]{background:#146fa8;color:white;border-color:#146fa8}.editable :global(strong),.editable :global(b){font-weight:700}.editable :global(a:not([class])){color:#146fa8;text-decoration:underline}.editable[contenteditable=false]{opacity:.6}.link-tools{display:flex;gap:6px;background:#edf3f8;padding:8px;border:1px solid #cbd5e1}.link-tools input{min-width:0;width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:6px;background:white;color:#172033}button:disabled{opacity:.5;cursor:default}p[role=alert]{font-size:12px;color:#b91c1c}`}</style>
    <style jsx>{`.editable :global(a:not([class])){text-decoration:inherit}`}</style>
  </div>
}
