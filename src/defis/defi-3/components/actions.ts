"use client"

import type { Action } from "@/lib/dots/types"
import { emitDots, hasDotsExecutor } from "@/lib/dots/bus"
import { findDotsTarget } from "@/lib/dots/scene"
import { envoyerAuJeu, libelleCibleJeu, PREFIXE_JEU } from "./pont-jeu"

type Router = { push: (href: string) => void }

/** Libellé lisible d'une action (bouton + lecteur d'écran). */
export function libelleAction(a: Action): string | null {
  switch (a.type) {
    case "point":
    case "highlight":
    case "scroll":
    case "focus": {
      // Cible dans le jeu 3D : Bip t'y emmène
      const jeu = libelleCibleJeu(a.target)
      if (jeu?.salle) return `Téléporte-moi : ${jeu.libelle}`
      if (jeu?.autreSalle) return `Téléporte-moi devant : ${jeu.libelle} (${jeu.nomSalle})`
      if (jeu) return `Guide-moi vers : ${jeu.libelle}`
      const label = findDotsTarget(a.target)?.dataset.dotsLabel ?? a.target
      return `Me montrer : ${label}`
    }
    case "navigate":
      return a.to.startsWith("/defis/") ? `Ouvrir le ${a.to.slice(7).replace("defi-", "défi ")}` : `Aller à ${a.to}`
    case "open":
      return a.defi === "defi-3" ? "Poser cette question" : `Ouvrir le ${a.defi.replace("defi-", "défi ")}`
    default:
      return null
  }
}

export type GenreAction = "teleport" | "guide" | "page" | "montrer"

/** Le genre d'action, pour l'icône du bouton (même code couleur dans le panneau et dans le jeu). */
export function genreAction(a: Action): GenreAction {
  if (a.type === "navigate" || a.type === "open") return "page"
  if (a.type === "say") return "montrer"
  if (a.target.startsWith(`${PREFIXE_JEU}salle-`)) return "teleport"
  if (a.target.startsWith(PREFIXE_JEU)) return libelleCibleJeu(a.target)?.autreSalle ? "teleport" : "guide"
  return "montrer"
}

// Repli quand la mascotte (défi 4) est désactivée : on montre l'élément simplement, sans animation.
function montrerSimplement(target: string) {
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
 * Cible du jeu 3D → Bip la joue dans le jeu ; sinon les actions visuelles vont au « corps » de la page (mascotte).
 */
export function executerAction(a: Action, router: Router) {
  if (a.type === "navigate") return router.push(a.to)
  if (a.type === "open") return emitDots("dots:ouvrir", { defi: a.defi, prefill: a.prefill })
  if (a.type === "say") return
  if (a.target.startsWith(PREFIXE_JEU) && envoyerAuJeu({ type: "action", cible: a.target, salle: libelleCibleJeu(a.target)?.autreSalle }))
    return
  if (hasDotsExecutor()) {
    emitDots("dots:actions", { source: "copilote", actions: [a] })
  } else {
    montrerSimplement(a.target)
  }
}
