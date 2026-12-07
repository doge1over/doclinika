'use client'

import MobileNavigation from '@/components/MobileNavigation'
import { useState } from 'react'
import ScrollToTop from '@/components/ScrollToTop'
import { translations, Language } from '@/translations/translations'
import Link from 'next/link'
import SiteFooter from '@/components/SiteFooter'
import { useManagedSection } from '@/lib/useManagedSection'

const menuItems = [
    { href: '/o-nas', title: 'О нас', active: true },
    { href: '/vakansii', title: 'Вакансии' },
    { href: '/doklinicheskie-issledovaniya', title: 'Доклинические исследования' },
    { href: '/farmakologicheskie-issledovaniya', title: 'Фармакологические исследования' },
    { href: '/toksikologiya', title: 'Токсикология' },
    { href: '/immunogennost-aktivnost', title: 'Иммуноактивность' },
    { href: '/gruppa-gistologii-i-patomorfologii', title: 'Отдел гистологии и патоморфологии' },
    { href: '/mikrobiologicheskaya-laboratoriya', title: 'Отдел микробиологии' },
    { href: '/farmacevticheskaya-razrabotka', title: 'Фармацевтическая разработка' },
    { href: '/gruppa-biohimii-i-gematologii', title: 'Отдел лабораторной диагностики' },
    { href: '/laboratornye-zhivotnye', title: 'Лабораторные животные' },
    { href: 'http://labanimalsjournal.ru/ru/contents/2018/2', title: 'Журнал «Лабораторные животные»', external: true },
    { href: '/farmakokinetika', title: 'Фармакокинетика' },
    { href: '/obespechenie-kachestva', title: 'Обеспечение качества' },
    { href: '/provizorskaya-sluzhba', title: 'Провизорская служба' },
    { href: '/spetsialisty', title: 'Специалисты' },
    { href: '/policy', title: 'Политики' },
    { href: '/litsenzii-sertifikaty-udostovereniya', title: 'Лицензии, сертификаты, удостоверения' },
    { href: '/glavnaya', title: 'Сведения об образовательной организации' },
    { href: '/category/news', title: 'Новости' },
    { href: '/kontakty', title: 'Контакты' },
]

type TimelineCategory = 'animals' | 'administrative' | 'publications' | 'quality'
type TimelineEvent = {
    id?: string
    year: string
    title: string
    text: string
    color: string
    category?: TimelineCategory
    image?: string
    caption?: string
}

