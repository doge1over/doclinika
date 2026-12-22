'use client'

import MobileNavigation from '@/components/MobileNavigation'
import { useState } from 'react'
import ScrollToTop from '@/components/ScrollToTop'
import { translations, Language } from '@/translations/translations'
import Link from 'next/link'
import SiteFooter from '@/components/SiteFooter'
import { EnableAccessibilityButton } from '@/components/AccessibilityBar'
import { EducationContentProvider, EducationDocumentLink, EducationProgramPrices, EducationText } from '@/components/EducationContentBridge'

const menuItems = [
    { href: '/o-nas', title: 'О нас' },
    { href: '/vakansii', title: 'Вакансии' },
    { href: '/doklinicheskie-issledovaniya', title: 'Доклинические исследования' },
    { href: '/farmakologicheskie-issledovaniya', title: 'Фармакологические исследования' },
    { href: '/toksikologiya', title: 'Токсикология' },
    { href: '/immunogennost-aktivnost', title: 'Иммуноактивность' },
    { href: '/gruppa-gistologii-i-patomorfologii', title: 'Отдел гистологии и патоморфологии' },
    { href: '/mikrobiologicheskaya-laboratoriya', title: 'Лаборатория микробиологии' },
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
    { href: '/glavnaya', title: 'Сведения об образовательной организации', active: true },
    { href: '/category/news', title: 'Новости' },
    { href: '/kontakty', title: 'Контакты' },
]

