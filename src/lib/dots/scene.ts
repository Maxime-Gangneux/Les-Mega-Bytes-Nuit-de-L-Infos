"use client"

// [COMMUN] Lecture de l'interface pour les cerveaux « dots ».
// Seuls les éléments balisés sont lus :
//   <section data-dots-id="salle-energie" data-dots-label="Salle Énergie">
// Les VALEURS des champs ne sont jamais lues, seulement leur état d'erreur.
import type { Scene, SceneElement } from "./types"

const MAX_ELEMENTS = 40

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isField = (el: Element): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement

function isVisible(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
}

function labelOf(el: HTMLElement) {
  return (
    el.dataset.dotsLabel ||
    el.getAttribute("aria-label") ||
    (isField(el) ? el.labels?.[0]?.textContent : null) ||
    el.textContent ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
}

export function readScene(activeDefis: string[] = [], extra: Partial<Scene> = {}): Scene {
  const elements: SceneElement[] = []
  document.querySelectorAll<HTMLElement>("[data-dots-id]").forEach((el) => {
    if (elements.length >= MAX_ELEMENTS) return
    const field = isField(el) ? el : null
    // :user-invalid = le visiteur a déjà interagi, on ne signale pas un champ vierge
    const error = field && field.matches(":user-invalid") ? field.validationMessage : undefined
    elements.push({
      id: el.dataset.dotsId!,
      role: el.dataset.dotsRole || el.getAttribute("role") || el.tagName.toLowerCase(),
      label: labelOf(el),
      visible: isVisible(el),
      error: error || undefined,
    })
  })
  return {
    route: window.location.pathname,
    title: document.title,
    elements,
    activeDefis,
    ...extra,
  }
}

/** Retrouve l'élément d'une cible « dots ». Jamais de sélecteur CSS libre. */
export function findDotsTarget(id: string): HTMLElement | null {
  if (!/^[\w.:-]{1,60}$/.test(id)) return null
  return document.querySelector<HTMLElement>(`[data-dots-id="${id}"]`)
}
