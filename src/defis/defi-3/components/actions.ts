"use client"

import type { Action } from "@/lib/dots/types"
import { emitDots, hasDotsExecutor } from "@/lib/dots/bus"
import { findDotsTarget } from "@/lib/dots/scene"

type Router = { push: (href: string) => void }

/** Libellé lisible d'une action (bouton + lecteur d'écran). */
export function libelleAction(a: Action): string | null {
  switch (a.type) {
    case "point":
    case "highlight":
    case "scroll":
    case "focus": {
      const label = findDotsTarget(a.target)?.dataset.dotsLabel ?? a.target
      return `Me montrer : ${label}`
    }
    case "navigate":
      return `Aller à ${a.to}`
    case "open":
      return a.defi === "defi-3" ? "Poser cette question" : `Ouvrir le ${a.defi.replace("defi-", "défi ")}`
    default:
      return null
  }
}

// Repli quand Mnémo (défi 4) est désactivé : on montre l'élément simplement, sans animation de points.
function montrerSansMnemo(target: string) {
  const el = findDotsTarget(target)
  if (!el) return
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })
  if (!el.hasAttribute("tabindex") && !el.matches("a,button,input,select,textarea")) el.setAttribute("tabindex", "-1")
  el.focus({ preventScroll: true })
  el.classList.add("ring-2", "ring-primary", "ring-offset-2", "ring-offset-background")
  setTimeout(() => el.classList.remove("ring-2", "ring-primary", "ring-offset-2", "ring-offset-background"), 3500)
}

/**
 * Exécute une action validée, déclenchée par un clic du visiteur (= confirmation).
 * Les actions visuelles sont confiées au « corps » (Mnémo) s'il est présent.
 */
export function executerAction(a: Action, router: Router) {
  if (a.type === "navigate") return router.push(a.to)
  if (a.type === "open") return emitDots("dots:ouvrir", { defi: a.defi, prefill: a.prefill })
  if (a.type === "say") return
  if (hasDotsExecutor()) {
    emitDots("dots:actions", { source: "copilote", actions: [a] })
  } else {
    montrerSansMnemo(a.target)
  }
}
