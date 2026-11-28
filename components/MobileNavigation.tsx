'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
    ['/', 'Главная'],
    ['/o-nas', 'О нас'],
    ['/spetsialisty', 'Специалисты'],
    ['/doklinicheskie-issledovaniya', 'Доклинические исследования'],
    ['/farmakologicheskie-issledovaniya', 'Фармакологические исследования'],
    ['/toksikologiya', 'Токсикология'],
    ['/immunogennost-aktivnost', 'Иммуноактивность'],
    ['/gruppa-gistologii-i-patomorfologii', 'Отдел гистологии и патоморфологии'],
    ['/mikrobiologicheskaya-laboratoriya', 'Отдел микробиологии'],
    ['/farmacevticheskaya-razrabotka', 'Фармацевтическая разработка'],
    ['/gruppa-biohimii-i-gematologii', 'Отдел лабораторной диагностики'],
    ['/farmakokinetika', 'Фармакокинетика'],
    ['/laboratornye-zhivotnye', 'Лабораторные животные'],
    ['/obespechenie-kachestva', 'Обеспечение качества'],
    ['/provizorskaya-sluzhba', 'Провизорская служба'],
    ['/innovatsionnaya-deyatelnost', 'Инновационная деятельность'],
    ['/litsenzii-sertifikaty-udostovereniya', 'Лицензии, сертификаты, удостоверения'],
    ['/policy', 'Политики'],
    ['/glavnaya', 'Сведения об образовательной организации'],
    ['/category/news', 'Новости'],
    ['/vakansii', 'Вакансии'],
    ['/kontakty', 'Контакты'],
]

export default function MobileNavigation({ phone, email, highContrast = false }: { phone: string; email: string; highContrast?: boolean }) {
    const [open, setOpen] = useState(false)
    const pathname = usePathname()
    const id = useId()

    useEffect(() => {
        if (!open) return
        const close = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('keydown', close)
        return () => document.removeEventListener('keydown', close)
    }, [open])

    const text = highContrast ? 'text-yellow-300 hover:bg-yellow-900' : 'text-gray-700 hover:bg-[#F28F20]/10 hover:text-[#F28F20]'
    return (
        <>
            <button type="button" aria-label="Меню" aria-expanded={open} aria-controls={id}
                onClick={() => setOpen(!open)} className={`flex h-11 w-11 items-center justify-center rounded-lg transition ${text}`}>
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={open ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
                </svg>
            </button>
            {open && (
                <nav id={id} aria-label="Основная навигация" className={`absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-88px)] overflow-y-auto overscroll-contain border-t p-4 shadow-lg md:hidden ${highContrast ? 'border-yellow-400 bg-black' : 'border-gray-100 bg-white'}`}>
                    <div className="mx-auto max-w-7xl space-y-3">
                        <Link onClick={() => setOpen(false)} href="/zayavka-doklinicheskie" className="block rounded-lg bg-[#F28F20] px-4 py-3 text-center text-sm font-medium text-white hover:bg-[#e07d10]">Заявка на доклинические исследования</Link>
                        <Link onClick={() => setOpen(false)} href="/zayavka-nir" className="block rounded-lg bg-[#14B7E0] px-4 py-3 text-center text-sm font-medium text-white hover:bg-[#0ea5cc]">Заявка на фармразработку</Link>
                        <div className={`border-t pt-3 ${highContrast ? 'border-yellow-400' : 'border-gray-100'}`}>
                            {links.map(([href, title]) => (
                                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? 'page' : undefined}
                                    className={`block rounded-lg px-4 py-3 text-sm transition ${pathname === href ? (highContrast ? 'bg-yellow-900 font-semibold text-yellow-300' : 'bg-[#F28F20]/10 font-semibold text-[#F28F20]') : text}`}>
                                    {title}
                                </Link>
                            ))}
                        </div>
                        <div className={`space-y-2 break-words border-t px-4 pt-3 ${highContrast ? 'border-yellow-400 text-yellow-300' : 'border-gray-100 text-gray-700'}`}>
                            <a className="block py-2 font-medium" href={`tel:${phone}`}>{phone}</a>
                            <a className="block py-2 text-sm" href={`mailto:${email}`}>{email}</a>
                        </div>
                    </div>
                </nav>
            )}
        </>
    )
}
