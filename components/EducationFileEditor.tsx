'use client'
import { educationPriceBorderColor, isEducationPriceUrl } from '@/lib/education-prices'
type Item = { id: string; [key: string]: any }
export default function EducationFileEditor({ item, busy, onChange, onUpload, onRemove, priceCard = false }: { item: Item; busy: boolean; onChange: (field: string, value: string) => void; onUpload: (file: File) => void; onRemove?: () => void; priceCard?: boolean }) {
  const canOpen = priceCard ? isEducationPriceUrl(item.url) : typeof item.url === 'string' && /^(https?:\/\/|\/(?!\/))/.test(item.url)
  const changePriceUrl = (value: string) => {
    onChange('url', value.trim())
    onChange('fileName', '')
  }
  return <div className="file-card">
    <label>{priceCard ? 'Название программы' : 'Название файла'}<input disabled={priceCard && busy} value={item.title || ''} onChange={event => onChange('title', event.target.value)} /></label>
    {priceCard && <>
      <label>Стоимость<input disabled={busy} value={item.price || ''} placeholder="Например, 25 000 ₽" onChange={event => onChange('price', event.target.value)} /></label>
      <label>Цвет обводки<input type="color" className="price-border-color" disabled={busy} value={educationPriceBorderColor(item.color)} onChange={event => onChange('color', event.target.value)} /></label>
    </>}
    {priceCard ? <label>Ссылка на файл<input disabled={busy} value={item.url || ''} placeholder="Загрузите файл или вставьте ссылку" onChange={event => changePriceUrl(event.target.value)} /></label> : <details><summary>Изменить ссылку вручную</summary><label>Ссылка на файл<input value={item.url || ''} onChange={event => onChange('url', event.target.value)} /></label></details>}
    <div className="file-actions"><label className={`upload ${busy ? 'disabled' : ''}`}><span>{item.url ? 'Заменить файл' : 'Загрузить файл'}</span><input type="file" aria-label="Загрузить или заменить файл" disabled={busy} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif" onChange={event => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = '' }} /></label>{canOpen && <a draggable={false} href={item.url} target="_blank" rel="noopener noreferrer">Открыть ↗</a>}</div>
    {item.fileName && <small>{item.fileName}</small>}
    {onRemove && <button className="remove" type="button" disabled={busy} onClick={onRemove}>{priceCard ? 'Удалить карточку' : 'Удалить файл'}</button>}
    <style jsx>{`input.price-border-color[type=color]{width:5rem;height:2.5rem;padding:4px;cursor:pointer}`}</style>
    <style jsx>{`.file-card{padding:13px;margin:12px 0;border:1px solid #dbe3ec;border-radius:10px;background:white;color:#172033}label{display:block;font-size:12px;font-weight:600;margin-bottom:12px}input:not([type=file]){display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px 10px;margin-top:6px;border:1px solid #cbd5e1;border-radius:7px;font:inherit;font-weight:400;background:white;color:#172033}details{font-size:11px;color:#526173;margin:8px 0 12px}summary{cursor:pointer}details label{margin-top:10px}.file-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.upload{position:relative;overflow:hidden;margin:0;padding:8px 11px;border:1px solid #c6dce9;border-radius:7px;color:#146fa8;background:#f2f8fc;cursor:pointer}.upload:focus-within{outline:2px solid #146fa8;outline-offset:2px}.upload input{position:absolute;opacity:0;width:100%;height:100%;inset:0;cursor:pointer}.disabled{opacity:.5;cursor:default}a{font-size:12px;font-weight:600;color:#146fa8}small{display:block;margin-top:10px;overflow-wrap:anywhere;color:#526173;font-size:11px}.remove{margin-top:12px;padding:6px 9px;border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:6px;font-size:11px;cursor:pointer}`}</style>
  </div>
}
