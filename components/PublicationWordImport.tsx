'use client'
import { useState } from 'react'
import { parsePublicationHtml,parsePublicationText,type ImportedPublication } from '@/lib/publication-import'
import { asEducationDocument,type EducationRichNode } from '@/lib/education-rich-document'
import EducationRichContent from './EducationRichContent'
import EducationRichEditor from './EducationRichEditor'

function withoutFormatting(item:ImportedPublication):ImportedPublication {
  const flatten=(node:EducationRichNode):EducationRichNode[]=>{
    if(node.type==='text')return [node]
    if(node.tag==='br')return [{type:'text',text:'\n'}]
    const children=node.children.flatMap(flatten)
    if(node.tag==='a'&&node.attrs?.href)return [{type:'element',tag:'a',attrs:{href:node.attrs.href},children}]
    if(/^(p|div|li|h[2-4]|blockquote|tr)$/.test(node.tag))children.push({type:'text',text:'\n'})
    return children
  }
  const nodes=asEducationDocument(item.richText,item.text).nodes.flatMap(flatten)
  return {...item,richText:JSON.stringify({version:2,nodes})}
}

export default function PublicationWordImport({pageTitle,onApply,onExport,exportDisabled}:{pageTitle:string;onApply:(items:ImportedPublication[],replace:boolean,skipDuplicates:boolean)=>void;onExport:()=>void;exportDisabled:boolean}){
  const [open,setOpen]=useState(false),[source,setSource]=useState(''),[items,setItems]=useState<ImportedPublication[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[replace,setReplace]=useState(false),[skipDuplicates,setSkipDuplicates]=useState(true),[showAll,setShowAll]=useState(false)
  const [keepFormatting,setKeepFormatting]=useState(false)
  const parse=()=>{if(items.length)return;const parsed=parsePublicationText(source);setItems(parsed);setError(parsed.length?'':'Вставьте список публикаций из Word.')}
  const fileImport=async(file:File)=>{
    setBusy(true);setError('')
    try{const form=new FormData();form.append('file',file);const response=await fetch('/api/publications/import',{method:'POST',body:form});const data=await response.json();if(!response.ok)throw new Error(data.error);setKeepFormatting(false);setItems(data.items);setSource(data.items.map((item:ImportedPublication,index:number)=>`${index+1}. ${item.text}`).join('\n\n'))}
    catch(error){setError(error instanceof Error?error.message:'Не удалось импортировать документ.')}
    finally{setBusy(false)}
  }
  const edit=(index:number,value:ImportedPublication)=>setItems(current=>current.map((item,i)=>i===index?value:item))
  return <section className="word-import">
    <div className="actions">
      <button type="button" onClick={()=>setOpen(value=>!value)}>{open?'Закрыть импорт':'Импорт из Word / вставить список'}</button>
      <button type="button" disabled={exportDisabled} onClick={onExport}>Экспорт в Word</button>
    </div>
    {open&&<div className="body">
      <h2>Импорт на страницу «{pageTitle}»</h2>
      <p>Скопируйте библиографию из Word и вставьте ниже либо выберите .docx. Ссылки сохраняются. Оформление Word можно вернуть в предпросмотре. Проверьте разбиение перед добавлением.</p>
      <label>Список из Word<textarea aria-label="Список публикаций из Word" rows={6} value={source} onChange={event=>{setSource(event.target.value);setItems([]);setKeepFormatting(false)}} onPaste={event=>{const html=event.clipboardData.getData('text/html');if(!html)return;event.preventDefault();const text=event.clipboardData.getData('text/plain');const parsed=parsePublicationHtml(new DOMParser().parseFromString(html,'text/html').body);setSource(text);setKeepFormatting(false);setItems(parsed.length?parsed:parsePublicationText(text));setError('')}} placeholder={'1. Авторы. Название публикации // Журнал. 2026.\n2. Авторы. Следующая публикация // Журнал. 2025.'}/></label>
      <div className="actions"><button type="button" disabled={busy} onClick={parse}>Разобрать список</button><label className="file">{busy?'Читаем документ…':'Выбрать Word .docx'}<input aria-label="Импортировать Word .docx" type="file" accept=".docx" disabled={busy} onChange={event=>{const file=event.target.files?.[0];if(file)void fileImport(file);event.target.value=''}}/></label></div>
      {error&&<p role="alert" className="error">{error}</p>}
      {items.length>0&&<>
        <h3>Распознано публикаций: {items.length}</h3><p>Каждая карточка ниже станет отдельной записью.</p>
        <button type="button" aria-pressed={keepFormatting} onClick={()=>setKeepFormatting(value=>!value)}>{keepFormatting?'Убрать оформление':'Вернуть оформление'}</button><p>{keepFormatting?'В черновик попадёт текст с оформлением.':'В черновик попадёт текст без оформления.'}</p><ol>{items.slice(0,showAll?items.length:8).map((item,index)=><li key={index}><div><EducationRichContent value={(keepFormatting?item:withoutFormatting(item)).richText} text={item.text} documents={[]} inline/></div>{keepFormatting&&<EducationRichEditor inline label={`Импортируемая публикация ${index+1}`} value={item.richText} text={item.text} documents={[]} disabled={busy} onChange={value=>edit(index,value)}/>}<div className="actions"><button type="button" onClick={()=>setItems(current=>current.filter((_,i)=>i!==index))}>Убрать</button></div></li>)}</ol>
        {items.length>8&&!showAll&&<button type="button" onClick={()=>setShowAll(true)}>Показать все {items.length} записей</button>}
        <label>Способ добавления<select aria-label="Способ импорта" value={replace?'replace':'append'} onChange={event=>setReplace(event.target.value==='replace')}><option value="append">Добавить к существующим публикациям</option><option value="replace">Заменить весь список выбранной страницы</option></select></label>
        <label className="check"><input type="checkbox" checked={skipDuplicates} onChange={event=>setSkipDuplicates(event.target.checked)}/>Пропускать совпадающие публикации</label>
        <button type="button" className="primary" disabled={busy||items.some(item=>!item.text.trim())} onClick={()=>{onApply(keepFormatting?items:items.map(withoutFormatting),replace,skipDuplicates)}}>{replace?'Заменить список в черновике':'Добавить публикации в черновик'}</button><p>На сайте изменения появятся после нажатия «Сохранить страницу».</p>
      </>}
    </div>}
    <style jsx>{`.word-import{margin:18px 0;color:#172033}button,.file{border:1px solid #cbd5e1;border-radius:8px;padding:10px 13px;background:white;color:#146fa8;font-size:12px;font-weight:600;cursor:pointer}button:disabled{opacity:.5;cursor:default}.primary{background:#146fa8;color:white;border-color:#146fa8}.body{margin-top:12px;padding:20px;border:1px solid #dbe3ec;border-radius:12px;background:white}h2{font-size:18px;margin:0 0 10px}h3{font-size:16px}p{font-size:12px;line-height:1.6;color:#526173}label{display:block;font-size:12px;font-weight:600;margin:14px 0 8px}textarea,select{display:block;box-sizing:border-box;width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin-top:6px;background:white;color:#172033;font:inherit;font-size:13px;line-height:1.6}.actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.file{position:relative;overflow:hidden;display:inline-block;margin:0}.file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.error{color:#b91c1c}ol{list-style:decimal;padding-left:24px}li{padding:12px 0;border-bottom:1px solid #e2e8f0}.check{display:flex;align-items:center;gap:8px;font-weight:400}`}</style>
  </section>
}
