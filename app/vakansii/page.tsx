'use client'

import MobileNavigation from '@/components/MobileNavigation'
import { useEffect, useRef, useState } from 'react'
import ScrollToTop from '@/components/ScrollToTop'
import { translations, Language } from '@/translations/translations'
import Link from 'next/link'
import SiteFooter from '@/components/SiteFooter'

const menuItems = [
    { href: '/o-nas', title: 'О нас' },
    { href: '/vakansii', title: 'Вакансии', active: true },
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

// HH виджет — пересоздаётся при изменении ширины экрана
function getHHSize(containerWidth: number) {
    const w = containerWidth - 4 // border
    if (w < 500) return { width: w, height: 560, perPage: 6, logo: false, region: false }
    if (w < 650) return { width: w, height: 560, perPage: 6, logo: false, region: true }
    return { width: w, height: 560, perPage: 6, logo: true, region: true }
}

function buildSrcDoc(config: { width: number; height: number; perPage: number; logo: boolean; region: boolean }) {
    const options = {
        country: 'RU',
        searchParams: { employerId: ['2543983'], host: 'hh.ru', locale: 'RU', perPage: config.perPage },
        settings: {
            locale: 'RU',
            theme: 'LIGHT',
            size: { width: config.width, height: config.height },
            elementsOrder: 'NAME_SALARY_AREA_EMPLOYER',
            isLogoVisible: config.logo,
            isRegionVisible: config.region,
            isRegionSearchEnabled: false,
            isProfRolesSearchEnabled: false,
            isSalaryVisible: true,
        },
        version: '1',
    }

    return `<!DOCTYPE html>
<html><head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0;padding:0;overflow:hidden;background:#f1f4f9}</style>
</head><body>
    <script>
        // A sandboxed frame cannot use browser storage. Give the widget per-frame storage.
        for (const name of ['localStorage', 'sessionStorage']) {
            const items = new Map();
            Object.defineProperty(window, name, { value: {
                get length() { return items.size; },
                key: index => Array.from(items.keys())[index] ?? null,
                getItem: key => items.get(String(key)) ?? null,
                setItem: (key, value) => items.set(String(key), String(value)),
                removeItem: key => items.delete(String(key)),
                clear: () => items.clear(),
            } });
        }
    </script>
    <script type="module" class="widgetHhScript">
        import initVacanciesWidget from 'https://widgets.hh.ru/vacanciesWidget/vacanciesWidget.js';
        initVacanciesWidget(${JSON.stringify(options)});
    </script>
</body></html>`
}

function HHWidget() {
    const [srcDoc, setSrcDoc] = useState('')
    const [height, setHeight] = useState(400)
    const containerRef = useRef<HTMLDivElement>(null)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const prevKeyRef = useRef('')

    useEffect(() => {
        function apply() {
            const el = containerRef.current
            if (!el) return
            const w = el.offsetWidth
            if (w < 10) return
            const config = getHHSize(w)
            const newKey = `${config.width}-${config.perPage}`
            if (newKey === prevKeyRef.current) return
            prevKeyRef.current = newKey
            setSrcDoc(buildSrcDoc(config))
            setHeight(config.height)
        }

        const initialRender = requestAnimationFrame(apply)

        const handleResize = () => {
            if (timerRef.current) clearTimeout(timerRef.current)
            timerRef.current = setTimeout(apply, 300)
        }
        window.addEventListener('resize', handleResize)
        return () => {
            cancelAnimationFrame(initialRender)
            window.removeEventListener('resize', handleResize)
            if (timerRef.current) clearTimeout(timerRef.current)
        }
    }, [])

    return (
        <div ref={containerRef} className="rounded-xl sm:rounded-2xl shadow-md overflow-hidden border border-gray-200" style={{ background: '#f1f4f9' }}>
            {!srcDoc ? (
                <div className="flex items-center justify-center" style={{ height: '400px', background: '#f1f4f9' }}>
                    <div className="text-center text-gray-400 text-sm">Загрузка вакансий...</div>
                </div>
            ) : (
                <iframe
                    srcDoc={srcDoc}
                    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
                    referrerPolicy="no-referrer"
                    className="border-0 w-full"
                    style={{ height: `${height}px`, display: 'block' }}
                    title="Вакансии hh.ru"
                />
            )}
        </div>
    )
}

export default function Vakansii() {
    const lang: Language = 'ru'
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [vacanciesAllowed, setVacanciesAllowed] = useState(false)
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

            {/* Breadcrumbs */}
            <div className="bg-white border-b border-[#F28F20]/20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    <nav className="flex items-center text-sm text-gray-500">
                        <Link href="/" className="hover:text-[#F28F20] transition">Главная</Link>
                        <svg className="w-4 h-4 mx-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        <span className="text-gray-900 font-medium">Вакансии</span>
                    </nav>
                </div>
            </div>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">

                    {/* Mobile Sidebar Toggle */}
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

                    {/* Desktop Sidebar */}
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

                    {/* Content */}
                    <article className="flex-1 min-w-0">
                        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                            {/* Header */}
                            <div className="px-6 sm:px-8 py-6 sm:py-8" style={{ background: 'linear-gradient(to right, #F28F20, #e07d10)' }}>
                                <h1 className="text-2xl sm:text-3xl font-bold text-white">Вакансии</h1>
                                <p className="text-white/80 mt-2 text-sm sm:text-base">Присоединяйтесь к команде АО «НПО «ДОМ ФАРМАЦИИ»</p>
                            </div>

                            {/* Content */}
                            <div className="px-4 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6">

                                {/* Присоединяйтесь */}
                                <div className="bg-[#F28F20]/10 border border-[#F28F20]/30 rounded-xl p-4 sm:p-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-[#F28F20]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                                        Присоединяйтесь к АО «НПО «ДОМ ФАРМАЦИИ»»!
                                    </h3>
                                    <p className="text-gray-600 text-sm mb-4">Мы — современный научно‑исследовательский центр, где ценят профессионализм и создают все условия для успеха</p>
                                    <p className="text-gray-900 font-semibold text-sm mb-3">Вас ждут:</p>
                                    <div className="space-y-3 mb-4">
                                        <div className="flex items-start gap-2">
                                            <svg className="w-4 h-4 text-[#F28F20] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                            <span className="text-sm text-gray-700"><strong>Увлекательные задачи.</strong> Вы будете работать над передовыми научными проектами в команде единомышленников.</span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <svg className="w-4 h-4 text-[#F28F20] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                            <span className="text-sm text-gray-700"><strong>Комфортная среда.</strong> Мы позаботились о том, чтобы ваше рабочее место способствовало продуктивности и вдохновению.</span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <svg className="w-4 h-4 text-[#F28F20] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                            <span className="text-sm text-gray-700"><strong>Перспективы развития.</strong> Ваш профессиональный рост — наша общая цель. Мы предоставляем доступ к обучению и помогаем строить карьеру.</span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-700 font-medium">Выбирайте место, где ваш талант будет по‑настоящему оценён!</p>
                                </div>

                                <div>
                                    {vacanciesAllowed ? (
                                        <>
                                            <HHWidget />
                                            <button type="button" onClick={() => setVacanciesAllowed(false)} className="mt-2 text-sm font-medium text-[#146FA8] underline">Отключить виджет hh.ru</button>
                                        </>
                                    ) : (
                                        <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-gray-200 bg-[#f1f4f9] p-6 text-center shadow-md sm:rounded-2xl">
                                            <p className="max-w-md text-sm leading-relaxed text-gray-700">Чтобы показать вакансии здесь, браузер подключится к hh.ru и передаст IP-адрес и сведения о браузере. <Link href="/politika-cookie#vacancies-widget" className="text-[#146FA8] underline">Подробнее</Link></p>
                                            <button type="button" onClick={() => setVacanciesAllowed(true)} className="rounded-xl bg-[#146FA8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f5886]">Показать вакансии hh.ru</button>
                                            <a href="https://hh.ru/employer/2543983" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#146FA8] underline">Перейти на hh.ru</a>
                                        </div>
                                    )}
                                </div>

                                {/* Наши гарантии */}
                                <div className="bg-[#146FA8]/5 border border-[#146FA8]/20 rounded-xl p-4 sm:p-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-[#146FA8]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                        Наши гарантии
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {[
                                            'Оформление по ТК РФ',
                                            'Бесплатные обеды',
                                            'Выплаты 2 раза в месяц',
                                            'ДМС со стоматологией от Ингосстрах',
                                            'Работа в комфортных условиях',
                                            'Охраняемая территория с бесплатной парковкой',
                                            'Оплачиваемый испытательный срок 3 месяца',
                                            'Частичная компенсация проезда',
                                            'Велопарковка',
                                        ].map((item, i) => (
                                            <div key={i} className="flex items-start gap-2">
                                                <svg className="w-4 h-4 text-[#146FA8] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                <span className="text-sm text-gray-700">{item}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Контакты */}
                                <div className="bg-[#14B7E0]/10 border border-[#14B7E0]/30 rounded-xl p-4 sm:p-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-[#14B7E0]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                        Контакты для соискателей
                                    </h3>
                                    <p className="text-gray-700 mb-4">
                                        По вопросам трудоустройства напишите или позвоните нам. Отклик с резюме можно отправить на hh.ru.
                                    </p>
                                    <div className="flex flex-wrap gap-3">
                                        <a href="mailto:career@doclinika.ru" className="px-4 py-2 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">
                                            career@doclinika.ru
                                        </a>
                                        <a href="tel:+78126037428" className="px-4 py-2 bg-[#F28F20] hover:bg-[#e07d10] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">
                                            +7 (812) 603-74-28
                                        </a>
                                    </div>
                                    <p className="mt-4 text-sm text-gray-700">В первом письме достаточно вопроса и ваших контактных данных. <Link href="/politika-obrabotki-personalnyh-dannyh#career" className="font-medium text-[#146FA8] underline">Обработка данных соискателей</Link></p>
                                </div>

                            </div>
                        </div>
                    </article>
                </div>
            </main>

            {/* Footer */}
            <SiteFooter lang={lang} />

            <ScrollToTop />
        </div>
    )
}
