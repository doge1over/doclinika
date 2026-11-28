'use client'
import { useEffect, useState, type ReactNode } from 'react'
import AdminSidebar, { type AdminSidebarUser } from './AdminSidebar'
export default function AdminSectionLayout({ active, children, wide = false }: { active: 'backups' | 'audit' | 'publications'; children: ReactNode; wide?: boolean }) {
  const [user,setUser]=useState<AdminSidebarUser|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{let mounted=true;fetch('/api/auth',{cache:'no-store'}).then(async response=>{
    if(response.status===401){window.location.replace('/admin');return}
    const data=await response.json();if(!response.ok||!data.user)throw new Error(data.error||'Не удалось проверить вход')
    if(mounted)setUser(data.user)
  }).catch(error=>{if(mounted)setError(error.message)});return()=>{mounted=false}},[])
  return <div className="shared-admin-shell">
    {user?<AdminSidebar user={user} active={active}/>:<aside className="loading-sidebar">Админ-панель</aside>}
    <main className={`shared-admin-main ${wide?'wide':''}`}>{error?<p role="alert">{error}</p>:!user?<p>Загрузка панели…</p>:user.role!=='admin'&&!(active==='publications'&&user.permissions.includes('publications'))?<p role="alert">Раздел доступен только администратору.</p>:children}</main>
    <style jsx>{`.shared-admin-shell{min-height:100vh;display:grid;grid-template-columns:290px minmax(0,1fr);background:#f5f7fa;color:#172033;font-family:Arial}.shared-admin-main{box-sizing:border-box;padding:34px;width:100%;max-width:1200px;min-width:0}.shared-admin-main.wide{max-width:1500px}.loading-sidebar{background:#172033;color:white;padding:24px}p[role=alert]{padding:16px;border:1px solid #fecaca;border-radius:9px;background:#fef2f2;color:#b91c1c}@media(max-width:800px){.shared-admin-shell{display:block}.shared-admin-main{padding:18px}}`}</style>
  </div>
}
