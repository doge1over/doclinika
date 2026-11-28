'use client'
import { useEffect, useRef } from 'react'

export function useDragAutoScroll() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const panel = ref.current
    if (!panel) return
    let animation = 0
    let point: { x: number; y: number; target: Element } | null = null
    let previous = 0
    const stop = () => { if (animation) cancelAnimationFrame(animation); animation = 0; point = null; previous = 0 }
    const scrollable = (element: HTMLElement) => element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY)
    const tick = (time: number) => {
      if (!point) { animation = 0; return }
      const elapsed = previous ? Math.min(2, (time - previous) / 16.67) : 1
      previous = time
      const candidates: HTMLElement[] = []
      for (let node: Element | null = point.target; node && panel.contains(node); node = node.parentElement) if (node instanceof HTMLElement && scrollable(node)) candidates.push(node)
      const page = document.scrollingElement as HTMLElement | null
      if (page && page.scrollHeight > window.innerHeight) candidates.push(page)
      for (const element of candidates) {
        const isPage = element === page
        const rect = isPage ? { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth } : element.getBoundingClientRect()
        let top = Math.max(0, rect.top), bottom = Math.min(window.innerHeight, rect.bottom)
        if (!isPage) for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
          if (/auto|scroll|hidden|clip/.test(getComputedStyle(ancestor).overflowY)) {
            const bounds = ancestor.getBoundingClientRect(); top = Math.max(top, bounds.top); bottom = Math.min(bottom, bounds.bottom)
          }
        }
        if (bottom <= top || point.x < rect.left || point.x > rect.right || point.y < top || point.y > bottom) continue
        const edge = Math.min(64, (bottom - top) / 3)
        const velocity = point.y < top + edge ? -18 * (1 - (point.y - top) / edge) : point.y > bottom - edge ? 18 * (1 - (bottom - point.y) / edge) : 0
        if (!velocity) continue
        // Reveal a clipped text field by scrolling its parent before its own content.
        if (!isPage && ((velocity < 0 && rect.top < top - 1) || (velocity > 0 && rect.bottom > bottom + 1))) continue
        const before = element.scrollTop
        element.scrollTop += velocity * elapsed
        if (Math.abs(element.scrollTop - before) > 0) break
      }
      // Re-evaluate the element under the cursor after scrolling exposes new content.
      const target = document.elementFromPoint(point.x, point.y)
      if (target && panel.contains(target)) point.target = target
      animation = requestAnimationFrame(tick)
    }
    const dragover = (event: DragEvent) => {
      if (!(event.target instanceof Element) || !panel.contains(event.target)) { stop(); return }
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
      point = { x: event.clientX, y: event.clientY, target: event.target }
      if (!animation) animation = requestAnimationFrame(tick)
    }
    const drop = (event: DragEvent) => { if (event.target instanceof Element && panel.contains(event.target)) event.preventDefault(); stop() }
    const leave = (event: DragEvent) => { if (!event.relatedTarget) stop() }
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') stop() }
    document.addEventListener('dragover', dragover, true)
    document.addEventListener('drop', drop, true)
    document.addEventListener('dragend', stop, true)
    document.addEventListener('dragleave', leave, true)
    document.addEventListener('keydown', keydown, true)
    window.addEventListener('blur', stop)
    return () => {
      stop()
      document.removeEventListener('dragover', dragover, true)
      document.removeEventListener('drop', drop, true)
      document.removeEventListener('dragend', stop, true)
      document.removeEventListener('dragleave', leave, true)
      document.removeEventListener('keydown', keydown, true)
      window.removeEventListener('blur', stop)
    }
  }, [])
  return ref
}
