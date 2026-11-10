'use client'

import { useState } from 'react'
import ScrollToTop from '@/components/ScrollToTop'
import { translations, Language } from '@/translations/translations'
import Link from 'next/link'
import SiteFooter from '@/components/SiteFooter'
import ResearchServiceCard from '@/components/ResearchServiceCard'

const links = [undefined, '/toksikologiya/toksichnost-pri-mnogokratnom-vvedenii', '/toksikologiya/mestnaya-perenosimost', '/toksikologiya/genotoksichnost', '/toksikologiya/kantserogennost', '/toksikologiya/reproduktivnaya-toksichnost', '/toksikologiya/immunotoksichnost-antigennost']
const colors = ['#F28F20', '#14B7E0', '#146FA8']
const items = ["Токсичность при однократном введении","Токсичность при повторных введениях","Местная переносимость","Генотоксичность","Канцерогенность","Репродуктивная токсичность","Антигенность, иммунотоксичность"]
const descriptions = [
    'Оценка токсических эффектов после однократного введения: характера, выраженности и обратимости изменений в организме.',
    'Изучение токсических эффектов при многократном введении, выявление органов-мишеней и оценка зависимости изменений от дозы и длительности воздействия.',
    'Оценка воздействия препарата на ткани в месте введения или нанесения, включая признаки раздражения и повреждения.',
    'Изучение способности вещества вызывать повреждения генетического материала, генные мутации и хромосомные нарушения.',
    'Оценка способности вещества вызывать развитие опухолей при длительном воздействии.',
    'Изучение влияния на фертильность, течение беременности, эмбриофетальное и постнатальное развитие потомства.',
    'Оценка способности препарата вызывать специфический иммунный ответ и нежелательные изменения функций иммунной системы.',
]
                                            const icons = [
                                                'M12 3v9m-4-5 4-4 4 4M5 14a7 7 0 0014 0',
                                                'M4 10a8 8 0 0113.66-5.66L20 7m0-4v4h-4M20 14a8 8 0 01-13.66 5.66L4 17m0 4v-4h4',
                                                'M12 3 4 7v5c0 5 8 9 8 9s8-4 8-9V7l-8-4zm-3 9 2 2 4-4',
                                                'M8 3c0 8 8 10 8 18M16 3c0 8-8 10-8 18M9 6h6M9 18h6M10 10h4M10 14h4',
                                                'M12 8v8m-4-4h8M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
                                                'M12 21s-9-5.5-9-12a5 5 0 019-3 5 5 0 019 3c0 6.5-9 12-9 12z',
                                                'M12 3 4 7v5c0 5 8 9 8 9s8-4 8-9V7l-8-4zm0 5v8m-4-4h8',
                                            ]

export default function ToxicologyContent() {
    const lang: Language = 'ru'
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const t = translations[lang]

    return (
        <div className="min-h-screen bg-white">


            {/* Header — как на других страницах */}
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
                                <Link href="/zayavka-nir" className="px-4 py-2 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap shadow-md hover:shadow-lg">Заявка на НИР</Link>
                            </div>
                            
                            <div className="text-right">
                                <a href={`tel:${t.phone}`} className="block text-sm font-semibold text-gray-900 hover:text-[#F28F20] transition">{t.phone}</a>
                                <a href={`mailto:${t.email}`} className="block text-xs text-gray-500 hover:text-[#F28F20] transition">{t.email}</a>
                            </div>
                        </div>
                        <div className="flex md:hidden items-center gap-2">
                            
                            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-gray-700 hover:bg-[#F28F20]/10 rounded-lg transition" aria-label="Меню">
                                {mobileMenuOpen ? <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>}
                            </button>
                        </div>
                    </div>
                </div>
                {mobileMenuOpen && (
                    <div className="md:hidden bg-white border-t border-gray-100 shadow-lg max-h-[70vh] overflow-y-auto">
                        <div className="px-4 py-4 space-y-3">
                            <Link href="/zayavka-doklinicheskie" className="block w-full px-4 py-3 bg-[#F28F20] hover:bg-[#e07d10] text-white text-center font-medium rounded-lg transition-all">Заявка на доклинические исследования</Link>
                            <Link href="/zayavka-nir" className="block w-full px-4 py-3 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white text-center font-medium rounded-lg transition-all">Заявка на НИР</Link>
                        </div>
                    </div>
                )}
            </header>

            {/* Breadcrumbs */}
            <div className="bg-white border-b border-[#F28F20]/20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    <nav className="flex items-center text-sm text-gray-500">
                        <Link href="/" className="hover:text-[#F28F20] transition">Главная</Link>
                        <svg className="w-4 h-4 mx-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        <Link href="/doklinicheskie-issledovaniya" className="hover:text-[#F28F20] transition">Доклинические исследования</Link><span className="mx-2 text-gray-400" aria-hidden="true">/</span><span className="text-gray-900 font-medium">Токсикология</span>
                    </nav>
                </div>
            </div>

            {/* Hero */}
            <section className="pt-8 sm:pt-12 pb-2 text-center">
                <div className="max-w-4xl mx-auto px-4">
                    <Link href="/doklinicheskie-issledovaniya" className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-sm text-gray-500 hover:text-[#F28F20] hover:border-[#F28F20]/40 transition-all mb-6">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        К доклиническим исследованиям
                    </Link>
                    <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight">Токсикология</h1>
                    <p className="mt-4 text-gray-500 text-base sm:text-lg max-w-xl mx-auto">Направления токсикологических исследований</p>
                </div>
            </section>

            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                    {items.map((item, index) => (
                        <ResearchServiceCard key={item} title={item} description={descriptions[index]} icon={icons[index]} color={colors[index % colors.length]} href={links[index]} />
                    ))}
                </div>
            </section>
            {/* CTA */}
            <section className="max-w-3xl mx-auto px-4 pb-16 sm:pb-24">
                <div className="bg-gradient-to-r from-[#F28F20]/10 to-[#14B7E0]/10 rounded-xl p-6 text-center">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Готовы начать исследование?</h3>
                    <p className="text-sm text-gray-600 mb-4">Оставьте заявку и наши специалисты свяжутся с вами</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Link href="/zayavka-doklinicheskie" className="px-6 py-3 bg-[#F28F20] hover:bg-[#e07d10] text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg text-sm">Заявка на доклинические исследования</Link>
                        <Link href="/zayavka-nir" className="px-6 py-3 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg text-sm">Заявка на НИР</Link>
                    </div>
                </div>
            </section>

            {/* Footer — как на других страницах */}
            <SiteFooter lang={lang} />

            <ScrollToTop />
        </div>
    )
}

