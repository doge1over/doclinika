import { safeEducationUrl } from './education-rich-text'

export const educationPriceGroup = 'education-price'
const russianPriceDigits = new Intl.NumberFormat('ru-RU')

export function educationPriceBorderColor(value: unknown) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : '#F28F20'
}

export function educationPriceText(price: string) {
  const text = price.replaceAll('₽', '').trim().replace(/(\d)\s*(?:руб\.?|рубля|рублей|RUB)$/iu, '$1')
  const amount = /^(\d+)([.,]\d+)?$/.exec(text)
  if (!amount) return text

  const [, whole, fraction = ''] = amount
  return `${russianPriceDigits.format(BigInt(whole))}${fraction.replace('.', ',')}`
}

export function isEducationPriceUrl(value: unknown): value is string {
  if (!safeEducationUrl(value) || value.includes('\\')) return false
  try {
    return !!new URL(value, 'https://example.com').hostname
  } catch {
    return false
  }
}

export function isEducationPriceCard(item: Record<string, unknown>): item is Record<string, unknown> & { title: string; price: string; url: string } {
  return typeof item.title === 'string' && !!item.title.trim()
    && typeof item.price === 'string' && !!educationPriceText(item.price) && isEducationPriceUrl(item.url)
}
