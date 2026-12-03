"use client"

// [COMMUN] Bus « dots » : les défis se parlent par CustomEvent navigateur,
// sans jamais s'importer entre eux. Additif uniquement : ne pas renommer un événement.
import type { Action } from "./types"

export type Clarity = "clear" | "blurry" | "erased"

/** État du copilote, pour que la mascotte réagisse (elle réfléchit, elle parle…). */
export type EtatCopilote = "repos" | "reflechit" | "parle"

/** Catalogue des événements et de leur contenu. */
export type DotsEvents = {
  /** Un cerveau (copilote, règles, autre défi) demande au corps (mascotte) d'agir. */
  "dots:actions": { source: string; actions: Action[] }
  /** Un fait s'est produit dans l'interface. La mascotte peut le commenter. */
  "dots:evenement": {
    type:
      | "reussite"
      | "erreur"
      | "copilote-ouvert"
      | "copilote-ferme"
      | "copilote-etat"
      | "copilote-reponse"
      | (string & {})
    defi?: string
    clarity?: Clarity
    etat?: EtatCopilote
    texte?: string
  }
  /**
   * Demande d'ouverture d'un défi (ex. le copilote), avec une question pré-remplie.
   * `basculer` : ouvre si fermé, ferme si ouvert (clic sur la mascotte).
   */
  "dots:ouvrir": { defi: string; prefill?: string; envoyer?: boolean; basculer?: boolean }
}

export type DotsEventName = keyof DotsEvents

export function emitDots<K extends DotsEventName>(name: K, detail: DotsEvents[K]) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

/** S'abonne à un événement. Retourne la fonction de désabonnement (pratique dans un useEffect). */
export function onDots<K extends DotsEventName>(name: K, cb: (detail: DotsEvents[K]) => void) {
  const handler = (e: Event) => cb((e as CustomEvent<DotsEvents[K]>).detail)
  window.addEventListener(name, handler)
  return () => window.removeEventListener(name, handler)
}

// Un seul « corps » à la fois exécute les actions (la mascotte). Les autres savent s'il est là.
const EXECUTOR_ATTR = "data-dots-executor"

export function registerDotsExecutor(nom: string) {
  document.documentElement.setAttribute(EXECUTOR_ATTR, nom)
  return () => {
    if (document.documentElement.getAttribute(EXECUTOR_ATTR) === nom) {
      document.documentElement.removeAttribute(EXECUTOR_ATTR)
    }
  }
}

export function hasDotsExecutor() {
  return typeof document !== "undefined" && document.documentElement.hasAttribute(EXECUTOR_ATTR)
}
