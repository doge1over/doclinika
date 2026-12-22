import Link from 'next/link'
import type { ChangeEventHandler } from 'react'

export default function ApplicationConsent({ checked, onChange }: { checked: boolean; onChange: ChangeEventHandler<HTMLInputElement> }) {
    return <>
        <p className="mb-3 text-sm leading-relaxed text-gray-700">Укажите свои контактные данные. В описании проекта не указывайте данные других людей, паспортные данные или сведения о здоровье.</p>
        <div className="mb-3 flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <input id="application-consent" type="checkbox" name="consent" checked={checked} onChange={onChange} required aria-describedby="application-consent-text" className="mt-1 h-5 w-5 shrink-0 accent-[#146FA8]" />
            <div className="text-sm leading-relaxed text-gray-700">
                <label htmlFor="application-consent" className="cursor-pointer">Я даю АО «НПО «ДОМ ФАРМАЦИИ» согласие на обработку моих персональных данных для рассмотрения заявки.</label>
                <Link id="application-consent-text" href="/soglasie-na-obrabotku-personalnyh-dannyh" target="_blank" rel="noopener noreferrer" className="mt-1 block font-medium text-[#146FA8] underline">Текст согласия</Link>
            </div>
        </div>
        <p className="mb-5 text-sm text-gray-700">Подробнее об обработке и отзыве согласия — в <Link href="/politika-obrabotki-personalnyh-dannyh" target="_blank" rel="noopener noreferrer" className="font-medium text-[#146FA8] underline">политике обработки персональных данных</Link>.</p>
    </>
}
