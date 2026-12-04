"use client"

/**
 * Widget global du copilote : Bip, présent sur toutes les pages.
 *
 * Une seule conversation (useCopilote), deux interfaces :
 *  - partie en cours dans le jeu 3D de l'accueil : la discussion s'affiche DANS la scène, au style du jeu
 *    (src/theme/jeu/src/Discussion.js). Ce widget lui envoie le fil et exécute ses demandes (pont-jeu.ts) ;
 *  - partout ailleurs : le panneau React (PanneauCopilote).
 * On peut passer de l'une à l'autre : c'est la même discussion.
 *
 * Bouton : la mascotte (défi 4) si elle est active (« dots:ouvrir », basculer), sinon le bouton de ce widget.
 * Raccourcis : Alt+A (ici et dans le jeu), T dans le jeu, Échap pour fermer.
 */
import { AnimatePresence, MotionConfig } from "motion/react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { useDefiActif } from "@/lib/defis/store"
import { emitDots, onDots } from "@/lib/dots/bus"
import { executerAction } from "./components/actions"
import { AvatarBip } from "./components/avatar"
import { RACCOURCI } from "./components/donnees"
import { BorderBeam } from "./components/magicui/border-beam"
import { PanneauCopilote } from "./components/panneau"
import { contexteJeu, ecouterJeu, envoyerAuJeu, focusJeu } from "./components/pont-jeu"
import { useCopilote } from "./components/use-copilote"
import { useHumeurBip } from "./components/humeur"
import { filPourJeu } from "./components/vue-jeu"

type Vue = "ferme" | "site" | "jeu"

export default function CopiloteWidget() {
  const state = useCopilote()
  const { send, setDraft, pending, messages, stop, reset, sansIA } = state
  const router = useRouter()
  const [vue, setVueState] = useState<Vue>("ferme")
  const vueRef = useRef<Vue>("ferme")
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const retour = useRef<HTMLElement | null>(null)
  const messagesRef = useRef(messages)
  const mnemoActif = useDefiActif("defi-4")
  const panelId = useId()
  const humeur = useHumeurBip(state, { veille: vue === "ferme" })
  useEffect(() => {
    messagesRef.current = messages
  })

  const setVue = useCallback((v: Vue) => {
    const avant = vueRef.current
    if (v === avant) return
    vueRef.current = v
    setVueState(v)
    if ((avant === "ferme") !== (v === "ferme")) {
      emitDots("dots:evenement", { type: v === "ferme" ? "copilote-ferme" : "copilote-ouvert", defi: "defi-3" })
    }
    // Le jeu se met en pause pendant une discussion, et affiche la sienne si la vue est « jeu »
    envoyerAuJeu({ type: "discussion", ouverte: v !== "ferme", vue: v === "jeu" ? "jeu" : "site" })

    if (v === "site") {
      retour.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setTimeout(() => inputRef.current?.focus(), 60)
    } else if (v === "jeu") {
      focusJeu()
    } else if (avant === "site") {
      // rend le focus clavier à l'endroit d'où le visiteur est venu (le personnage, en général)
      requestAnimationFrame(() => {
        const cible =
          retour.current && document.contains(retour.current)
            ? retour.current
            : (document.querySelector<HTMLElement>('[data-dots-id="mnemo"]') ?? launcherRef.current)
        cible?.focus()
      })
    }
  }, [])

  /** Ouvre la discussion là où elle a du sens : dans la scène si une partie est en cours, sinon le panneau. */
  const ouvrir = useCallback(() => setVue(contexteJeu()?.enJeu ? "jeu" : "site"), [setVue])
  const basculer = useCallback(() => (vueRef.current === "ferme" ? ouvrir() : setVue("ferme")), [ouvrir, setVue])

  // Alt+A ouvre / ferme (e.code : Alt+A produit un autre caractère sur Mac) ; Échap ferme le panneau
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") {
        e.preventDefault()
        basculer()
      } else if (e.key === "Escape" && vueRef.current === "site" && !document.querySelector('[data-slot="popover-content"]')) {
        setVue("ferme")
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [basculer, setVue])

  // Ouverture demandée par un autre composant (mascotte, page doc, carte d'accueil…)
  useEffect(
    () =>
      onDots("dots:ouvrir", ({ defi, prefill, envoyer, basculer: bascule }) => {
        if (defi !== "defi-3") return
        if (bascule) return basculer()
        if (vueRef.current === "ferme") ouvrir()
        if (prefill && envoyer) send(prefill)
        else if (prefill) setDraft(prefill)
      }),
    [basculer, ouvrir, send, setDraft],
  )

  // Le jeu 3D : il ouvre et ferme sa discussion, pose les questions, clique sur les boutons
  useEffect(() => {
    const off = ecouterJeu((msg) => {
      switch (msg.type) {
        case "pret":
          envoyerAuJeu({ type: "discussion", ouverte: vueRef.current !== "ferme", vue: vueRef.current === "jeu" ? "jeu" : "site" })
          break
        case "ouvrir":
          setVue("jeu")
          if (msg.prefill) send(String(msg.prefill).slice(0, 200))
          break
        case "basculer":
          if (vueRef.current === "ferme") setVue("jeu")
          else setVue("ferme")
          break
        case "fermer":
          setVue("ferme")
          break
        case "question":
          send(String(msg.texte))
          break
        case "nouvelle":
          reset()
          break
        case "stop":
          stop()
          break
        case "executer": {
          const m = messagesRef.current.find((x) => x.id === msg.id)
          const a = m?.role === "assistant" ? m.reply?.actions[msg.index] : undefined
          if (a) executerAction(a, router)
          break
        }
      }
    })
    return () => {
      off()
      // Copilote désactivé (panneau « Défis ») : le Bip du jeu repasse en mode sans discussion
      envoyerAuJeu({ type: "deconnecte" })
    }
  }, [send, reset, stop, setVue, router])

  // Le fil suit la conversation en direct (texte qui arrive, étapes, boutons)
  useEffect(() => {
    if (vue === "jeu") envoyerAuJeu({ type: "fil", ...filPourJeu(messages, pending, sansIA) })
  }, [vue, messages, pending, sansIA])

  // Le robot 3D et les visages du jeu ont la même humeur que l'avatar du panneau
  useEffect(() => {
    envoyerAuJeu({ type: "humeur", pose: humeur })
  }, [humeur])

  return (
    <MotionConfig reducedMotion="user">
      {!mnemoActif && (
        <Button
          ref={launcherRef}
          variant="ghost"
          onClick={basculer}
          aria-label={`Parler à Bip, guide du musée (${RACCOURCI})`}
          aria-expanded={vue !== "ferme"}
          aria-controls={panelId}
          aria-keyshortcuts="Alt+A"
          title={`Parler à Bip (${RACCOURCI})`}
          className="fixed right-4 bottom-4 z-40 size-16 overflow-hidden rounded-full p-0 shadow-lg hover:bg-transparent"
        >
          <AvatarBip size={64} pose={humeur} />
          <BorderBeam size={50} duration={5} colorFrom="#a78bfa" colorTo="#38bdf8" borderWidth={2} />
        </Button>
      )}

      <AnimatePresence>
        {vue === "site" && (
          <PanneauCopilote
            id={panelId}
            state={state}
            inputRef={inputRef}
            onClose={() => setVue("ferme")}
            onAvantAction={() => setVue("ferme")}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