export default function Glavnaya() {
    const lang: Language = 'ru'
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const t = translations[lang]

    return (
        <EducationContentProvider page="center">
        <div className="min-h-screen bg-white">

            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl border-b shadow-sm bg-white/95 border-[#F28F20]/20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-3">
                    <div className="flex justify-between items-center h-14 sm:h-16">
                        <Link href="/" className="flex items-center gap-2 sm:gap-4 h-full">
                            <img src="/logo/logo-vector.png" alt="АО НПО «ДОМ ФАРМАЦИИ»" className="h-10 sm:h-12 w-auto object-contain" />
                            <div className="hidden md:flex border-l-2 pl-4 h-12 items-center border-[#F28F20]/30">
                                <h1 className="text-xl font-bold leading-tight text-gray-900">НПО «ДОМ ФАРМАЦИИ»</h1>
                            </div>
                        </Link>
                        <div className="hidden md:flex items-center gap-4">
                            <div className="hidden lg:flex items-center gap-3">
                                <Link href="/zayavka-doklinicheskie" className="px-4 py-2 bg-[#F28F20] hover:bg-[#e07d10] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">Заявка на доклинические исследования</Link>
                                <Link href="/zayavka-nir" className="px-4 py-2 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">Заявка на фармразработку</Link>
                            </div>
                            
                            <div className="text-right">
                                <a href={`tel:${t.phone}`} className="block text-sm font-semibold transition text-gray-900 hover:text-[#F28F20]">{t.phone}</a>
                                <a href={`mailto:${t.email}`} className="block text-xs transition text-gray-500 hover:text-[#F28F20]">{t.email}</a>
                            </div>
                        </div>
                        <div className="flex md:hidden items-center gap-2">
                            
                            <MobileNavigation phone={t.phone} email={t.email} />
                        </div>
                    </div>
                </div>
                
            </header>

            {/* Breadcrumbs */}
            <div className="border-b bg-white border-[#F28F20]/20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    <nav className="flex items-center text-sm text-gray-500">
                        <Link href="/" className="transition hover:text-[#F28F20]">Главная</Link>
                        <svg className="w-4 h-4 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        <span className="font-medium text-gray-900">Сведения об образовательной организации</span>
                    </nav>
                </div>
            </div>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">

                    {/* Mobile Sidebar Toggle */}
                    <div className="lg:hidden">
                        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="w-full flex items-center justify-between px-4 py-3 rounded-xl shadow-md border bg-white border-gray-200">
                            <span className="font-semibold">Меню раздела</span>
                            <svg className={`w-5 h-5 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        {sidebarOpen && (
                            <div className="mt-3 rounded-xl shadow-md border overflow-hidden bg-white border-gray-200">
                                <nav className="py-2">
                                    {menuItems.map((item, index) => (
                                        item.external ? (
                                            <a key={index} href={item.href} target="_blank" rel="noopener noreferrer" className="block px-4 py-2.5 text-sm transition text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20]">{item.title}</a>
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
                        <div className="sticky top-24 rounded-2xl shadow-lg border overflow-hidden bg-white border-gray-200">
                            <div className="px-5 py-4" style={{ background: 'linear-gradient(to right, #F28F20, #e07d10)' }}>
                                <h3 className="text-white font-bold">Меню</h3>
                            </div>
                            <nav className="py-2 max-h-[calc(100vh-200px)] overflow-y-auto">
                                {menuItems.map((item, index) => (
                                    item.external ? (
                                        <a key={index} href={item.href} target="_blank" rel="noopener noreferrer" className="block px-5 py-2.5 text-sm transition text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20]">{item.title}</a>
                                    ) : (
                                        <Link key={index} href={item.href} className={`block px-5 py-2.5 text-sm transition ${item.active ? 'bg-[#F28F20]/10 text-[#F28F20] font-medium border-l-4 border-[#F28F20]' : 'text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20]'}`}>{item.title}</Link>
                                    )
                                ))}
                            </nav>
                        </div>
                    </aside>

                    {/* Content */}
                    <article className="flex-1 min-w-0">
                        <div className="rounded-2xl shadow-lg border overflow-hidden bg-white border-gray-200">
                            {/* Header */}
                            <div className="px-6 sm:px-8 py-6 sm:py-8" style={{ background: 'linear-gradient(to right, #F28F20, #e07d10)' }}>
                                <h1 className="text-2xl sm:text-3xl font-bold text-white">Сведения об образовательной организации</h1>
                            </div>

                            {/* Content */}
                            <div className="px-6 sm:px-8 py-6 sm:py-8 space-y-8">

                                {/* Приветствие */}
                                <div data-education-program="intro" className="text-center space-y-2">
                                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900"><EducationText originalId="education-greeting" label="Приветствие">Уважаемые коллеги!</EducationText></h2>
                                    <p className="text-lg text-gray-700"><EducationText originalId="education-introduction" label="Вводный текст">Предлагаем Вам <strong className="text-[#F28F20]">программы</strong> для обучения:</EducationText></p>
                                </div>

                                {/* Программы */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">

                                    {/* Программа [id] */}
                                    <div data-education-program="0" className="group relative rounded-2xl p-5 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden border bg-white border-gray-100 hover:border-[#F28F20]">
                                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#F28F20] to-[#e07d10] transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#F28F20]/10">
                                                <svg className="w-6 h-6 text-[#F28F20]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <EducationDocumentLink originalUrl="https://doclinika.ru/wp-content/uploads/2026/01/Programma_perepodgotovka-dlya-sajta-2026.pdf" target="_blank" rel="noopener noreferrer" className="font-bold hover:text-[#F28F20] transition-colors text-gray-900">
                                                        Программа профессиональной переподготовки
                                                    </EducationDocumentLink>
                                                    <span className="text-xs font-bold ml-2 flex-shrink-0 text-[#F28F20]"><EducationText originalId="education-hours-0" label="Длительность программы 1">540 ч.</EducationText></span>
                                                </div>
                                                <p className="text-sm leading-relaxed text-gray-600"><EducationText originalId="education-description-0" label="Описание программы 1">«Токсикология и фармакология для специалиста в области надлежащей лабораторной практики (GLP)»</EducationText></p>
                                                <EducationDocumentLink originalUrl="https://doclinika.ru/wp-content/uploads/2024/03/Dogovor-oferta-perepodgotovka-2024-s-EP.pdf" target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sm font-semibold text-[#F28F20] hover:underline">
                                                    ДОГОВОР-ОФЕРТА →
                                                </EducationDocumentLink>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Программа 2 */}
                                    <div data-education-program="1" className="group relative rounded-2xl p-5 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden border bg-white border-gray-100 hover:border-[#14B7E0]">
                                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#14B7E0] to-[#0ea5cc] transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#14B7E0]/10">
                                                <svg className="w-6 h-6 text-[#14B7E0]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <EducationDocumentLink originalUrl="https://doclinika.ru/wp-content/uploads/2025/12/Programma-Specialist-dlya-sajta-2026.pdf" target="_blank" rel="noopener noreferrer" className="font-bold hover:text-[#14B7E0] transition-colors text-gray-900">
                                                        Программа повышения квалификации
                                                    </EducationDocumentLink>
                                                    <span className="text-xs font-bold ml-2 flex-shrink-0 text-[#14B7E0]"><EducationText originalId="education-hours-1" label="Длительность программы 2">122 ч.</EducationText></span>
                                                </div>
                                                <p className="text-sm leading-relaxed text-gray-600"><EducationText originalId="education-description-1" label="Описание программы 2">«Специалист в области исследований лекарственных средств в соответствии с надлежащей лабораторной практикой (GLP)»</EducationText></p>
                                                <EducationDocumentLink originalUrl="https://doclinika.ru/wp-content/uploads/2024/03/Dogovor-oferta-kurs-soglasovannyj.pdf" target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sm font-semibold text-[#14B7E0] hover:underline">
                                                    ДОГОВОР-ОФЕРТА →
                                                </EducationDocumentLink>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Программа 3 */}
                                    <div data-education-program="2" className="group relative rounded-2xl p-5 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden border bg-white border-gray-100 hover:border-[#146FA8]">
                                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#146FA8] to-[#0d5a8a] transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-blue-900/10">
                                                <svg className="w-6 h-6 text-[#146FA8]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <EducationDocumentLink originalUrl="https://doclinika.ru/wp-content/uploads/2025/12/Programma-Auditor-dlya-sajta.pdf" target="_blank" rel="noopener noreferrer" className="font-bold hover:text-[#146FA8] transition-colors text-gray-900">
                                                        Программа повышения квалификации
                                                    </EducationDocumentLink>
                                                    <span className="text-xs font-bold ml-2 flex-shrink-0 text-[#146FA8]"><EducationText originalId="education-hours-2" label="Длительность программы 3">42 ч.</EducationText></span>
                                                </div>
                                                <p className="text-sm leading-relaxed text-gray-600"><EducationText originalId="education-description-2" label="Описание программы 3">«Аудитор системы менеджмента качества в области надлежащей лабораторной практики (GLP)»</EducationText></p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Программа 4 */}
                                    <div data-education-program="3" className="group relative rounded-2xl p-5 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden border bg-white border-gray-100 hover:border-[#F28F20]">
                                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#F28F20] to-[#e07d10] transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#F28F20]/10">
                                                <svg className="w-6 h-6 text-[#F28F20]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <EducationDocumentLink originalUrl="https://doclinika.ru/wp-content/uploads/2025/12/Programma-ARRIVE-dlya-sajta-2026.pdf" target="_blank" rel="noopener noreferrer" className="font-bold hover:text-[#F28F20] transition-colors text-gray-900">
                                                        Программа повышения квалификации
                                                    </EducationDocumentLink>
                                                    <span className="text-xs font-bold ml-2 flex-shrink-0 text-[#F28F20]"><EducationText originalId="education-hours-3" label="Длительность программы 4">28 ч.</EducationText></span>
                                                </div>
                                                <p className="text-sm leading-relaxed text-gray-600"><EducationText originalId="education-description-3" label="Описание программы 4">«Дизайн эксперимента в соответствии с принципами ARRIVE»</EducationText></p>
                                            </div>
                                        </div>
                                    </div>

                                </div>

                                {/* Ссылки */}
                                <div className="rounded-xl p-6 text-center space-y-3 bg-gray-50">
                                    <Link href="/glavnaya/svedeniya-ob-obrazovatelnoj-organizacii" className="block text-lg font-medium text-[#F28F20] hover:underline">
                                        Сведения об образовательной организации
                                    </Link>
                                    <Link href="/glavnaya/kontakty" className="block text-lg font-medium text-[#14B7E0] hover:underline">
                                        Контакты
                                    </Link>
                                </div>
                                <EducationProgramPrices />
                                <p className="rounded-xl bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">Перед отправкой документов на зачисление уточните их перечень и способ передачи у Учебного центра. Для первого обращения достаточно имени, контакта для ответа и вашего вопроса. <Link href="/politika-obrabotki-personalnyh-dannyh#education" className="font-medium text-[#146FA8] underline">Обработка данных при обращении по обучению</Link></p>

                                <div className="border-t border-gray-200 pt-6">
                                    <EnableAccessibilityButton />
                                    {/* Логотипы */}
                                    <div className="flex items-center gap-6 mt-6">
                                        <a href="http://www.obrnadzor.gov.ru/ru/" target="_blank" rel="noopener noreferrer" className="opacity-70 hover:opacity-100 transition">
                                            <img src="https://doclinika.ru/wp-content/uploads/2020/10/Emblem_of_Rosobrnadzor.png" alt="Рособрнадзор" className="h-16 w-auto" />
                                        </a>
                                        <a href="https://minobrnauki.gov.ru/" target="_blank" rel="noopener noreferrer" className="opacity-70 hover:opacity-100 transition">
                                            <img src="https://doclinika.ru/wp-content/uploads/2020/10/Ikonka_Gerb_Polnocvetnoe_vosproizvedenie-973x1024.jpg" alt="Минобрнауки" className="h-16 w-auto" />
                                        </a>
                                    </div>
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
        </EducationContentProvider>
    )
}
