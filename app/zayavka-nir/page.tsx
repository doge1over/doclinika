'use client'

import MobileNavigation from '@/components/MobileNavigation'
import { useState, type ChangeEventHandler } from 'react'
import ScrollToTop from '@/components/ScrollToTop'
import { translations, Language } from '@/translations/translations'
import Link from 'next/link'
import SiteFooter from '@/components/SiteFooter'

const YesNoRadio = ({ name, label, value, onChange }: { name: string; label: string; value: string; onChange: ChangeEventHandler<HTMLInputElement> }) => (
    <div role="radiogroup" aria-labelledby={name + "-label"} className="flex flex-wrap items-center justify-between gap-2 p-4 bg-gray-50 rounded-lg hover:bg-[#14B7E0]/10 transition">
        <span id={name + "-label"} className="text-gray-700 flex-1 min-w-0">{label}</span>
        <div className="flex gap-4 flex-shrink-0">
            <label className="flex items-center gap-2 cursor-pointer">
                <input
                    type="radio"
                    name={name}
                    value="yes"
                    checked={value === 'yes'}
                    onChange={onChange}
                    className="w-4 h-4 text-[#14B7E0] focus:ring-[#14B7E0] focus:ring-offset-0"
                />
                <span className="text-gray-700">Да</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
                <input
                    type="radio"
                    name={name}
                    value="no"
                    checked={value === 'no'}
                    onChange={onChange}
                    className="w-4 h-4 text-[#14B7E0] focus:ring-[#14B7E0] focus:ring-offset-0"
                />
                <span className="text-gray-700">Нет</span>
            </label>
        </div>
    </div>
)

