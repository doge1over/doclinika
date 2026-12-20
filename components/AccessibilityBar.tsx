'use client'

import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'

const storageKey = 'doclinika-accessibility'
const changeEvent = 'doclinika-accessibility-change'
const enableButtonId = 'enable-reading-mode'
const disableButtonId = 'disable-reading-mode'
const sizes = [100, 125, 150, 175, 200]
const defaults = { enabled: false, size: 125, dark: false }
let storageFallback: string | null = null

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange)
    window.addEventListener(changeEvent, onChange)
    return () => {
        window.removeEventListener('storage', onChange)
        window.removeEventListener(changeEvent, onChange)
    }
}

function getSnapshot() {
    if (storageFallback !== null) return storageFallback
    try {
        return window.localStorage.getItem(storageKey)
    } catch {
        return null
    }
}

function getServerSnapshot() {
    return null
}

function readPreferences(value: string | null): typeof defaults {
    try {
        const saved = JSON.parse(value ?? 'null')
        return {
            enabled: saved?.enabled === true,
            size: sizes.includes(saved?.size) ? saved.size : defaults.size,
            dark: saved?.dark === true,
        }
    } catch {
        return defaults
    }
}

function savePreferences(preferences: typeof defaults) {
    const value = JSON.stringify(preferences)
    try {
        window.localStorage.setItem(storageKey, value)
        storageFallback = null
    } catch {
        storageFallback = value
    }
    window.dispatchEvent(new Event(changeEvent))
}

function usePreferences() {
    return readPreferences(useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot))
}

export function EnableAccessibilityButton() {
    const preferences = usePreferences()
    if (preferences.enabled) return null

    return (
        <button
            id={enableButtonId}
            type="button"
            className="rounded-lg border border-[#146FA8] px-4 py-2 font-semibold text-[#003471] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003471]"
            onClick={() => {
                savePreferences({ ...preferences, enabled: true })
                requestAnimationFrame(() => document.getElementById(disableButtonId)?.focus())
            }}
        >
            Версия для слабовидящих
        </button>
    )
}

export default function AccessibilityBar() {
    const { enabled, size, dark } = usePreferences()
    const bar = useRef<HTMLElement>(null)
    const sizeIndex = sizes.indexOf(size)

    useLayoutEffect(() => {
        const root = document.documentElement
        if (enabled) {
            root.dataset.readingMode = dark ? 'dark' : 'light'
            root.style.setProperty('--reading-font-size', `${size}%`)
        } else {
            delete root.dataset.readingMode
            root.style.removeProperty('--reading-font-size')
        }
    }, [enabled, size, dark])

    useLayoutEffect(() => {
        const element = bar.current
        if (!element) return

        const root = document.documentElement
        const updateOffset = () => {
            root.style.setProperty('--accessibility-bar-height', `${element.offsetHeight}px`)
        }
        updateOffset()
        const observer = new ResizeObserver(updateOffset)
        observer.observe(element)
        return () => {
            observer.disconnect()
            root.style.removeProperty('--accessibility-bar-height')
        }
    }, [enabled])

    if (!enabled) return null

    return (
        <section ref={bar} className="accessibility-bar" aria-label="Настройки доступности">
            <button type="button" className="accessibility-bar__skip"
                onClick={() => {
                    const main = document.querySelector<HTMLElement>('main')
                    if (!main) return
                    main.tabIndex = -1
                    main.focus({ preventScroll: true })
                    main.scrollIntoView({ block: 'start' })
                }}>
                Перейти к основному содержанию
            </button>
            <button
                id={disableButtonId}
                type="button"
                onClick={() => {
                    savePreferences({ enabled: false, size, dark })
                    requestAnimationFrame(() => {
                        const enableButton = document.getElementById(enableButtonId)
                        if (enableButton) {
                            enableButton.focus()
                            return
                        }
                        const main = document.querySelector<HTMLElement>('main')
                        if (!main) return
                        main.tabIndex = -1
                        main.focus({ preventScroll: true })
                    })
                }}
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
                    <circle cx="12" cy="12" r="2.5" />
                </svg>
                Выключить версию для слабовидящих
            </button>
            <div className="accessibility-bar__sizes" role="group" aria-label="Размер текста">
                <button type="button" aria-label="Уменьшить размер текста" aria-disabled={sizeIndex === 0}
                    onClick={() => sizeIndex > 0 && savePreferences({ enabled, size: sizes[sizeIndex - 1], dark })}>
                    A−
                </button>
                <output aria-label="Текущий размер текста">{size}%</output>
                <button type="button" aria-label="Увеличить размер текста" aria-disabled={sizeIndex === sizes.length - 1}
                    onClick={() => sizeIndex < sizes.length - 1 && savePreferences({ enabled, size: sizes[sizeIndex + 1], dark })}>
                    A+
                </button>
            </div>
            <button type="button" aria-pressed={dark}
                onClick={() => savePreferences({ enabled, size, dark: !dark })}>
                Тёмная схема
            </button>
        </section>
    )
}
