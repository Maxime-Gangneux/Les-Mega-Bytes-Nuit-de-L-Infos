"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { useDefis } from "@/lib/defis/store"
import { emitDots } from "@/lib/dots/bus"
import { readScene } from "@/lib/dots/scene"
import { MAX_HISTORY, MAX_MESSAGE, type ChatReply, type Level, type StepStatus, type StreamEvent } from "../server/dto"
import { contexteJeu, elementsJeu, memoriserCibles } from "./pont-jeu"

export type Etape = { id: string; label: string; detail?: string; status: StepStatus }
export type MessageVisiteur = { id: number; role: "user"; text: string }
export type MessageBip = {
  id: number
  role: "assistant"
  text: string
  steps: Etape[]
  status: "streaming" | "done" | "stopped"
  reply?: ChatReply
}
export type Message = MessageVisiteur | MessageBip

const HORS_LIGNE: Omit<ChatReply, "meta"> = {
  text: "Je n'arrive pas à joindre le serveur du musée, mes circuits grésillent. Réessaie dans un instant, ou active le mode sans IA.",
  clarity: "erased",
  sources: [],
  sourcesDetail: [],
  actions: [],
  source: "rules",
  notice: "Connexion impossible avec le serveur.",
}

function appliquer(m: MessageBip, e: StreamEvent): MessageBip {
  if (e.t === "step") {
    const etape: Etape = { id: e.id, label: e.label, detail: e.detail, status: e.status }
    const i = m.steps.findIndex((s) => s.id === e.id)
    const steps = i >= 0 ? m.steps.map((s, k) => (k === i ? etape : s)) : [...m.steps, etape]
    return { ...m, steps }
  }
  if (e.t === "delta") return { ...m, text: m.text + e.text }
  return { ...m, text: e.reply.text, reply: e.reply, status: "done" }
}

/** État de la conversation : porté par le client, le serveur reste sans état. */
export function useCopilote() {
  const { defis, isActif } = useDefis()
  const [messages, setMessages] = useState<Message[]>([])
  const [level, setLevel] = useState<Level>("curious")
  const [minutes, setMinutes] = useState<number | undefined>(undefined)
  const [sansIA, setSansIA] = useState(false)
  const [draft, setDraft] = useState("")
  const idRef = useRef(0)
  const messagesRef = useRef<Message[]>([])
  const controllerRef = useRef<AbortController | null>(null)
  useEffect(() => {
    messagesRef.current = messages
  })

  const derniere = messages.at(-1)
  const pending = derniere?.role === "assistant" && derniere.status === "streaming"

  const patch = useCallback((id: number, fn: (m: MessageBip) => MessageBip) => {
    setMessages((prev) => prev.map((m) => (m.id === id && m.role === "assistant" ? fn(m) : m)))
  }, [])

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, MAX_MESSAGE)
      if (!text || controllerRef.current) return

      const history = messagesRef.current
        .filter((m) => m.role === "user" || m.status === "done")
        .slice(-MAX_HISTORY)
        .map((m) => ({ role: m.role, text: m.text }))
      const idReponse = ++idRef.current + 1
      idRef.current = idReponse
      setMessages((prev) => [
        ...prev,
        { id: idReponse - 1, role: "user", text },
        { id: idReponse, role: "assistant", text: "", steps: [], status: "streaming" },
      ])
      setDraft("")

      const controller = new AbortController()
      controllerRef.current = controller
      emitDots("dots:evenement", { type: "copilote-etat", defi: "defi-3", etat: "reflechit" })

      const activeDefis = defis.filter((d) => isActif(d.id)).map((d) => d.id)
      // Dans le jeu : les salles et les œuvres deviennent des cibles d'actions, et Bip sait où l'on est
      const jeu = contexteJeu()
      const scene = readScene(activeDefis)
      if (jeu) scene.elements = [...elementsJeu(jeu), ...scene.elements]
      const t0 = performance.now()
      let final: ChatReply | null = null
      let parle = false
      try {
        const res = await fetch("/api/defi-3/chat?stream=1", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            scene,
            history,
            profile: { level, minutes },
            forceDegraded: sansIA,
            defis: defis.map((d) => ({ id: d.id, nom: d.nom, description: d.description, actif: isActif(d.id) })),
            jeu: jeu ? { salle: jeu.salle, nomSalle: jeu.nomSalle, proche: jeu.proche, vus: jeu.vus, jetons: jeu.jetons, etoiles: jeu.etoiles, rang: jeu.rang } : undefined,
          }),
        })
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buf = ""
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          let nl: number
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl).trim()
            buf = buf.slice(nl + 1)
            if (!line) continue
            let evt: StreamEvent
            try {
              evt = JSON.parse(line) as StreamEvent
            } catch {
              continue
            }
            if (evt.t === "delta" && !parle) {
              parle = true
              emitDots("dots:evenement", { type: "copilote-etat", defi: "defi-3", etat: "parle" })
            }
            if (evt.t === "final") {
              final = evt.reply
              memoriserCibles(evt.reply.sourcesDetail)
            }
            patch(idReponse, (m) => appliquer(m, evt))
          }
        }
        if (!final) throw new Error("flux interrompu")
      } catch (err) {
        if (controller.signal.aborted) {
          // arrêté par le visiteur : on garde le texte déjà reçu
          patch(idReponse, (m) => ({ ...m, status: "stopped", text: m.text || "(Réponse arrêtée)" }))
        } else {
          patch(idReponse, (m) =>
            m.text
              ? { ...m, status: "stopped" }
              : { ...m, status: "done", text: HORS_LIGNE.text, reply: { ...HORS_LIGNE, meta: { aiCalls: 0, ms: Math.round(performance.now() - t0) } } },
          )
        }
        console.warn("[copilote]", err instanceof Error ? err.message : err)
      } finally {
        controllerRef.current = null
        emitDots("dots:evenement", { type: "copilote-etat", defi: "defi-3", etat: "repos" })
      }
      // La mascotte peut commenter : elle s'éteint si rien n'a été trouvé, elle se réjouit sinon
      const reply = final as ChatReply | null
      if (reply) {
        emitDots("dots:evenement", { type: "copilote-reponse", defi: "defi-3", clarity: reply.clarity })
      }
    },
    [defis, isActif, level, minutes, sansIA, patch],
  )

  const stop = useCallback(() => controllerRef.current?.abort(), [])

  const reset = useCallback(() => {
    controllerRef.current?.abort()
    setMessages([])
    setDraft("")
  }, [])

  return { messages, pending, send, stop, reset, level, setLevel, minutes, setMinutes, sansIA, setSansIA, draft, setDraft }
}

export type CopiloteState = ReturnType<typeof useCopilote>
