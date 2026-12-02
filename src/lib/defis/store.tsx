"use client"

/**
 * État actif/inactif des défis — 100 % CÔTÉ CLIENT.
 * Chaque visiteur choisit via le panneau ; le choix est stocké dans son localStorage.
 *
 * ⚠️ FICHIER COMMUN — toute modification impacte les 6 développeurs.
 */
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react"

import type { DefiInfo } from "@/defis/types"

const STORAGE_KEY = "ndi:defis"
const EVENT = "ndi:defis-change"

type Overrides = Record<string, boolean>

function readOverrides(): Overrides {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Overrides
  } catch {
    return {}
  }
}

function writeOverrides(next: Overrides) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* stockage indisponible (navigation privée…) : on ignore */
  }
  window.dispatchEvent(new Event(EVENT))
}

// Snapshot mis en cache pour useSyncExternalStore (doit être stable entre deux lectures).
let cacheRaw: string | null = null
let cacheValue: Overrides = {}
function getSnapshot(): Overrides {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    raw = null
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw
    cacheValue = readOverrides()
  }
  return cacheValue
}
const EMPTY: Overrides = {}
const getServerSnapshot = () => EMPTY

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb) // synchro entre onglets
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

type DefisContextValue = {
  defis: DefiInfo[]
  isActif: (id: string) => boolean
  setActif: (id: string, actif: boolean) => void
  reset: () => void
}

const DefisContext = createContext<DefisContextValue | null>(null)

export function DefisProvider({ defis, children }: { defis: DefiInfo[]; children: React.ReactNode }) {
  const overrides = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const isActif = useCallback(
    (id: string) => {
      if (id in overrides) return overrides[id]
      return defis.find((d) => d.id === id)?.activeParDefaut ?? false
    },
    [overrides, defis],
  )

  const setActif = useCallback((id: string, actif: boolean) => {
    writeOverrides({ ...readOverrides(), [id]: actif })
  }, [])

  const reset = useCallback(() => writeOverrides({}), [])

  const value = useMemo(() => ({ defis, isActif, setActif, reset }), [defis, isActif, setActif, reset])
  return <DefisContext.Provider value={value}>{children}</DefisContext.Provider>
}

/** Accès complet (liste + setters). Utilisé par le panneau. */
export function useDefis() {
  const ctx = useContext(DefisContext)
  if (!ctx) throw new Error("useDefis doit être utilisé sous <DefisProvider>")
  return ctx
}

/** `true` si le défi est activé pour ce visiteur. */
export function useDefiActif(id: string): boolean {
  return useDefis().isActif(id)
}
