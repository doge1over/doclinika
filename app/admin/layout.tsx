'use client'

import { useEffect, type ReactNode } from 'react'

export default function AdminLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    const preventFileDrop = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      event.stopPropagation()
      event.dataTransfer.dropEffect = 'none'
    }

    window.addEventListener('dragover', preventFileDrop, true)
    window.addEventListener('drop', preventFileDrop, true)
    return () => {
      window.removeEventListener('dragover', preventFileDrop, true)
      window.removeEventListener('drop', preventFileDrop, true)
    }
  }, [])

  return children
}
