'use client';
import { useCallback, useEffect, useState } from 'react';
import EducationEditor from '@/components/EducationEditor';
import AdminSidebar, { adminSectionHref } from '@/components/AdminSidebar';
import AdminContentFilter from '@/components/AdminContentFilter';
import { adminGroupLabels, matchesAdminTitle } from '@/lib/admin-content-filters';
type Permission = 'education' | 'documents' | 'specialists' | 'animals' | 'about' | 'news' | 'publications' | 'audit' | 'backups';
type User = {
    id: string;
    username: string;
    name: string;
    role: 'admin' | 'editor';
    permissions: Permission[];
    active?: boolean;
};
type Item = {
    id: string;
    [key: string]: any;
};
const fields: Record<string, {
    key: string;
    label: string;
    type?: 'textarea' | 'file' | 'image' | 'number' | 'list';
}[]> = {
    education: [{ key: 'title', label: 'Название' }, { key: 'page', label: 'Страница размещения' }, { key: 'url', label: 'Файл или ссылка', type: 'file' }],
    documents: [{ key: '_group', label: 'Раздел' }, { key: 'title', label: 'Название документа' }, { key: 'url', label: 'Файл или ссылка', type: 'file' }],
    specialists: [{ key: '_group', label: 'Раздел (leadership, vetService, departmentHeads, supportServices)' }, { key: 'position', label: 'Должность' }, { key: 'name', label: 'ФИО' }, { key: 'img', label: 'Фотография', type: 'image' }, { key: 'education', label: 'Образование', type: 'textarea' }, { key: 'specialty', label: 'Специализация', type: 'textarea' }, { key: 'hirsch', label: 'Индекс Хирша', type: 'number' }, { key: 'elibrary', label: 'Ссылка eLibrary' }, { key: 'hirschScopus', label: 'Индекс Scopus', type: 'number' }, { key: 'hirschWos', label: 'Индекс WoS', type: 'number' }, { key: 'orcid', label: 'ORCID' }, { key: 'scopusId', label: 'Scopus ID' }],
    animals: [{ key: '_group', label: 'Тип записи' }, { key: 'name', label: 'Название' }, { key: 'areaValue', label: 'Значение' }, { key: 'areaUnit', label: 'Единица измерения' }, { key: 'latin', label: 'Латинское название' }, { key: 'breeds', label: 'Породы / линии', type: 'textarea' }, { key: 'capacity', label: 'Количество голов' }, { key: 'img', label: 'Фотография', type: 'image' }, { key: 'usage', label: 'Применение — по одному пункту в строке', type: 'list' }],
    about: [{ key: 'category', label: 'Тема события' }, { key: 'year', label: 'Год' }, { key: 'title', label: 'Название события' }, { key: 'text', label: 'Описание', type: 'textarea' }, { key: 'color', label: 'Цвет' }, { key: 'image', label: 'Фотография', type: 'image' }, { key: 'caption', label: 'Подпись к фотографии' }],
};
const sections: {
    id: Permission;
    title: string;
    hint: string;
}[] = [
    { id: 'education', title: 'Учебный центр', hint: 'Названия учебных материалов и файлы' },
    { id: 'documents', title: 'Лицензии и политики', hint: 'Лицензии, сертификаты, удостоверения и политики' },
    { id: 'specialists', title: 'Специалисты', hint: 'Карточки сотрудников' },
    { id: 'animals', title: 'Лабораторные животные', hint: 'Виды животных, описание и фотографии' },
    { id: 'about', title: 'О нас', hint: 'События, тексты и фотографии животных' },
    { id: 'publications', title: 'Публикации', hint: 'Библиография по страницам' },
    { id: 'news', title: 'Новости', hint: 'Отдельный редактор новостей' },
    { id: 'audit', title: 'Журнал действий', hint: 'История изменений и входов' },
    { id: 'backups', title: 'Резервные копии', hint: 'Создание и восстановление' },
];
export default function AdminPage() {
    const [me, setMe] = useState<User | null>(null);
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [section, setSection] = useState<Permission>('education');
    const [items, setItems] = useState<Item[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [groupFilter, setGroupFilter] = useState('');
    useEffect(() => { setSearchQuery(''); setGroupFilter(''); }, [section]);
    const itemGroup = (item: Item) => String(section === 'about' ? item.category || 'administrative' : item._group || '');
    const groupOptions = Array.from(new Set(items.map(itemGroup).filter(Boolean))).map(value => ({ value, label: section === 'about' && value === 'animals' ? 'Животные' : adminGroupLabels[value] || value }));
    const filteredItems = items.filter(item => (!groupFilter || itemGroup(item) === groupFilter) && matchesAdminTitle(item, searchQuery));
    const [editingId, setEditingId] = useState<string | null>(null);
    const [draggedItem, setDraggedItem] = useState<Item | null>(null);
    const [dropTarget, setDropTarget] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [newUser, setNewUser] = useState({ username: '', name: '', password: '', role: 'editor' as 'admin' | 'editor', permissions: [] as Permission[] });
    const headers = useCallback((json = false): Record<string, string> => json ? { 'Content-Type': 'application/json' } : {}, []);
    useEffect(() => { fetch('/api/auth').then(r => r.ok ? r.json() : Promise.reject()).then(d => setMe(d.user)).catch(() => setMe(null)); }, []);
    const login = async () => { const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }); const d = await r.json(); if (!r.ok)
        return setMessage(d.error); setMe(d.user); setPassword(''); setMessage(''); };
    useEffect(() => {
        if (!me) return;
        const requested = new URLSearchParams(window.location.search).get('section');
        if (requested && ((requested === 'users' && me.role === 'admin') || sections.some(item => item.id === requested && item.id !== 'news' && (me.role === 'admin' || me.permissions.includes(item.id))))) setSection(requested as Permission);
    }, [me]);
    const allowed = (p: Permission) => !!me && (me.role === 'admin' || me.permissions.includes(p));
    const load = useCallback(async (s: Permission, signal: AbortSignal) => {
        setEditingId(null);
        setItems([]);
        if (s === 'news') return;
        const r = await fetch(`/api/content/${s}`, { signal });
        if (!r.ok) return;
        const data: Item[] = await r.json();
        if (signal.aborted) return;
        setItems(data.map(item => {
            if (s === 'about' && !item.category) return { ...item, category: item.image ? 'animals' : item.year === '1997' ? 'publications' : item.year === '2013' ? 'quality' : 'administrative' };
            if (s !== 'animals' || item._group !== 'facilities' || item.areaValue) return item;
            const match = String(item.area || '').trim().match(/^([\d.,]+)\s*(.*)$/);
            return { ...item, areaValue: match?.[1] || '', areaUnit: match?.[2] || 'м²' };
        }));
    }, []);
    useEffect(() => {
        if (!me || !allowed(section)) return;
        const controller = new AbortController();
        load(section, controller.signal).catch(error => {
            if (!controller.signal.aborted) console.error(error);
        });
        return () => controller.abort();
    }, [me, section, load]);
    useEffect(() => { if (me?.role === 'admin')
        fetch('/api/users', { headers: headers() }).then(r => r.json()).then(setUsers); }, [me, headers]);
    const save = async () => {
        if (uploading) return setMessage('Дождитесь завершения загрузки файла.');
        if (section === 'education' && items.some(item => !String(item.title || '').trim() || !/^(https?:\/\/|\/(?!\/))/.test(String(item.url || '')))) return setMessage('Для каждого материала укажите название и загрузите файл или добавьте ссылку https://…');
        const cleanItems = items.map(item => ({ ...item, areaUnit: item._group === 'facilities' ? String(item.areaUnit || 'м²') : item.areaUnit, area: item._group === 'facilities' ? `${String(item.areaValue || '').trim()} ${String(item.areaUnit || 'м²').trim()}`.trim() : item.area, usage: Array.isArray(item.usage) ? item.usage.map((value: unknown) => String(value).trim()).filter(Boolean) : item.usage }));
        const r = await fetch(`/api/content/${section}`, { method: 'PUT', headers: headers(true), body: JSON.stringify(cleanItems) });
        const d = await r.json();
        if (r.ok) setItems(cleanItems);
        setMessage(r.ok ? 'Изменения сохранены' : d.error);
    };
    const upload = async (file: File, index: number, field: string) => {
        const id = items[index]?.id;
        if (!id || uploading) return;
        setUploading(true);
        setMessage(`Загружается файл «${file.name}»…`);
        try {
            const form = new FormData(); form.append('file', file); form.append('permission', section);
            const r = await fetch('/api/upload', { method: 'POST', headers: headers(), body: form });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error || 'Не удалось загрузить файл');
            setItems(v => v.map(item => item.id === id ? { ...item, [field]: d.url, ...(field === 'url' ? { fileName: file.name, title: String(item.title || '').trim() || file.name.replace(/\.[^.]+$/, '') } : {}) } : item));
            setMessage(`Файл «${file.name}» загружен. Нажмите «Сохранить всё», чтобы опубликовать изменения.`);
        } catch (error) { setMessage(error instanceof Error ? error.message : 'Ошибка загрузки файла'); }
        finally { setUploading(false); }
    };
    const clearDrag = () => {
        setDraggedItem(null);
        setDropTarget(null);
    };
    const moveAnimalRecord = (sourceId: string, targetId: string) => {
        setItems(current => {
            const group = current.find(item => item.id === sourceId)?._group;
            const records = current.filter(item => item._group === group);
            const from = records.findIndex(item => item.id === sourceId);
            const to = records.findIndex(item => item.id === targetId);
            if (from < 0 || to < 0 || from === to) return current;

            const [moved] = records.splice(from, 1);
            records.splice(to, 0, moved);
            let index = 0;
            return current.map(item => item._group === group ? records[index++] : item);
        });
    };
    const editField = (index: number, key: string, value: unknown) => setItems(v => v.map((x, i) => i === index ? { ...x, [key]: value } : x));
    const editorFields = (item: Item) => {
        const available = fields[section] || [];
        if (section !== 'animals') return available;
        const keys = item._group === 'facilities' ? ['_group', 'name', 'areaValue', 'areaUnit'] : ['_group', 'name', 'latin', 'breeds', 'capacity', 'img', 'usage'];
        return available.filter(field => keys.includes(field.key));
    };
    const previewTitle = (item: Item) => String(item.title || item.name || item.position || 'Без названия');
    const previewText = (item: Item) => String(item.year || item.category || item._group || item.description || item.text || 'Нажмите, чтобы открыть редактор');
    const previewImage = (item: Item) => String(item.img || item.image || '');
    const facilityArea = (item: Item) => `${String(item.areaValue || '').trim()} ${String(item.areaUnit || '').trim()}`.trim() || String(item.area || '');
    const eventCategoryLabel = (category: unknown) => ({ animals: 'Животные', administrative: 'Развитие компании', publications: 'Научные публикации', quality: 'Система качества' }[String(category)] || 'Развитие компании');
    const timelineColors = [{ value: '#F28F20', label: 'Оранжевый' }, { value: '#14B7E0', label: 'Голубой' }, { value: '#146FA8', label: 'Синий' }, { value: '#38A169', label: 'Зелёный' }];
    const previewCard = (item: Item) => {
        if (section === 'specialists')
            return <div className="public-staff">{previewImage(item) ? <img src={previewImage(item)} alt="" /> : <div className="public-photo-empty"/>}<div className="public-staff-body"><span>{String(item.position || '')}</span><h3>{String(item.name || 'Без имени')}</h3>{item.hirsch !== undefined && <small>Индекс Хирша: <b>{String(item.hirsch)}</b></small>}</div></div>;
        if (section === 'animals')
            return item._group === 'facilities' ? <div className="public-facility"><i>✓</i><span><b>{String(item.name || 'Без названия')}</b>{facilityArea(item) && <small>{facilityArea(item)}</small>}</span></div> : <div className="public-animal">{previewImage(item) ? <img src={previewImage(item)} alt="" draggable={false} /> : <div className="public-photo-empty"/>}<div><h3>{String(item.name || 'Без названия')}</h3>{item.latin && <em>{String(item.latin)}</em>}{item.capacity && <small>{String(item.capacity)}</small>}</div></div>;
        if (section === 'about')
            return <div className="public-event" style={{ borderColor: String(item.color || '#F28F20') }}>{previewImage(item) && <img src={previewImage(item)} alt="" />}<div><strong style={{ background: String(item.color || '#F28F20') }}>{String(item.year || '')}</strong><small className="event-topic">{eventCategoryLabel(item.category)}</small><h3>{String(item.title || 'Без названия')}</h3><p>{String(item.text || '')}</p></div></div>;
        if (section === 'documents')
            return <div className={`public-document public-document--${String(item._group || 'documents')}`}><i><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8"/></svg></i><span>{String(item.title || 'Без названия')}</span></div>;
        const extension = String(item.fileName || item.url || '').split(/[?#]/)[0].split('.').pop()?.toUpperCase();
        return <div className="public-education"><i>{extension && /^[A-Z0-9]{2,5}$/.test(extension) ? extension : 'ФАЙЛ'}</i><span>{String(item.title || 'Без названия')}</span><b>Открыть →</b></div>;
    };
    const expandedPreview = (item: Item) => {
        if (section === 'animals' && item._group !== 'facilities')
            return <div className="expanded-animal">{previewImage(item) ? <img src={previewImage(item)} alt="" /> : <div className="expanded-photo-empty">Нет фотографии</div>}<div className="expanded-animal-body"><h2>{String(item.name || 'Название животного')}</h2>{item.latin && <em>{String(item.latin)}</em>}<div className="expanded-facts">{item.capacity && <div><span>Количество</span><b>{String(item.capacity)}</b></div>}{item.breeds && <div><span>Породы и линии</span><b>{String(item.breeds)}</b></div>}</div>{Array.isArray(item.usage) && item.usage.some(Boolean) && <div className="expanded-usage"><h3>Применение</h3><ul>{item.usage.filter(Boolean).map((value: unknown, index: number) => <li key={index}>{String(value)}</li>)}</ul></div>}</div></div>;
        if (section === 'animals' && item._group === 'facilities')
            return <div className="expanded-facility"><div>✓</div><section><span>Объект инфраструктуры</span><h2>{String(item.name || 'Название объекта')}</h2><b>{facilityArea(item) || 'Размер не указан'}</b></section></div>;
        if (section === 'specialists')
            return <div className="expanded-specialist">{previewImage(item) && <img src={previewImage(item)} alt=""/>}<div><span>{String(item.position || '')}</span><h2>{String(item.name || 'Имя специалиста')}</h2>{item.education && <p><b>Образование:</b> {String(item.education)}</p>}{item.specialty && <p><b>Специализация:</b> {String(item.specialty)}</p>}<div className="expanded-badges">{item.hirsch !== undefined && <small>Хирш: {String(item.hirsch)}</small>}{item.orcid && <small>ORCID: {String(item.orcid)}</small>}{item.scopusId && <small>Scopus ID: {String(item.scopusId)}</small>}</div></div></div>;
        return previewCard(item);
    };
    const addItem = () => {
        const id = crypto.randomUUID();
        setItems(value => [...value, { id, title: '', ...(section === 'education' ? { page: 'center', url: '' } : {}), _group: section === 'documents' ? 'documents' : section === 'specialists' ? 'leadership' : section === 'animals' ? 'animals' : section === 'about' ? 'events' : undefined, ...(section === 'about' ? { year: String(new Date().getFullYear()), category: 'administrative', color: '#F28F20' } : {}) }]);
        setEditingId(id);
    };
    const removeItem = (index: number) => {
        const item = items[index];
        if (!confirm(`Удалить «${previewTitle(item)}»? Изменение вступит в силу после нажатия «Сохранить всё».`)) return;
        setItems(value => value.filter((_, itemIndex) => itemIndex !== index));
        setEditingId(null);
        setMessage('Запись удалена из списка. Нажмите «Сохранить всё», чтобы применить изменение.');
    };
    const fieldEditor = (item: Item, index: number, field: {
        key: string;
        label: string;
        type?: string;
    }) => {
        const raw = item[field.key];
        const value = Array.isArray(raw) ? raw.join('\n') : String(raw ?? '');
        if (section === 'documents' && field.key === '_group')
            return <label key={field.key} className="type-field"><span>Раздел</span><select aria-label="Раздел документа" value={value || 'documents'} onChange={e => editField(index, field.key, e.target.value)}><option value="documents">Лицензии, сертификаты, удостоверения</option><option value="policies">Политики</option><option value="laborProtectionDocs">Охрана труда</option></select><small className="field-help">Выберите раздел сайта, в котором будет показан документ.</small></label>;
        if (section === 'education' && field.key === 'page') {
            if (item.originalUrl) return <p key={field.key} className="field-help">Документ заменяется на прежнем месте страницы.</p>;
            return <label key={field.key}>Страница размещения<select value={value || 'center'} onChange={e => editField(index, field.key, e.target.value)}><option value="center">Учебный центр</option><option value="organization">Сведения об образовательной организации</option></select><small className="field-help">Новый файл появится в блоке «Дополнительные материалы» выбранной страницы.</small></label>;
        }
        if (section === 'education' && field.key === 'url') return <div key={field.key}><label>Файл или ссылка<input type="text" value={value} onChange={e => editField(index, field.key, e.target.value)} placeholder="Загрузите файл или вставьте https://…"/><input aria-label="Загрузить учебный материал" type="file" disabled={uploading} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file, index, field.key); e.target.value = ''; }}/></label>{item.fileName && <p>{String(item.fileName)}</p>}{/^(https?:\/\/|\/(?!\/))/.test(value) && <a href={value} target="_blank" rel="noopener noreferrer">Открыть загруженный файл ↗</a>}<p className="field-help">PDF, Word, Excel, PowerPoint или изображение, до 15 МБ. После загрузки нажмите «Сохранить всё».</p></div>;
        if (section === 'animals' && field.key === '_group')
            return <label key={field.key} className="type-field"><span>Тип записи</span><select value={value || 'animals'} onChange={e => editField(index, field.key, e.target.value)}><option value="animals">Лабораторное животное</option><option value="facilities">Объект инфраструктуры</option></select><small className="field-help">Выберите карточку животного или помещение/участок инфраструктуры.</small></label>;
        if (section === 'animals' && field.key === 'areaUnit')
            return <label key={field.key}>Единица измерения<select value={value || 'м²'} onChange={e => editField(index, field.key, e.target.value)}><option value="м²">м² — квадратные метры</option><option value="м">м — метры</option><option value="шт.">шт. — штуки</option><option value="мест">места</option><option value="помещений">помещения</option><option value="га">га — гектары</option></select></label>;
        if (section === 'about' && field.key === 'category')
            return <label key={field.key} className="type-field"><span>Тема события</span><select value={value || 'administrative'} onChange={e => editField(index, field.key, e.target.value)}><option value="animals">Животные</option><option value="administrative">Развитие компании</option><option value="publications">Научные публикации</option><option value="quality">Система менеджмента качества</option></select><small className="field-help">От темы зависит, в каком фильтре событие будет показано на странице «О нас».</small></label>;
        if (section === 'about' && field.key === 'color')
            return <label key={field.key}>Цвет даты<select className="color-select" value={timelineColors.find(color => color.value.toLowerCase() === value.toLowerCase())?.value || '#F28F20'} style={{ borderLeft: `12px solid ${value || '#F28F20'}` }} onChange={e => editField(index, field.key, e.target.value)}>{timelineColors.map(color => <option key={color.value} value={color.value}>{color.label} — {color.value}</option>)}</select></label>;
        if (section === 'about' && field.key === 'year')
            return <label key={field.key}>Год события<input type="number" min="1800" max="2200" value={value} onChange={e => editField(index, field.key, e.target.value)}/><small className="field-help">Если такого года ещё нет, он автоматически появится на таймлайне в правильном месте.</small></label>;
        return <label key={field.key}>{field.label}{field.type === 'textarea' || field.type === 'list' ? <textarea rows={field.type === 'textarea' ? 4 : 5} value={value} placeholder={field.type === 'list' ? 'Каждый пункт вводите с новой строки' : undefined} onChange={e => editField(index, field.key, field.type === 'list' ? e.target.value.split('\n') : e.target.value)}/> : <input type={field.type === 'number' ? 'number' : 'text'} value={value} onChange={e => editField(index, field.key, field.type === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value)}/>} {(field.type === 'file' || field.type === 'image') && <input type="file" accept={field.type === 'image' ? 'image/*' : undefined} onChange={e => e.target.files?.[0] && upload(e.target.files[0], index, field.key)}/>}</label>;
    };
    const createUser = async () => { const r = await fetch('/api/users', { method: 'POST', headers: headers(true), body: JSON.stringify(newUser) }); const d = await r.json(); if (!r.ok)
        return setMessage(d.error); setUsers(v => [...v, d]); setNewUser({ username: '', name: '', password: '', role: 'editor', permissions: [] }); setMessage('Пользователь создан'); };
    const updateUser = async (user: User) => { const r = await fetch('/api/users', { method: 'PUT', headers: headers(true), body: JSON.stringify(user) }); const d = await r.json(); setMessage(r.ok ? 'Права сохранены' : d.error); };
    const removeUser = async (id: string) => { if (!confirm('Удалить пользователя?'))
        return; const r = await fetch('/api/users', { method: 'DELETE', headers: headers(true), body: JSON.stringify({ id }) }); if (r.ok)
        setUsers(v => v.filter(u => u.id !== id)); };
    const logout = async () => { await fetch('/api/auth', { method: 'DELETE' }); location.reload(); };
    if (!me)
        return <main className="admin-login"><div className="admin-card"><h1>Панель управления</h1><p>Введите логин и пароль</p><input value={username} onChange={e => setUsername(e.target.value)} placeholder="Логин" autoComplete="username"/><input value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} type="password" placeholder="Пароль" autoComplete="current-password"/><button onClick={login}>Войти</button>{message && <div className="admin-error">{message}</div>}</div><style jsx>{styles}</style></main>;
    return <main className="admin-shell"><AdminSidebar user={me} active={section} onLogout={logout} onSelect={id => { if (['news','backups','audit','publications'].includes(id)) location.href = adminSectionHref(id); else { setSection(id as Permission); window.history.replaceState(null,'',adminSectionHref(id)); } }} /><section className={section === 'documents' ? 'admin-main documents-admin' : section === 'education' ? 'admin-main education-admin' : 'admin-main'}>{message && <div className="notice">{message}<button onClick={() => setMessage('')}>×</button></div>}{section === 'users' as Permission ? <><h1>Пользователи и роли</h1><div className="user-create"><input placeholder="Логин" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })}/><input placeholder="Имя" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })}/><input type="password" placeholder="Пароль (10+ символов)" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })}/><select value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value as 'admin' | 'editor' })}><option value="editor">Редактор</option><option value="admin">Администратор</option></select><div className="checks">{sections.map(s => <label key={s.id}><input type="checkbox" disabled={newUser.role === 'admin'} checked={newUser.role === 'admin' || newUser.permissions.includes(s.id)} onChange={e => setNewUser({ ...newUser, permissions: e.target.checked ? [...newUser.permissions, s.id] : newUser.permissions.filter(p => p !== s.id) })}/>{s.title}</label>)}</div><button onClick={createUser}>Создать пользователя</button></div>{users.map((u, i) => <div className="user-row" key={u.id}><b>{u.name}</b><span>@{u.username}</span><select value={u.role} onChange={e => setUsers(v => v.map((x, n) => n === i ? { ...x, role: e.target.value as 'admin' | 'editor' } : x))}><option value="editor">Редактор</option><option value="admin">Администратор</option></select><div className="checks">{sections.map(s => <label key={s.id}><input type="checkbox" disabled={u.role === 'admin'} checked={u.role === 'admin' || u.permissions.includes(s.id)} onChange={e => setUsers(v => v.map((x, n) => n === i ? { ...x, permissions: e.target.checked ? [...x.permissions, s.id] : x.permissions.filter(p => p !== s.id) } : x))}/>{s.title}</label>)}</div><button onClick={() => updateUser(u)}>Сохранить</button><button className="danger delete-button" onClick={() => removeUser(u.id)}><span>Удалить</span></button></div>)}</> : section === 'education' ? <EducationEditor items={items} setItems={setItems} /> : <><div className="title-row"><div><h1>{sections.find(s => s.id === section)?.title}</h1><p>{sections.find(s => s.id === section)?.hint}</p></div><button disabled={uploading} onClick={save}>Сохранить всё</button></div>{!editingId && <><AdminContentFilter query={searchQuery} group={groupFilter} options={groupOptions} count={filteredItems.length} total={items.length} onQuery={setSearchQuery} onGroup={setGroupFilter} onReset={() => { setSearchQuery(''); setGroupFilter(''); }} />{section === 'animals' && filteredItems.length > 1 && <p className="reorder-hint">Перетащите карточки, затем нажмите «Сохранить всё».</p>}
        <div className="preview-grid">{filteredItems.map(item => {
            const draggable = section === 'animals';
            const canDrop = draggable && draggedItem && draggedItem.id !== item.id && draggedItem._group === item._group;
            return <button
                type="button"
                className={`preview-card${draggedItem?.id === item.id ? ' is-dragging' : ''}${dropTarget === item.id ? ' is-drop-target' : ''}`}
                key={item.id}
                draggable={draggable}
                onClick={() => setEditingId(item.id)}
                onDragStart={draggable ? event => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', item.id);
                    setDraggedItem(item);
                } : undefined}
                onDragOver={canDrop ? event => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    setDropTarget(item.id);
                } : undefined}
                onDragLeave={draggable ? event => {
                    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                        setDropTarget(current => current === item.id ? null : current);
                    }
                } : undefined}
                onDrop={canDrop ? event => {
                    event.preventDefault();
                    moveAnimalRecord(draggedItem.id, item.id);
                    clearDrag();
                } : undefined}
                onDragEnd={draggable ? clearDrag : undefined}
            >
                {previewCard(item)}
                <small className="card-section">{groupOptions.find(option => option.value === itemGroup(item))?.label}{draggable && <span className="drag-grip" aria-hidden="true">⠿</span>}</small>
            </button>;
        })}</div>{filteredItems.length === 0 && <p role="status">По вашему запросу ничего не найдено. Измените название или раздел.</p>}<button className="add" onClick={addItem}>+ Добавить запись</button></>}{editingId && <button className="back" onClick={() => setEditingId(null)}>← Назад к списку</button>}{items.map((item, index) => item.id === editingId ? <div className="item" key={item.id}><div className="item-head"><b>Запись {index + 1}</b><button className="danger delete-button" onClick={() => removeItem(index)} aria-label="Удалить запись"><span>Удалить запись</span></button></div><div className="live-preview"><span>Предпросмотр на странице</span><div className="live-preview-frame">{expandedPreview(item)}</div></div><div className="grid">{editorFields(item).map(field => fieldEditor(item, index, field))}</div></div> : null)}</>}</section><style jsx>{styles}</style></main>;
}
const styles = `.reorder-hint{color:#526173;font-size:13px;margin:14px 0 0}.preview-card[draggable=true]{cursor:grab}.preview-card.is-dragging{opacity:.5;cursor:grabbing}.preview-card.is-drop-target{outline:2px solid #F28F20;outline-offset:2px}.preview-card .drag-grip{float:right;margin:0;color:#526173;font-size:16px;line-height:1}*{box-sizing:border-box}.admin-login{min-height:100vh;background:#f4f7fb;display:grid;place-items:center;font-family:Arial;color:#172033}.admin-card{width:min(420px,92vw);background:white;padding:36px;border-radius:18px;box-shadow:0 20px 60px #1232}.admin-card h1{margin:0 0 8px}.admin-card input,.admin-card button{width:100%;margin-top:14px;padding:13px;border:1px solid #d9dfeb;border-radius:9px}.admin-card button,.title-row>button,.user-create>button{background:#F28F20;color:white;border:0;font-weight:700}.admin-error{color:#a11;margin-top:14px}.admin-shell{min-height:100vh;background:#f5f7fa;display:grid;grid-template-columns:290px minmax(0,1fr);font-family:Arial;color:#172033}.admin-shell aside{background:#172033;color:white;padding:24px;display:flex;flex-direction:column;gap:8px}.admin-shell aside h2{margin:0 0 12px}.admin-who{padding:12px;background:#ffffff12;border-radius:10px;margin-bottom:12px}.admin-who small,aside button small{display:block;opacity:.65;margin-top:4px}aside button{background:transparent;color:white;border:0;text-align:left;padding:12px;border-radius:9px;cursor:pointer}aside button.active,aside button:hover{background:#ffffff18}.admin-main{padding:34px;max-width:1200px;width:100%;min-width:0}.title-row{display:flex;justify-content:space-between;gap:20px;align-items:center}.title-row h1{margin-bottom:4px}.title-row p{color:#687386}.title-row button,.add,.user-create button,.user-row button{padding:11px 17px;border-radius:8px;border:0;cursor:pointer}.item,.user-row,.user-create{background:white;border:1px solid #e0e5ec;border-radius:14px;padding:20px;margin:16px 0;box-shadow:0 3px 12px #1231}.item-head{display:flex;justify-content:space-between;margin-bottom:14px}.item label{display:block;font-size:13px;font-weight:600}.item input,.item textarea,.item select,.user-create input,.user-create select,.user-row select{display:block;width:100%;padding:10px;margin:6px 0 13px;border:1px solid #d8dee8;border-radius:7px;font:inherit}.type-field{grid-column:1/-1;padding:14px;border:1px solid #fed7aa;border-radius:10px;background:#fff7ed}.type-field>span{display:block;color:#9a4d08;margin-bottom:5px}.field-help{display:block;margin-top:-7px;margin-bottom:13px;color:#6b7280;font-size:11px;line-height:1.4}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.danger{color:white!important;background:#dc2626!important;border:1px solid #dc2626!important}.delete-button{display:inline-flex!important;align-items:center;justify-content:center;gap:8px;padding:10px 14px!important;border-radius:9px!important;font-weight:700!important;cursor:pointer;box-shadow:0 3px 8px rgba(220,38,38,.18);transition:.18s}.delete-button:hover{background:#b91c1c!important;border-color:#b91c1c!important;transform:translateY(-1px);box-shadow:0 6px 14px rgba(220,38,38,.25)}.delete-button:active{transform:translateY(0)}.delete-button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}.add{border:1px dashed #F28F20;color:#F28F20;background:white}.notice{background:#e8f7ef;color:#17663b;padding:12px 16px;border-radius:8px;display:flex;justify-content:space-between}.notice button{border:0;background:none}.user-create{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.checks{display:flex;flex-wrap:wrap;gap:8px 14px;grid-column:1/-1;font-size:13px}.checks label{display:flex;align-items:center;gap:5px}.user-row{display:grid;grid-template-columns:1fr 1fr 160px auto auto;gap:12px;align-items:center}.user-row .checks{grid-column:1/-1}.preview-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;margin:22px 0}.preview-card{padding:0;border:1px solid #e0e5ec;border-radius:14px;background:white;overflow:hidden;text-align:left;cursor:pointer;box-shadow:0 3px 12px #1231;transition:.2s}.preview-card:hover{transform:translateY(-2px);border-color:#F28F20;box-shadow:0 8px 24px #1232}.preview-card img,.preview-placeholder{width:100%;height:145px;object-fit:cover}.preview-placeholder{display:grid;place-items:center;background:linear-gradient(135deg,#fff7ed,#f4f7fb);color:#F28F20;font-weight:700}.preview-card>div:last-child{padding:14px}.preview-card b,.preview-card span{display:block}.preview-card b{font-size:15px;color:#172033}.preview-card span{font-size:12px;color:#687386;margin-top:6px;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere}.back{margin:18px 0 4px;padding:10px 15px;border:1px solid #F28F20;border-radius:8px;background:white;color:#F28F20;font-weight:700;cursor:pointer}.preview-card{display:block}.preview-card>div{height:100%}.public-staff{background:#fff}.public-staff>img,.public-staff>.public-photo-empty{width:100%;height:260px;object-fit:cover;background:#eef1f5}.public-staff-body{padding:16px!important}.public-staff-body span{font-size:11px;color:#F28F20;text-transform:uppercase;font-weight:700;line-height:1.4}.public-staff-body h3{font-size:16px;color:#111827;margin:7px 0 10px;line-height:1.35}.public-staff-body small{font-size:12px;color:#6b7280}.public-animal>img,.public-animal>.public-photo-empty{width:100%;height:205px;object-fit:cover;background:#eef1f5}.public-animal>div:last-child{padding:15px!important}.public-animal h3{font-size:16px;margin:0 0 3px;color:#111827}.public-animal em{display:block;color:#6b7280;font-size:12px}.public-animal small{display:block;margin-top:10px;color:#F28F20;font-weight:700}.public-facility{padding:18px!important;display:flex;align-items:center;gap:12px;min-height:82px}.public-facility i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#F28F20;color:white;font-style:normal}.public-facility span{font-size:14px;color:#374151}.public-facility span b{display:block}.public-facility span small{display:block;margin-top:4px;color:#F28F20;font-weight:700}.public-event{border-left:5px solid;padding:18px!important;background:white;display:flex;gap:14px;min-height:170px}.public-event>img{width:120px!important;height:130px!important;border-radius:10px;object-fit:cover}.public-event>div{padding:0!important}.public-event strong{display:inline-block;color:white;border-radius:999px;padding:4px 11px;font-size:12px}.public-event h3{font-size:16px;margin:10px 0 6px;color:#111827}.public-event p{font-size:12px;color:#6b7280;line-height:1.45;margin:0;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}.public-document{display:flex;align-items:flex-start;gap:14px;padding:17px!important;min-height:92px}.public-document i{width:40px;height:40px;border-radius:9px;display:grid;place-items:center;background:#fff1e4;flex:none}.public-document svg{width:21px;fill:none;stroke:#F28F20;stroke-width:2}.public-document span{font-size:14px;color:#374151;line-height:1.5}.public-document--policies i{background:#fff1e4}.public-document--laborProtectionDocs i{background:#e8f9fd}.public-document--laborProtectionDocs svg{stroke:#14B7E0}.public-education{padding:17px!important;display:grid;grid-template-columns:42px 1fr;gap:3px 13px;align-items:center;min-height:92px}.public-education i{grid-row:1/3;width:42px;height:42px;border-radius:9px;background:#fff1e4;color:#F28F20;display:grid;place-items:center;font-size:10px;font-weight:800;font-style:normal}.public-education span{font-size:14px;color:#111827;font-weight:600}.public-education b{font-size:11px;color:#F28F20}.live-preview{margin:0 0 22px;padding:16px;border-radius:12px;background:#f8fafc;border:1px solid #e5e7eb}.live-preview>span{display:block;margin-bottom:11px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}.live-preview-frame{max-width:360px}.live-preview-frame>div{border:1px solid #e0e5ec;border-radius:14px;overflow:hidden;background:white;box-shadow:0 3px 12px #1231}.live-preview-frame .public-document,.live-preview-frame .public-education,.live-preview-frame .public-facility{max-width:100%}.live-preview-frame{max-width:760px!important}.expanded-animal{display:grid;grid-template-columns:minmax(220px,42%) 1fr;min-height:390px}.expanded-animal>img,.expanded-photo-empty{width:100%;height:100%;min-height:390px;object-fit:cover;background:#eef1f5;display:grid;place-items:center;color:#9ca3af}.expanded-animal-body{padding:28px}.expanded-animal-body h2{margin:0 0 3px;font-size:25px;color:#111827}.expanded-animal-body>em{color:#6b7280;font-size:13px}.expanded-facts{display:grid;gap:10px;margin:22px 0}.expanded-facts>div{padding:12px;border-radius:9px;background:#f8fafc;border:1px solid #e5e7eb}.expanded-facts span,.expanded-facts b{display:block}.expanded-facts span{font-size:10px;text-transform:uppercase;color:#9ca3af;margin-bottom:4px}.expanded-facts b{font-size:13px;color:#374151}.expanded-usage h3{font-size:14px;margin:0 0 9px}.expanded-usage ul{padding:0;margin:0;list-style:none;display:grid;gap:7px}.expanded-usage li{font-size:13px;color:#4b5563;padding-left:19px;position:relative}.expanded-usage li:before{content:"✓";position:absolute;left:0;color:#F28F20;font-weight:800}.expanded-facility{display:flex;align-items:center;gap:20px;padding:30px}.expanded-facility>div{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#F28F20;color:white;font-size:23px}.expanded-facility section span{font-size:10px;text-transform:uppercase;color:#9ca3af}.expanded-facility h2{margin:5px 0 8px;font-size:22px}.expanded-facility b{color:#F28F20}.expanded-specialist{display:grid;grid-template-columns:230px 1fr;min-height:330px}.expanded-specialist>img{width:100%;height:100%;object-fit:cover}.expanded-specialist>div{padding:27px}.expanded-specialist>div>span{font-size:11px;color:#F28F20;text-transform:uppercase;font-weight:700}.expanded-specialist h2{font-size:23px;margin:7px 0 20px}.expanded-specialist p{font-size:13px;color:#4b5563;line-height:1.5}.expanded-badges{display:flex;flex-wrap:wrap;gap:7px}.expanded-badges small{padding:5px 9px;border-radius:6px;background:#fff7ed;color:#9a4d08}@media(max-width:800px){.admin-shell{display:block}.admin-shell aside{position:static}.admin-main{padding:18px}.grid,.user-create{grid-template-columns:1fr}.user-row{grid-template-columns:1fr}.title-row{align-items:flex-start}.expanded-animal,.expanded-specialist{grid-template-columns:1fr}.expanded-animal>img,.expanded-photo-empty{height:260px;min-height:260px}.expanded-specialist>img{height:300px}}.card-section{display:block;padding:10px 16px;border-top:1px solid #edf0f4;background:#f8fafc;color:#526173;font-size:11px;line-height:1.5}.preview-card>div{height:auto}.education-admin{max-width:1500px}.documents-admin{max-width:900px}.documents-admin .preview-grid{grid-template-columns:minmax(0,1fr);gap:16px}.documents-admin .preview-card{min-width:0}.documents-admin .preview-card :global(span){white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;line-height:1.6}.documents-admin .preview-card :global(.public-document){min-height:0;padding:16px!important}.documents-admin .preview-card :global(.public-document span){font-size:16px}@media(max-width:800px){.admin-main{padding:18px}}`;
