import { educationRichTags, safeRichHref, safeRichStyle } from './education-rich-document'

function appendWordContent(source: Node, target: HTMLElement) {
  for (const child of source.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      target.append(child.textContent ?? '')
      continue
    }
    if (!(child instanceof HTMLElement)) continue

    const tag = child.localName
    if (!educationRichTags.has(tag)) {
      appendWordContent(child, target)
      continue
    }

    const element = target.ownerDocument.createElement(tag)
    if (child instanceof HTMLAnchorElement && safeRichHref(child.href)) {
      element.setAttribute('href', child.href)
    }
    const style = safeRichStyle(Object.fromEntries(
      Array.from(child.style, key => [
        key.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()),
        child.style.getPropertyValue(key),
      ]),
    ))
    if (style) Object.assign(element.style, style)
    appendWordContent(child, element)
    target.append(element)
  }
}

export function downloadPublicationListDoc(title: string, entries: Iterable<HTMLElement>) {
  const word = document.implementation.createHTMLDocument(title)
  word.documentElement.lang = 'ru'
  const charset = word.createElement('meta')
  charset.setAttribute('charset', 'utf-8')
  word.head.prepend(charset)
  word.body.style.fontFamily = 'Arial, sans-serif'

  const heading = word.createElement('h1')
  heading.textContent = title
  const list = word.createElement('ol')
  for (const entry of entries) {
    const item = word.createElement('li')
    appendWordContent(entry, item)
    list.append(item)
  }
  word.body.append(heading, list)

  const blob = new Blob(['<!doctype html>', word.documentElement.outerHTML], { type: 'application/msword' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${title.replace(/[<>:"/\\|?*]/g, ' ')}.doc`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
