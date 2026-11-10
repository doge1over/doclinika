const compulsory = ['Сердечно-сосудистая система', 'Дыхательная система', 'Центральная нервная система']
const additional = ['Мочевыделительная система', 'Пищеварительная система', 'Иммунная система', 'Вегетативная нервная система', 'Прочие']

export default function PharmacologicalSafetyFlow() {
    return (
        <section className="rounded-3xl bg-gradient-to-b from-[#eef8fb] to-white p-4 sm:p-7" aria-label="Виды исследований фармакологической безопасности">
            <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <section className="overflow-hidden rounded-2xl border border-[#F28F20]/40 bg-white shadow-md">
                    <h3 className="bg-[#F28F20] px-5 py-4 text-lg font-bold leading-snug text-white">Обязательные («Основная батарея тестов»)</h3>
                    <div className="space-y-4 p-5 text-sm leading-relaxed text-gray-700 sm:p-6">
                        <p className="italic">Изучение влияния на жизненно важные системы</p>
                        <ul className="list-disc space-y-3 pl-5 marker:text-[#F28F20]">{compulsory.map(item => <li key={item} className="pl-1">{item}</li>)}</ul>
                    </div>
                </section>
                <div className="flex flex-col items-center justify-center gap-4 xl:flex-row">
                    <svg className="h-12 w-8 shrink-0 text-[#14B7E0] xl:h-8 xl:w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                        <path className="xl:hidden" d="M24 3v38m0 0L14 31m10 10 10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        <path className="hidden xl:block" d="M3 24h38m0 0L31 14m10 10L31 34" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <div className="flex flex-1 items-center rounded-2xl border border-[#14B7E0]/40 bg-white p-5 text-base leading-relaxed text-[#146FA8] shadow-md sm:p-6">Углубленное изучение эффектов, выявленных при проведении «Основной батареи тестов»</div>
                </div>
            </div>
            <section className="mt-6 overflow-hidden rounded-2xl border border-[#14B7E0]/40 bg-white shadow-md">
                <h3 className="bg-[#14B7E0] px-5 py-4 text-lg font-bold text-white">Дополнительные</h3>
                <div className="space-y-4 p-5 text-sm leading-relaxed text-gray-700 sm:p-6">
                    <p className="italic">Изучение влияния на органы и системы, функции которых могут быть временно нарушены</p>
                    <ul className="list-disc space-y-3 pl-5 marker:text-[#F28F20] sm:columns-2">{additional.map(item => <li key={item} className="break-inside-avoid pl-1">{item}</li>)}</ul>
                </div>
            </section>
        </section>
    )
}
