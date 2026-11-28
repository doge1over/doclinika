export const adminGroupLabels: Record<string, string> = {
  documents: 'Лицензии, сертификаты, удостоверения', policies: 'Политики', laborProtectionDocs: 'Охрана труда',
  leadership: 'Руководство', vetService: 'Ветеринарная служба', departmentHeads: 'Руководители подразделений', supportServices: 'Службы обеспечения',
  animals: 'Лабораторные животные', facilities: 'Инфраструктура', administrative: 'Развитие компании', publications: 'Научные публикации', quality: 'Система качества',
}
export const normalizeAdminQuery = (value: unknown) => String(value || '').toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
export function matchesAdminTitle(item: Record<string, unknown>, query: string) {
  const text = normalizeAdminQuery([item.title, item.name, item.position].filter(Boolean).join(' '))
  return normalizeAdminQuery(query).split(/\s+/).filter(Boolean).every(word => text.includes(word))
}
