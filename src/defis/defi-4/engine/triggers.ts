"use client"

/**
 * Les « capteurs » de Bip : ils observent l'état réel de l'application et produisent des messages.
 *  1. arrivée sur une page          2. erreur de saisie (aide utile : montre le champ)
 *  3. réussite d'une action          4. inactivité (guide vers le champ restant, ou propose la discussion)
 *  5. première visite : présentation, une seule fois
 * Quand la discussion (défi Copilote) est ouverte, Bip se tait : c'est lui qui parle dans la fenêtre.
 */
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

import { emitDots, onDots } from "@/lib/dots/bus"
import { pick, policy, type PetPose, type TriggerKind } from "./rules"
import type { MnemoSettings } from "./settings"

export type MnemoMessage = {
  id: number
  kind: TriggerKind
  pose: PetPose
  text: string
  /** Élément à montrer si le visiteur clique « Me montrer ». */
  cible?: HTMLElement
  libelleCible?: string
  /** Bouton d'action supplémentaire (ex. ouvrir la discussion). */
  bouton?: { libelle: string; run: () => void }
}
export type Draft = Omit<MnemoMessage, "id">
type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

type Contexte = {
  /** Le défi Copilote est actif : Bip peut proposer la discussion. */
  copiloteDispo: boolean
  /** La fenêtre de discussion est ouverte : silence. */
  chatOuvert: boolean
}

const labelOf = (el: FormField) =>
  (el.labels?.[0]?.textContent ?? el.getAttribute("aria-label") ?? el.name ?? "ce champ").replace(/\s+/g, " ").trim()

function firstEmptyRequired(): FormField | null {
  const els = document.querySelectorAll<FormField>("form input[required], form textarea[required], form select[required]")
  for (const el of els) if (!el.value && el.offsetParent !== null) return el
  return null
}

const ouvrirDiscussion = () => emitDots("dots:ouvrir", { defi: "defi-3" })
const BIENVENUE_KEY = "mnemo:bienvenue:v1"

export function useMnemoTriggers(
  settings: MnemoSettings,
  enabled: boolean,
  contexte: Contexte,
  emit: (m: Draft) => void,
) {
  const pathname = usePathname()
  const ctx = useRef({ settings, emit, contexte, last: 0 })
  useEffect(() => {
    ctx.current.settings = settings
    ctx.current.emit = emit
    ctx.current.contexte = contexte
  })

  /** Envoie un message en respectant le délai minimal entre deux interventions (sauf aide forcée). */
  const send = useRef((m: Draft, force = false) => {
    const c = ctx.current
    if (c.contexte.chatOuvert) return
    // Le jeu 3D est affiché : c'est le Bip du jeu qui parle, le visage de la page reste discret
    if (document.querySelector("iframe[data-bip-jeu]")) return
    const now = Date.now()
    const gap = force ? 2500 : policy(c.settings).cooldownMs
    if (now - c.last < gap) return
    c.last = now
    c.emit(m)
  }).current

  // 0. Première visite : une présentation courte, une seule fois
  useEffect(() => {
    if (!enabled) return
    let vu = false
    try {
      vu = localStorage.getItem(BIENVENUE_KEY) === "1"
    } catch {}
    if (vu) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(BIENVENUE_KEY, "1")
      } catch {}
      const c = ctx.current
      send(
        {
          kind: "bienvenue",
          pose: "celebrate",
          text: c.contexte.copiloteDispo
            ? "Bip bip ! Je suis Bip, le robot guide du Musée des Étoiles. Je réponds à tes questions et je t'emmène où tu veux (Alt+A)."
            : "Bip bip ! Je suis Bip, le robot guide du Musée des Étoiles. Je t'aide quand ça coince. Alt+M pour me réduire.",
          bouton: c.contexte.copiloteDispo ? { libelle: "Discuter avec moi", run: ouvrirDiscussion } : undefined,
        },
        true,
      )
    }, 1800)
    return () => clearTimeout(t)
  }, [enabled, send])

  // 1. Arrivée sur une page (pas au tout premier affichage : on ne saute pas sur le visiteur)
  const premierePage = useRef(pathname)
  useEffect(() => {
    if (pathname === premierePage.current) return
    premierePage.current = ""
    if (!enabled || !policy(ctx.current.settings).route) return
    const t = setTimeout(() => send({ kind: "route", pose: "talk", text: pick("route") }), 1200)
    return () => clearTimeout(t)
  }, [pathname, enabled, send])

  // 2. Erreur de saisie : on explique précisément et on propose de montrer le champ
  useEffect(() => {
    if (!enabled) return
    let premier: FormField | null = null
    const onInvalid = (e: Event) => {
      const el = e.target as FormField
      // un envoi déclenche un « invalid » par champ : on ne parle que du premier
      if (premier) return
      premier = el
      queueMicrotask(() => (premier = null))
      send(
        {
          kind: "error",
          pose: "alert",
          text: `${pick("error")} « ${labelOf(el)} » : ${el.validationMessage}`,
          cible: el,
          libelleCible: "Me montrer le champ",
        },
        true,
      )
    }
    document.addEventListener("invalid", onInvalid, true) // « invalid » ne remonte pas : phase de capture
    return () => document.removeEventListener("invalid", onInvalid, true)
  }, [enabled, send])

  // 3. Réussite : formulaire valide envoyé, ou événement d'un autre défi
  useEffect(() => {
    if (!enabled) return
    const ok = () => {
      if (!policy(ctx.current.settings).success) return
      setTimeout(() => send({ kind: "success", pose: "celebrate", text: pick("success") }, true), 400)
    }
    const onSubmit = (e: Event) => {
      if ((e.target as HTMLFormElement).checkValidity?.()) ok()
    }
    document.addEventListener("submit", onSubmit)
    const off = onDots("dots:evenement", (d) => d.type === "reussite" && ok())
    return () => {
      document.removeEventListener("submit", onSubmit)
      off()
    }
  }, [enabled, send])

  // 4. Inactivité
  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setTimeout>
    const fire = () => {
      const c = ctx.current
      const empty = firstEmptyRequired()
      if (c.settings.clippy) {
        send({ kind: "clippy", pose: "talk", text: pick("clippy") }, true)
      } else if (empty) {
        send(
          {
            kind: "idle",
            pose: "point",
            text: `Tu hésites ? Il reste « ${labelOf(empty)} » à remplir.`,
            cible: empty,
            libelleCible: "Aller au champ",
          },
          true,
        )
      } else if (c.contexte.copiloteDispo) {
        send(
          {
            kind: "idle",
            pose: "talk",
            text: "Tu cherches par où commencer ? Dis-moi combien de temps tu as, je compose ta visite.",
            bouton: { libelle: "Discuter avec moi", run: ouvrirDiscussion },
          },
          true,
        )
      } else {
        send({ kind: "idle", pose: "talk", text: pick("idle") }, true)
      }
    }
    const arm = () => {
      clearTimeout(timer)
      const { idleMs } = policy(ctx.current.settings)
      if (idleMs == null) return
      timer = setTimeout(() => {
        fire()
        if (policy(ctx.current.settings).idleRepeat) arm()
      }, idleMs)
    }
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const
    events.forEach((ev) => window.addEventListener(ev, arm, { passive: true }))
    arm()
    return () => {
      clearTimeout(timer)
      events.forEach((ev) => window.removeEventListener(ev, arm))
    }
  }, [enabled, send, settings.intrusion, settings.clippy])
}
