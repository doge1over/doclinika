'use client'
export default function AdminContentFilter({ query, group, options, count, total, onQuery, onGroup, onReset }: { query: string; group: string; options: { value: string; label: string }[]; count: number; total: number; onQuery: (value: string) => void; onGroup: (value: string) => void; onReset: () => void }) {
  return <div className="filters">
    <label className="search">Поиск по названию<input type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder="Название, имя или должность…" /></label>
    <label>Раздел<select aria-label="Фильтр по разделу" value={group} onChange={event => onGroup(event.target.value)}><option value="">Все разделы</option>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    <span aria-live="polite">Показано {count} из {total}</span>
    {(query || group) && <button type="button" onClick={onReset}>Сбросить фильтры</button>}
    <style jsx>{`.filters{display:flex;align-items:end;gap:16px;flex-wrap:wrap;margin:22px 0;padding:18px;border:1px solid #dde5ee;border-radius:12px;background:white;color:#172033}label{display:block;font-size:12px;font-weight:600;min-width:210px}.search{flex:1;min-width:240px}input,select{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:11px 12px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:14px;background:white;color:#172033}input:focus,select:focus{outline:2px solid #146fa8;outline-offset:1px}span{font-size:12px;color:#526173;padding-bottom:12px;white-space:nowrap}button{padding:11px 13px;border:1px solid #cbd5e1;border-radius:8px;color:#146fa8;background:white;cursor:pointer;font-weight:600}@media(max-width:650px){label,.search{width:100%;min-width:0}span{padding-bottom:0}}`}</style>
  </div>
}