const events: TimelineEvent[] = [
    { year: "1991", title: "Межрегиональный центр «Адаптоген»", text: "На базе кафедры биохимии СПбГМА им. И.И. Мечникова создаётся Межрегиональный центр «Адаптоген», который занимался химико-аналитическими исследованиями, разработкой нормативной документации на лекарственные препараты и технологией лекарственных средств.", color: "#F28F20", category: "administrative" },
    { year: "1993", title: "Фармацевтическое предприятие «Мелиген»", text: "Закрытое акционерное общество «Фармацевтическое предприятие „Мелиген“» упоминается в примечаниях к хронологии.", color: "#F28F20", category: "administrative" },
    { year: "1997", title: "Конференция Phytopharm", text: "Межрегиональный центр «Адаптоген» проводит первую конференцию Phytopharm, которая становится ежегодной.", color: "#14B7E0", category: "publications" },
    { year: "1997", title: "«Фармаген»", text: "Закрытое акционерное общество «Фармаген» упоминается в примечаниях к хронологии.", color: "#F28F20", category: "administrative" },
    { year: "2007", title: "Санкт-Петербургский институт фармации", text: "Создание Санкт-Петербургского института фармации.", color: "#F28F20", category: "administrative" },
    { year: "2010", title: "НПО «ДОМ ФАРМАЦИИ»", text: "Создание НПО «ДОМ ФАРМАЦИИ» и начало строительства собственного здания, в котором запланирован виварий.", color: "#F28F20", category: "administrative" },
    { year: "2011", title: "Институт экспериментальной фармакологии", text: "Создание Института экспериментальной фармакологии.", color: "#F28F20", category: "administrative" },
    { year: "2013", title: "Карликовые свиньи", text: "26 апреля 2013 года в питомнике лабораторных животных появились карликовые свиньи.", color: "#F28F20", category: "animals" },
    { year: "2015", title: "Институт доклинических исследований", text: "Создание Института доклинических исследований.", color: "#F28F20", category: "administrative" },
    { year: "2016", title: "Сертификат соответствия ГОСТ 33044-2014", text: "Система менеджмента качества становится фундаментом всех процессов.", color: "#146FA8", category: "quality" },
    { year: "2016", title: "Ввод здания в эксплуатацию", text: "Здание НПО «ДОМ ФАРМАЦИИ» введено в эксплуатацию.", color: "#F28F20", category: "administrative" },
    { year: "2018", title: "Журнал «Лабораторные животные для научных исследований»", text: "Учреждён научный журнал для повышения качества экспериментальных исследований. Журнал распространяет передовые знания о лабораторных животных и их использовании в научных целях.", color: "#14B7E0", category: "publications" },
    { year: "2019", title: "Запуск образовательного центра", text: "Образовательный центр предлагает программы повышения квалификации и переподготовки. Лицензия получена в 2018 году.", color: "#F28F20", category: "administrative" },
    { year: "2019", title: "Кошки", text: "19 августа 2019 года в питомнике лабораторных животных появились кошки.", color: "#F28F20", category: "animals" },
    { year: "2020", title: "Конференция GLP-PLANET", text: "НПО «ДОМ ФАРМАЦИИ» проводит первую конференцию GLP-PLANET, которая становится ежегодной.", color: "#14B7E0", category: "publications" },
    { year: "2020", title: "Премия Олсона", text: "Сотрудники получили премию Олсона за статью «A new tridecapeptide with an octaarginine vector has analgesic therapeutic potential and prevents morphine-induced tolerance».", color: "#14B7E0", category: "publications" },
    { year: "2020", title: "Собаки", text: "5 февраля 2020 года в питомнике лабораторных животных появились собаки.", color: "#F28F20", category: "animals" },
    { year: "2021", title: "Объединение институтов", text: "Научно-исследовательские центры объединились в НПО «ДОМ ФАРМАЦИИ».", color: "#F28F20", category: "administrative" },
    { year: "2021", title: "Яванские макаки и обыкновенные игрунки", text: "7 июня и 17 сентября 2021 года в питомнике появились лабораторные приматы — яванские макаки и обыкновенные игрунки.", color: "#F28F20", category: "animals" },
    { year: "2022", title: "Открытие микробиологической лаборатории", text: "Получена лицензия на работу с микроорганизмами III–IV групп патогенности.", color: "#F28F20", category: "administrative" },
    { year: "2023", title: "Сертификаты соответствия", text: "Сертификаты соответствия ГОСТ Р ИСО 9001-2015, ГОСТ Р ИСО 14001-2016 и ГОСТ Р 54934-2012 укрепили позиции компании в области качества.", color: "#146FA8", category: "quality" },
    { year: "2025", title: "Сертификация в системе «Эй Джей Эй Регистрарс»", text: "Успешно пройдена сертификация в системе добровольной сертификации «Эй Джей Эй Регистрарс».", color: "#146FA8", category: "quality" },
    { year: "2025", title: "Открытие лаборатории онкофармакологии и канцерогенеза", text: "Открытие лаборатории расширило научные компетенции компании и добавило новое социально значимое направление исследований.", color: "#F28F20", category: "administrative" },
]

const eventCategory = (event: TimelineEvent): TimelineCategory => {
    if ('category' in event && ['animals', 'administrative', 'publications', 'quality'].includes(String(event.category))) return event.category as TimelineCategory
    if ('image' in event) return 'animals'
    if (event.year === '1997') return 'publications'
    if (event.year === '2013') return 'quality'
    return 'administrative'
}

const timelineFilters: { id: TimelineCategory; label: string }[] = [
    { id: 'animals', label: 'Животные' },
    { id: 'administrative', label: 'Развитие компании' },
    { id: 'publications', label: 'Научные публикации' },
    { id: 'quality', label: 'Система менеджмента качества (СМК)' },
]

function TimelineFilterIcon({ category }: { category: TimelineCategory }) {
    if (category === 'animals') return <svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.2" ry="4.3" /><circle cx="6.4" cy="10.2" r="2.1" /><circle cx="10.2" cy="6.8" r="2.1" /><circle cx="14.6" cy="6.8" r="2.1" /><circle cx="18" cy="10.4" r="2.1" /></svg>
    if (category === 'administrative') return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>
    if (category === 'publications') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11.5V16c3.6 2.7 8.4 2.7 12 0v-4.5M22 9v7" /></svg>
    return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m7.5 12 3 3 6-6" /></svg>
}

