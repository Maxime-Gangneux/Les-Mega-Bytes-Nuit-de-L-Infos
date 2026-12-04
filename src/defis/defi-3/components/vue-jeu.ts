"use client"

/** Met la conversation en forme pour l'interface de discussion du jeu 3D (voir pont-jeu.ts). */
import { genreAction, libelleAction } from "./actions"
import { capacitesBip, FIABILITE } from "./donnees"
import { contexteJeu, type FilJeu } from "./pont-jeu"
import type { Message } from "./use-copilote"

const MAX_MESSAGES = 14

export function filPourJeu(messages: Message[], enCours: boolean, sansIA: boolean): FilJeu {
  return {
    enCours,
    sansIA,
    capacites: capacitesBip(contexteJeu()),
    messages: messages.slice(-MAX_MESSAGES).map((m) => {
      if (m.role === "user") return { id: m.id, role: "user", texte: m.text }
      const r = m.reply
      return {
        id: m.id,
        role: "assistant",
        texte: m.text,
        statut: m.status,
        etapes: m.steps.map((e) => ({ label: e.label, detail: e.detail, status: e.status })),
        fiabilite: r ? { clarity: r.clarity, libelle: FIABILITE[r.clarity].libelle } : undefined,
        sources: r?.sourcesDetail.map((s) => s.title) ?? [],
        limites: r?.limits,
        notice: r?.notice,
        // l'index dans `actions` = l'index dans reply.actions (les actions sans libellé deviennent null)
        actions:
          r?.actions.map((a) => {
            const libelle = libelleAction(a)
            return libelle ? { libelle, genre: genreAction(a) } : null
          }) ?? [],
        suggestions: r?.suggestions ?? [],
        meta: r
          ? `${r.meta.aiCalls} appel${r.meta.aiCalls > 1 ? "s" : ""} IA · ${(r.meta.ms / 1000).toFixed(1)} s${r.meta.cached ? " · en cache" : ""}`
          : undefined,
      }
    }),
  }
}
