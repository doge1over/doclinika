'use client'

import { useSyncExternalStore } from 'react'

type MapChoice = 'accepted' | 'declined'
const storageKey = 'doclinika-map-consent-v2'
const previousStorageKey = 'doclinika-third-party-services'
const changeEvent = 'doclinika-map-consent-change'
let temporaryChoice: MapChoice | undefined

function readChoice() {
    if (temporaryChoice) return temporaryChoice

    try {
        const choice = localStorage.getItem(storageKey)
        if (choice === 'accepted' || choice === 'declined') return choice
        if (localStorage.getItem(previousStorageKey) === 'declined') return 'declined'
    } catch {
        // The browser may deny access to its storage.
    }

    return null
}

function subscribe(onChange: () => void) {
    window.addEventListener(changeEvent, onChange)
    window.addEventListener('storage', onChange)
    return () => {
        window.removeEventListener(changeEvent, onChange)
        window.removeEventListener('storage', onChange)
    }
}

export function useMapConsent() {
    return useSyncExternalStore(subscribe, readChoice, () => undefined)
}

export function setMapConsent(choice: MapChoice) {
    try {
        localStorage.setItem(storageKey, choice)
        temporaryChoice = undefined
    } catch {
        temporaryChoice = choice
    }
    window.dispatchEvent(new Event(changeEvent))
}