function AlternatingTimeline({ items = events }: { items?: TimelineEvent[] }) {
    const [activeFilter, setActiveFilter] = useState<TimelineCategory | 'all'>('all')
    const [openedPhoto, setOpenedPhoto] = useState<{ src: string; alt: string } | null>(null)
    const orderedEvents = [...items].sort((a, b) => {
        if (!a.year || !b.year) return Number(Boolean(b.year)) - Number(Boolean(a.year))
        return Number(a.year) - Number(b.year)
    })
    const visibleEvents = activeFilter === 'all'
        ? orderedEvents
        : orderedEvents.filter((event) => eventCategory(event) === activeFilter)

    return (
        <section className="company-history" aria-labelledby="history-title">
            <div className="company-history__intro">
                <span className="company-history__eyebrow">Наш путь</span>
                <h2 id="history-title">История компании</h2>
                <p>Более тридцати лет развиваем научную экспертизу и инфраструктуру для доклинических исследований.</p>
            </div>

            <div className="company-history__filter-panel">
                <span className="company-history__filter-label">Показать:</span>
                <div className="company-history__filters" role="group" aria-label="Фильтры событий таймлайна">
                <button type="button" className={activeFilter === 'all' ? 'is-active is-all' : 'is-all'} aria-pressed={activeFilter === 'all'} onClick={() => setActiveFilter('all')}>
                    Все события
                </button>
                {timelineFilters.map((filter) => {
                    const isActive = activeFilter === filter.id
                    return <button key={filter.id} type="button" className={isActive ? 'is-active' : ''} aria-pressed={isActive} onClick={() => setActiveFilter(filter.id)}>
                        <span>{filter.label}</span>
                    </button>
                })}
                </div>
            </div>

            <div className="company-history__timeline">
                {visibleEvents.map((event, visibleIndex) => {
                    const timelineIndex = orderedEvents.indexOf(event)
                    const previousVisibleEvent = visibleEvents[visibleIndex - 1]
                    const showYear = Boolean(event.year) && (!previousVisibleEvent || previousVisibleEvent.year !== event.year)
                    const { image } = event
                    return (
                    <article className={`company-history__event company-history__event--${eventCategory(event)}`} key={event.id || `${event.year}-${timelineIndex}-${event.title}`} style={{ '--event-color': event.color } as React.CSSProperties}>
                        {showYear && <div className="company-history__year" aria-hidden="true"><span>{event.year}</span></div>}
                        <div className={`company-history__marker company-history__marker--${eventCategory(event)}`}>
                            <span>
                                <TimelineFilterIcon category={eventCategory(event)} />
                            </span>
                        </div>
                        <div className="company-history__content">
                            <span className="company-history__number">{String(timelineIndex + 1).padStart(2, '0')}</span>
                            {image && <button type="button" className="company-history__photo-button" onClick={() => setOpenedPhoto({ src: image, alt: event.caption || event.title })} aria-label={`Открыть фотографию: ${event.caption || event.title}`}>
                                <img className="company-history__event-image" src={image} alt={event.caption || event.title} />
                                <span className="company-history__photo-hint">Увеличить</span>
                            </button>}
                            <h3>{event.title}</h3>
                            {event.text && <p>{event.text}</p>}
                        </div>
                    </article>)
                })}
            </div>
            {openedPhoto && <div className="company-history__lightbox" role="dialog" aria-modal="true" aria-label={openedPhoto.alt} onClick={() => setOpenedPhoto(null)}>
                <button type="button" className="company-history__lightbox-close" onClick={() => setOpenedPhoto(null)} aria-label="Закрыть фотографию">×</button>
                <img src={openedPhoto.src} alt={openedPhoto.alt} onClick={(event) => event.stopPropagation()} />
            </div>}
        </section>
    )
}

