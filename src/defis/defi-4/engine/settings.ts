"use client"

/**
 * Réglages de Mnémo, mémorisés dans le localStorage.
 * Store partagé (useSyncExternalStore) : le widget et la page de réglages restent synchronisés,
 * y compris entre onglets.
 */
import { useCallback, useSyncExternalStore } from "react"

export type MnemoSettings = { intrusion: number; muted: boolean; minimized: boolean; clippy: boolean }
export const DEFAULTS: MnemoSettings = { intrusion: 50, muted: false, minimized: false, clippy: false }

const KEY = "mnemo:settings:v1"
const EVENT = "mnemo:settings-change"

let cacheRaw: string | null | undefined
let cacheValue: MnemoSettings = DEFAULTS

function getSnapshot(): MnemoSettings {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {}
  if (raw !== cacheRaw) {
    cacheRaw = raw
    try {
      cacheValue = raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<MnemoSettings>) } : DEFAULTS
    } catch {
      cacheValue = DEFAULTS
    }
  }
  return cacheValue
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

// Côté serveur : null = « pas encore lu », le widget n'affiche rien avant l'hydratation.
const getServerSnapshot = () => null

export function useMnemoSettings() {
  const snap = useSyncExternalStore<MnemoSettings | null>(subscribe, getSnapshot, getServerSnapshot)
  const update = useCallback((patch: Partial<MnemoSettings>) => {
    const next = { ...getSnapshot(), ...patch }
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      cacheRaw = JSON.stringify(next) // stockage indisponible : on garde au moins l'état en mémoire
      cacheValue = next
    }
    window.dispatchEvent(new Event(EVENT))
  }, [])
  const reset = useCallback(() => update(DEFAULTS), [update])
  return { settings: snap ?? DEFAULTS, ready: snap !== null, update, reset }
}
