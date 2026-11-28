'use client'
import Link from 'next/link'
export type AdminSidebarUser = { name: string; role: 'admin' | 'editor'; permissions: string[] }
const sections = [
  { id:'education',title:'Учебный центр',hint:'Названия учебных материалов и файлы' },
  { id:'documents',title:'Лицензии и политики',hint:'Лицензии, сертификаты, удостоверения и политики' },
  { id:'specialists',title:'Специалисты',hint:'Карточки сотрудников' },
  { id:'animals',title:'Лабораторные животные',hint:'Виды животных, описание и фотографии' },
  { id:'about',title:'О нас',hint:'События, тексты и фотографии животных' },
  { id:'news',title:'Новости',hint:'Отдельный редактор новостей' },
  { id:'publications',title:'Публикации',hint:'Библиография по страницам и импорт из Word' },
  { id:'users',title:'Пользователи',hint:'Учётные записи и права',admin:true },
  { id:'backups',title:'Резервные копии',hint:'Создание и восстановление',admin:true },
  { id:'audit',title:'Журнал действий',hint:'История изменений и входов',admin:true },
]
export function adminSectionHref(id: string) {
  return ['news','backups','audit','publications'].includes(id) ? `/admin/${id}` : id==='education' ? '/admin' : `/admin?section=${id}`
}
export default function AdminSidebar({ user, active, onSelect, onLogout }: { user: AdminSidebarUser; active: string; onSelect?: (id: string) => void; onLogout?: () => void }) {
  const logout = async () => { if(onLogout){onLogout();return} await fetch('/api/auth',{method:'DELETE'}); window.location.assign('/admin') }
  return <aside className="admin-sidebar" aria-label="Панель управления">
    <h2>Админ-панель</h2><div className="who">{user.name}<small>{user.role==='admin'?'Главный администратор':'Редактор'}</small></div>
    <nav aria-label="Разделы админки">{sections.filter(section=>user.role==='admin'||(!section.admin&&user.permissions.includes(section.id))).map(section=><Link key={section.id} href={adminSectionHref(section.id)} aria-current={active===section.id?'page':undefined} className={active===section.id?'active':''} onClick={event=>{if(onSelect){event.preventDefault();onSelect(section.id)}}}>{section.title}<small>{section.hint}</small></Link>)}</nav>
    <button type="button" onClick={()=>void logout()}>Выйти</button>
    <style jsx>{`.admin-sidebar{box-sizing:border-box;background:#172033;color:white;padding:24px;display:flex;flex-direction:column;gap:8px;align-self:stretch;min-width:0;font-family:Arial}.admin-sidebar h2{margin:0 0 12px;font-size:16px;font-weight:700}.who{padding:12px;background:#ffffff12;border-radius:10px;margin-bottom:12px;font-size:16px}.who small,.admin-sidebar nav :global(small){display:block;opacity:.65;margin-top:4px;font-size:12px;line-height:1.45}.admin-sidebar nav{display:flex;flex-direction:column;gap:8px}.admin-sidebar nav :global(a),button{display:block;background:transparent;color:white;border:0;text-align:left;padding:12px;border-radius:9px;cursor:pointer;font:inherit;font-size:16px;text-decoration:none;line-height:1.5}.admin-sidebar nav :global(a.active),.admin-sidebar nav :global(a:hover),button:hover{background:#ffffff18}.admin-sidebar nav :global(a:focus-visible),button:focus-visible{outline:2px solid #fdba74;outline-offset:2px}`}</style>
  </aside>
}