export default function ONas() {
    const managedEvents = useManagedSection<TimelineEvent>('about', events)
    const lang: Language = 'ru'
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const t = translations[lang]

    return (
        <div className="min-h-screen bg-white">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-[#F28F20]/20 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-3">
                    <div className="flex justify-between items-center h-14 sm:h-16">
                        <Link href="/" className="flex items-center gap-2 sm:gap-4 h-full">
                            <img src="/logo/logo-vector.png" alt="АО НПО «ДОМ ФАРМАЦИИ»" className="h-10 sm:h-12 w-auto object-contain" />
                            <div className="hidden md:flex border-l-2 border-[#F28F20]/30 pl-4 h-12 items-center">
                                <h1 className="text-xl font-bold text-gray-900 leading-tight">НПО «ДОМ ФАРМАЦИИ»</h1>
                            </div>
                        </Link>
                        <div className="hidden md:flex items-center gap-4">
                            <div className="hidden lg:flex items-center gap-3">
                                <Link href="/zayavka-doklinicheskie" className="px-4 py-2 bg-[#F28F20] hover:bg-[#e07d10] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">Заявка на доклинические исследования</Link>
                                <Link href="/zayavka-nir" className="px-4 py-2 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">Заявка на фармразработку</Link>
                            </div>
                            
                            <div className="text-right">
                                <a href={`tel:${t.phone}`} className="block text-sm font-semibold text-gray-900 hover:text-[#F28F20] transition">{t.phone}</a>
                                <a href={`mailto:${t.email}`} className="block text-xs text-gray-500 hover:text-[#F28F20] transition">{t.email}</a>
                            </div>
                        </div>
                        <div className="flex md:hidden items-center gap-2">
                            
                            <MobileNavigation phone={t.phone} email={t.email} />
                        </div>
                    </div>
                </div>
                
            </header>

            <div className="bg-white border-b border-[#F28F20]/20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    <nav className="flex items-center text-sm text-gray-500">
                        <Link href="/" className="hover:text-[#F28F20] transition">Главная</Link>
                        <svg className="w-4 h-4 mx-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        <span className="text-gray-900 font-medium">О нас</span>
                    </nav>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">

                    <div className="lg:hidden">
                        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="w-full flex items-center justify-between px-4 py-3 bg-white rounded-xl shadow-md border border-gray-200">
                            <span className="font-semibold text-gray-900">Меню раздела</span>
                            <svg className={`w-5 h-5 text-gray-500 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        {sidebarOpen && (
                            <div className="mt-3 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                                <nav className="py-2">
                                    {menuItems.map((item, index) => (
                                        item.external ? (
                                            <a key={index} href={item.href} target="_blank" rel="noopener noreferrer" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20] transition">{item.title}</a>
                                        ) : (
                                            <Link key={index} href={item.href} className={`block px-4 py-2.5 text-sm transition ${item.active ? 'bg-[#F28F20]/10 text-[#F28F20] font-medium border-l-4 border-[#F28F20]' : 'text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20]'}`}>{item.title}</Link>
                                        )
                                    ))}
                                </nav>
                            </div>
                        )}
                    </div>

                    <aside className="hidden lg:block w-72 flex-shrink-0">
                        <div className="sticky top-24 bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                            <div className="px-5 py-4" style={{ background: 'linear-gradient(to right, #F28F20, #e07d10)' }}>
                                <h3 className="text-white font-bold">Меню</h3>
                            </div>
                            <nav className="py-2 max-h-[calc(100vh-200px)] overflow-y-auto">
                                {menuItems.map((item, index) => (
                                    item.external ? (
                                        <a key={index} href={item.href} target="_blank" rel="noopener noreferrer" className="block px-5 py-2.5 text-sm text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20] transition">{item.title}</a>
                                    ) : (
                                        <Link key={index} href={item.href} className={`block px-5 py-2.5 text-sm transition ${item.active ? 'bg-[#F28F20]/10 text-[#F28F20] font-medium border-l-4 border-[#F28F20]' : 'text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20]'}`}>{item.title}</Link>
                                    )
                                ))}
                            </nav>
                        </div>
                    </aside>

                    <article className="flex-1 min-w-0">
                        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                            <div className="px-6 sm:px-8 py-6 sm:py-8" style={{ background: 'linear-gradient(to right, #F28F20, #e07d10)' }}>
                                <h1 className="text-2xl sm:text-3xl font-bold text-white">О нас</h1>
                            </div>
                            <div className="px-5 py-8 sm:px-8 sm:py-10">
                                <AlternatingTimeline items={managedEvents} />
                            </div>
                        </div>
                    </article>
                </div>
            </main>

            <SiteFooter lang={lang} />

            <ScrollToTop />
        </div>
    )
}