export default function ZayavkaNIR() {
    const lang: Language = 'ru'
    const t = translations[lang]

    const [formData, setFormData] = useState({
        // Информация о Спонсоре
        organizationName: '',
        organizationAddress: '',
        contactPerson: '',
        contactEmail: '',
        contactPhone: '',
        applicationDate: '',

        // Информация о препарате
        drugType: '',
        dosageForm: '',
        dosage: '',
        primaryPackaging: '',
        activeSubstance: '',
        chemicalStructure: '',
        quantitativeAnalysisMethods: '',
        physicochemicalProperties: '',
        pharmacologicalGroup: '',
        storageConditions: '',
        stabilityInfo: '',
        technologyStage: '',
        productionSite: '',
        productionEquipment: '',
        pilotBatchEquipment: '',

        // Объем работ
        literatureAnalysis: '',
        patentSearch: '',
        stressTestStability: '',
        biopharmaceuticalSolubility: '',
        compatibilityStudy: '',
        methodValidation: '',
        formulationDevelopment: '',
        documentationPreparation: '',
        labSamplesProduction: '',
        stabilitySamples: '',
        technologyTransfer: '',

        // Предоставляемые материалы
        apiProvided: '',
        apiCertificate: '',
        apiDocumentation: '',
        apiStandardGSO: '',
        apiStandardForeign: '',
        apiStandardOther: '',
        impurityStandardGSO: '',
        impurityStandardForeign: '',
        impurityStandardOther: '',
        excipients: '',
        primaryPackagingProvided: '',
        referenceProduct: '',
        consent: false,
        website: '',
    })

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target
        const nextValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
        setFormData(prev => ({ ...prev, [name]: nextValue }))
    }

    const [submitting, setSubmitting] = useState(false)
    const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setSubmitStatus('idle')
        try {
            const labelMap: Record<string, string> = {
                organizationName: 'Название организации',
                organizationAddress: 'Адрес организации',
                contactPerson: 'ФИО контактного лица',
                contactEmail: 'Электронная почта',
                contactPhone: 'Телефон',
                applicationDate: 'Дата заявки',
                drugType: 'Тип препарата',
                dosageForm: 'Лекарственная форма',
                dosage: 'Дозировка',
                primaryPackaging: 'Первичная упаковка',
                activeSubstance: 'Действующее вещество',
                chemicalStructure: 'Химическая структура',
                quantitativeAnalysisMethods: 'Методы количественного анализа',
                physicochemicalProperties: 'Физико-химические свойства',
                pharmacologicalGroup: 'Фармакологическая группа',
                storageConditions: 'Условия хранения',
                stabilityInfo: 'Информация о стабильности',
                technologyStage: 'Стадия технологии',
                productionSite: 'Производственная площадка',
                productionEquipment: 'Оборудование производства',
                pilotBatchEquipment: 'Оборудование опытных партий',
                literatureAnalysis: 'Анализ литературных данных',
                patentSearch: 'Патентный поиск',
                stressTestStability: 'Стабильность в стресс-тестах',
                biopharmaceuticalSolubility: 'Биофарм. растворимость',
                compatibilityStudy: 'Совместимость АФС',
                methodValidation: 'Разработка и валидация методик',
                formulationDevelopment: 'Разработка состава',
                documentationPreparation: 'Подготовка НД',
                labSamplesProduction: 'Наработка лаб. образцов',
                stabilitySamples: 'Изучение стабильности образцов',
                technologyTransfer: 'Трансфер технологии',
                apiProvided: 'АФС предоставляется',
                apiCertificate: 'Аналитический паспорт АФС',
                apiDocumentation: 'Нормативная документация АФС',
                apiStandardGSO: 'Стандарт АФС: ГСО',
                apiStandardForeign: 'Стандарт АФС: зарубежные ФП',
                apiStandardOther: 'Стандарт АФС: иная квалификация',
                impurityStandardGSO: 'Стандарт примесей: ГСО',
                impurityStandardForeign: 'Стандарт примесей: зарубежные ФП',
                impurityStandardOther: 'Стандарт примесей: иная квалификация',
                excipients: 'Вспомогательные вещества',
                primaryPackagingProvided: 'Первичная упаковка предоставляется',
                referenceProduct: 'Образцы референтного объекта',
            }
            const labeledData = Object.fromEntries(
                Object.entries(formData).filter(([k]) => k !== 'consent' && k !== 'website').map(([k, v]) => [labelMap[k] || k, v])
            )
            const res = await fetch('/api/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ formType: 'nir', data: labeledData, website: formData.website, consent: formData.consent, consentVersion: '2026-09-07', privacyVersion: '2026-09-07' }),
            })
            if (res.ok) {
                setSubmitStatus('success')
            } else {
                setSubmitStatus('error')
            }
        } catch {
            setSubmitStatus('error')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-white">
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-[#F28F20]/20 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-3">
                    <div className="flex justify-between items-center h-14 sm:h-16">
                        <Link href="/" className="flex items-center gap-2 sm:gap-4 h-full">
                            <img src="/logo/logo-vector.png" alt="АО НПО «ДОМ ФАРМАЦИИ»" className="h-10 sm:h-12 w-auto object-contain" />
                            <div className="hidden md:flex border-l-2 border-gray-300 pl-4 h-12 items-center">
                                <h1 className="text-xl font-bold text-gray-900 leading-tight">НПО «ДОМ ФАРМАЦИИ»</h1>
                            </div>
                        </Link>
                        <div className="hidden md:flex items-center gap-4">
                            <div className="hidden lg:flex items-center gap-3">
                                <Link href="/zayavka-doklinicheskie" className="px-4 py-2 bg-[#F28F20] hover:bg-[#e07d10] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap">Заявка на доклинические исследования</Link>
                                <Link href="/zayavka-nir" className="px-4 py-2 bg-[#14B7E0] hover:bg-[#0ea5cc] text-white text-sm font-medium rounded-lg transition-all whitespace-nowrap">Заявка на фармразработку</Link>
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
                        <span className="text-gray-900 font-medium">Заявка на фармразработку</span>
                    </nav>
                </div>
            </div>

            <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                    <div className="px-6 sm:px-8 py-6 sm:py-8" style={{ background: 'linear-gradient(to right, #14B7E0, #0ea5cc)' }}>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Заявка на фармразработку</h1>
                        <p className="text-white/80 text-sm">Сертификат на соответствие ГОСТ 33044-2014 № 19.0291.026 • Система менеджмента сертифицирована с 2016 г.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="application-form px-6 sm:px-8 py-6 sm:py-8 space-y-8">

                        <section>
                            <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b-2 border-[#14B7E0]">Информация о Спонсоре исследования</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <label htmlFor="organizationName" className="block text-sm font-medium text-gray-700 mb-1">Название организации *</label>
                                    <input id="organizationName" type="text" name="organizationName" value={formData.organizationName} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                </div>
                                <div className="md:col-span-2">
                                    <label htmlFor="organizationAddress" className="block text-sm font-medium text-gray-700 mb-1">Адрес организации *</label>
                                    <input id="organizationAddress" type="text" name="organizationAddress" value={formData.organizationAddress} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                </div>
                                <div>
                                    <label htmlFor="contactPerson" className="block text-sm font-medium text-gray-700 mb-1">ФИО контактного лица *</label>
                                    <input id="contactPerson" type="text" name="contactPerson" value={formData.contactPerson} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                </div>
                                <div>
                                    <label htmlFor="contactEmail" className="block text-sm font-medium text-gray-700 mb-1">Электронная почта *</label>
                                    <input id="contactEmail" type="email" name="contactEmail" value={formData.contactEmail} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                </div>
                                <div>
                                    <label htmlFor="contactPhone" className="block text-sm font-medium text-gray-700 mb-1">Телефон *</label>
                                    <input id="contactPhone" type="tel" name="contactPhone" value={formData.contactPhone} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                </div>
                                <div>
                                    <label htmlFor="applicationDate" className="block text-sm font-medium text-gray-700 mb-1">Дата оформления заявки</label>
                                    <input id="applicationDate" type="date" name="applicationDate" value={formData.applicationDate} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b-2 border-[#14B7E0]">1. Информация о планируемом к разработке препарате</h2>

                            <div className="space-y-4">
                                <div>
                                    <label htmlFor="drugType" className="block text-sm font-medium text-gray-700 mb-1">Какой препарат планируется к разработке *</label>
                                    <select id="drugType" name="drugType" value={formData.drugType} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition">
                                        <option value="">Выберите из списка...</option>
                                        <option value="original">Оригинальный препарат</option>
                                        <option value="generic">Воспроизведенный препарат</option>
                                        <option value="newDosageForm">Новая лекарственная форма</option>
                                        <option value="newDosage">Новая дозировка</option>
                                        <option value="other">Другое</option>
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="dosageForm" className="block text-sm font-medium text-gray-700 mb-1">Планируемая лекарственная форма(ы) препарата</label>
                                        <input id="dosageForm" type="text" name="dosageForm" value={formData.dosageForm} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                    </div>
                                    <div>
                                        <label htmlFor="dosage" className="block text-sm font-medium text-gray-700 mb-1">Планируемая дозировка(и) препарата</label>
                                        <input id="dosage" type="text" name="dosage" value={formData.dosage} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label htmlFor="primaryPackaging" className="block text-sm font-medium text-gray-700 mb-1">Планируемая первичная упаковка</label>
                                        <input id="primaryPackaging" type="text" name="primaryPackaging" value={formData.primaryPackaging} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition" />
                                    </div>
                                </div>

                                <div className="bg-[#14B7E0]/10 rounded-xl p-4 mt-6">
                                    <h3 className="text-lg font-semibold text-[#14B7E0] mb-4">Информация об активной фармацевтической субстанции</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="activeSubstance" className="block text-sm font-medium text-gray-700 mb-1">Действующее вещество(а)</label>
                                            <input id="activeSubstance" type="text" name="activeSubstance" value={formData.activeSubstance} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white" />
                                        </div>
                                        <div>
                                            <label htmlFor="pharmacologicalGroup" className="block text-sm font-medium text-gray-700 mb-1">Фармакологическая группа</label>
                                            <input id="pharmacologicalGroup" type="text" name="pharmacologicalGroup" value={formData.pharmacologicalGroup} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white" />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label htmlFor="chemicalStructure" className="block text-sm font-medium text-gray-700 mb-1">Химическая группа, химическая структура, формула(ы)</label>
                                            <textarea id="chemicalStructure" name="chemicalStructure" value={formData.chemicalStructure} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white"></textarea>
                                        </div>
                                        <div>
                                            <label htmlFor="quantitativeAnalysisMethods" className="block text-sm font-medium text-gray-700 mb-1">Методы количественного анализа</label>
                                            <input id="quantitativeAnalysisMethods" type="text" name="quantitativeAnalysisMethods" value={formData.quantitativeAnalysisMethods} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white" />
                                        </div>
                                        <div>
                                            <label htmlFor="physicochemicalProperties" className="block text-sm font-medium text-gray-700 mb-1">Физико-химические свойства</label>
                                            <input id="physicochemicalProperties" type="text" name="physicochemicalProperties" value={formData.physicochemicalProperties} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white" />
                                        </div>
                                        <div>
                                            <label htmlFor="storageConditions" className="block text-sm font-medium text-gray-700 mb-1">Условия хранения</label>
                                            <input id="storageConditions" type="text" name="storageConditions" value={formData.storageConditions} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white" />
                                        </div>
                                        <div>
                                            <label htmlFor="stabilityInfo" className="block text-sm font-medium text-gray-700 mb-1">Информация о стабильности</label>
                                            <input id="stabilityInfo" type="text" name="stabilityInfo" value={formData.stabilityInfo} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white" />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label htmlFor="technologyStage" className="block text-sm font-medium text-gray-700 mb-1">Стадия отработки технологии получения субстанции</label>
                                            <select id="technologyStage" name="technologyStage" value={formData.technologyStage} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14B7E0] focus:border-[#14B7E0] transition bg-white">
                                                <option value="">Выберите...</option>
                                                <option value="intermediate">Промежуточная</option>
                                                <option value="final">Окончательная</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-[#F28F20]/10 rounded-xl p-4 mt-6">
                                    <h3 className="text-lg font-semibold text-[#F28F20] mb-4">Информация о планируемом производстве препарата</h3>
                                    <div className="space-y-4">
                                        <div>
                                            <label htmlFor="productionSite" className="block text-sm font-medium text-gray-700 mb-1">Производственная площадка</label>
                                            <input id="productionSite" type="text" name="productionSite" value={formData.productionSite} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F28F20] focus:border-[#F28F20] transition bg-white" />
                                        </div>
                                        <div>
                                            <label htmlFor="productionEquipment" className="block text-sm font-medium text-gray-700 mb-1">Оборудование, планируемое для производства препарата</label>
                                            <textarea id="productionEquipment" name="productionEquipment" value={formData.productionEquipment} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F28F20] focus:border-[#F28F20] transition bg-white"></textarea>
                                        </div>
                                        <div>
                                            <label htmlFor="pilotBatchEquipment" className="block text-sm font-medium text-gray-700 mb-1">Оборудование для наработки опытных партий препарата на производстве с небольшими мощностями</label>
                                            <textarea id="pilotBatchEquipment" name="pilotBatchEquipment" value={formData.pilotBatchEquipment} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F28F20] focus:border-[#F28F20] transition bg-white"></textarea>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b-2 border-[#14B7E0]">2. Информация о требуемом объеме работ по фармацевтической разработке</h2>

                            <div className="space-y-3">
                                <div className="bg-gray-100 rounded-xl p-4">
                                    <h3 className="text-md font-semibold text-gray-800 mb-3">Информационная проработка по теме фармацевтической разработки:</h3>
                                    <div className="space-y-2">
                                        <YesNoRadio name="literatureAnalysis" label="Анализ литературных данных (глубина литературной проработки 10 лет) по научным базам: PubMed, eLIBRARY, CyberLeninka, ClinicalTrials, Scopus" value={formData.literatureAnalysis} onChange={handleInputChange} />
                                        <YesNoRadio name="patentSearch" label="Патентный поиск по базам: Espacenet, USPTO, EAPATIS, ФИПС, WIPO" value={formData.patentSearch} onChange={handleInputChange} />
                                    </div>
                                </div>

                                <YesNoRadio name="stressTestStability" label="Изучение стабильности активной фармацевтической субстанции в условиях стресс-тестов" value={formData.stressTestStability} onChange={handleInputChange} />
                                <YesNoRadio name="biopharmaceuticalSolubility" label="Изучение биофармацевтической растворимости" value={formData.biopharmaceuticalSolubility} onChange={handleInputChange} />
                                <YesNoRadio name="compatibilityStudy" label="Изучение совместимости активной фармацевтической субстанции в составе комбинаций со вспомогательными веществами" value={formData.compatibilityStudy} onChange={handleInputChange} />
                                <YesNoRadio name="methodValidation" label="Разработка и валидация методик стандартизации готовой лекарственной формы" value={formData.methodValidation} onChange={handleInputChange} />
                                <YesNoRadio name="formulationDevelopment" label="Разработка состава и лабораторной технологии получения лекарственной формы" value={formData.formulationDevelopment} onChange={handleInputChange} />
                                <YesNoRadio name="documentationPreparation" label="Подготовка нормативной документации (проект нормативной документации + пояснительная записка)" value={formData.documentationPreparation} onChange={handleInputChange} />
                                <YesNoRadio name="labSamplesProduction" label="Наработка лабораторных образцов лекарственной формы для исследований стабильности" value={formData.labSamplesProduction} onChange={handleInputChange} />
                                <YesNoRadio name="stabilitySamples" label="Изучение стабильности лабораторных образцов лекарственной формы в первичной упаковке" value={formData.stabilitySamples} onChange={handleInputChange} />
                                <YesNoRadio name="technologyTransfer" label="Трансфер технологии и аналитических методик" value={formData.technologyTransfer} onChange={handleInputChange} />
                            </div>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b-2 border-[#14B7E0]">3. Для выполнения исследования будут предоставлены</h2>
                            <p className="text-sm text-gray-300 mb-4">Отметьте позиции, которые будут Вами предоставлены до начала исследования</p>

                            <div className="space-y-3">
                                <YesNoRadio name="apiProvided" label="Активная фармацевтическая субстанция в необходимом для проведения исследований количестве (расчет-обоснование будет предоставлен)" value={formData.apiProvided} onChange={handleInputChange} />
                                <YesNoRadio name="apiCertificate" label="Аналитический паспорт (сертификат анализа) на активную фармацевтическую субстанцию" value={formData.apiCertificate} onChange={handleInputChange} />
                                <YesNoRadio name="apiDocumentation" label="Нормативная документация на активную фармацевтическую субстанцию" value={formData.apiDocumentation} onChange={handleInputChange} />

                                <div className="bg-gray-100 rounded-xl p-4">
                                    <h3 className="text-md font-semibold text-gray-800 mb-3">Стандартные образцы АФС соответствующей квалификации для разработки методов анализа:</h3>
                                    <div className="space-y-2">
                                        <YesNoRadio name="apiStandardGSO" label="ГСО (государственный стандартный образец)" value={formData.apiStandardGSO} onChange={handleInputChange} />
                                        <YesNoRadio name="apiStandardForeign" label="Стандартный образец по зарубежным фармакопеям (USP RS, EP CRS)" value={formData.apiStandardForeign} onChange={handleInputChange} />
                                        <YesNoRadio name="apiStandardOther" label="Образцы иной квалификации" value={formData.apiStandardOther} onChange={handleInputChange} />
                                    </div>
                                </div>

                                <div className="bg-gray-100 rounded-xl p-4">
                                    <h3 className="text-md font-semibold text-gray-800 mb-3">Стандартные образцы примесей соответствующей квалификации для разработки методов анализа:</h3>
                                    <div className="space-y-2">
                                        <YesNoRadio name="impurityStandardGSO" label="ГСО (государственный стандартный образец)" value={formData.impurityStandardGSO} onChange={handleInputChange} />
                                        <YesNoRadio name="impurityStandardForeign" label="Стандартный образец по зарубежным фармакопеям (USP RS, EP CRS)" value={formData.impurityStandardForeign} onChange={handleInputChange} />
                                        <YesNoRadio name="impurityStandardOther" label="Образцы иной квалификации" value={formData.impurityStandardOther} onChange={handleInputChange} />
                                    </div>
                                </div>

                                <YesNoRadio name="excipients" label="Вспомогательные вещества для разработки лекарственной формы" value={formData.excipients} onChange={handleInputChange} />
                                <YesNoRadio name="primaryPackagingProvided" label="Первичная упаковка" value={formData.primaryPackagingProvided} onChange={handleInputChange} />
                                <YesNoRadio name="referenceProduct" label="Образцы референтного объекта в необходимом для проведения исследований количестве (расчет-обоснование будет предоставлен)" value={formData.referenceProduct} onChange={handleInputChange} />
                            </div>
                        </section>

                        <div className="pt-6 border-t border-gray-100">
                            <input type="text" name="website" value={formData.website} onChange={handleInputChange} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                            <label className="mb-5 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <input type="checkbox" name="consent" checked={formData.consent} onChange={handleInputChange} required className="mt-1 h-5 w-5 flex-shrink-0 rounded text-[#14B7E0] focus:ring-[#14B7E0]" />
                                <span className="text-sm leading-relaxed text-gray-700">Я даю АО «НПО «ДОМ ФАРМАЦИИ» <Link href="/soglasie-na-obrabotku-personalnyh-dannyh" target="_blank" className="font-medium text-[#146FA8] underline">согласие на обработку персональных данных</Link> и подтверждаю ознакомление с <Link href="/politika-obrabotki-personalnyh-dannyh" target="_blank" className="font-medium text-[#146FA8] underline">Политикой обработки персональных данных</Link>.</span>
                            </label>
                            <button type="submit" disabled={submitting} className="w-full sm:w-auto px-8 py-4 bg-[#14B7E0] hover:bg-[#0ea5cc] disabled:opacity-60 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
                                {submitting ? 'Отправка...' : 'Отправить заявку'}
                            </button>
                            {submitStatus === 'success' && (
                                <p className="mt-4 text-sm text-green-600 font-medium">Заявка успешно отправлена! Мы свяжемся с вами в ближайшее время.</p>
                            )}
                            {submitStatus === 'error' && (
                                <p className="mt-4 text-sm text-red-600 font-medium">Ошибка при отправке. Пожалуйста, попробуйте ещё раз или свяжитесь с нами по телефону.</p>
                            )}
                            <p className="mt-4 text-sm text-gray-500">* — обязательные поля</p>
                        </div>
                    </form>
                </div>
            </main>

            <SiteFooter lang={lang} />

            <ScrollToTop />
        </div>
    )
}
