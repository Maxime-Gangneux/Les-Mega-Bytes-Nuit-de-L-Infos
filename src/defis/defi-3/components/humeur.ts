"use client"

/**
 * L'humeur de Bip, déduite de la conversation : la même partout où son visage apparaît
 * (bouton flottant, en-tête du panneau, dernière réponse) et dans le jeu 3D (VisageMini.js, FaceScreen.js).
 *
 *  listen    le visiteur écrit                  think   il cherche (étapes en cours)
 *  talk      la réponse arrive                  point   il propose de t'emmener (bouton d'action)
 *  celebrate il a trouvé dans ses fiches        fade    rien dans ses fiches, l'écran baisse
 *  sleep     personne ne lui a parlé depuis un moment (bouton flottant seulement)
 */
import { useEffect, useState } from "react"

import type { BipPose } from "@/components/dots/bip"
import type { Message } from "./use-copilote"

const DUREE_REACTION = 2800
const DELAI_VEILLE = 90_000

type Entree = { messages: Message[]; pending: boolean; draft: string }

/** Réaction passagère à la fin d'une réponse. */
function reactionA(m: Message | undefined): BipPose | null {
  if (m?.role !== "assistant" || m.status !== "done" || !m.reply) return null
  if (m.reply.clarity === "erased") return "fade"
  if (m.reply.actions.some((a) => a.type !== "say")) return "point"
  if (m.reply.clarity === "clear") return "celebrate"
  return null
}

export function useHumeurBip({ messages, pending, draft }: Entree, { veille = false }: { veille?: boolean } = {}): BipPose {
  const derniere = messages.at(-1)
  const cle = derniere ? `${derniere.id}:${derniere.role === "assistant" ? derniere.status : "user"}` : ""
  const [reaction, setReaction] = useState<{ cle: string; pose: BipPose } | null>(null)
  const [endormi, setEndormi] = useState(false)

  // Réaction à la réponse qui vient de se terminer, pendant quelques secondes
  useEffect(() => {
    const pose = reactionA(derniere)
    if (!pose) return
    const debut = setTimeout(() => setReaction({ cle, pose }), 0)
    const fin = setTimeout(() => setReaction(null), DUREE_REACTION)
    return () => {
      clearTimeout(debut)
      clearTimeout(fin)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seule la fin d'un message déclenche une réaction
  }, [cle])

  // Veille : rien ne se passe pendant un moment
  useEffect(() => {
    if (!veille) return
    const reveil = setTimeout(() => setEndormi(false), 0)
    const dodo = setTimeout(() => setEndormi(true), DELAI_VEILLE)
    return () => {
      clearTimeout(reveil)
      clearTimeout(dodo)
    }
  }, [veille, cle, pending, draft])

  if (pending) return derniere?.role === "assistant" && derniere.text ? "talk" : "think"
  if (draft.trim()) return "listen"
  if (reaction?.cle === cle) return reaction.pose
  if (veille && endormi) return "sleep"
  return "idle"
}
