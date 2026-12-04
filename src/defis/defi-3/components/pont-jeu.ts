"use client"

/**
 * Pont entre la discussion (ce défi) et le jeu 3D de l'accueil (src/theme/jeu/, chargé dans une iframe).
 * Le robot Bip du jeu EST le copilote : le jeu dit où l'on est, la discussion lui renvoie ses états
 * (réfléchit, parle) et les actions validées par un clic (« emmène-moi au casino »).
 *
 * Protocole : window.postMessage, même origine uniquement, messages { canal: "bip-jeu", type, … }.
 * Côté jeu : src/theme/jeu/src/Pont.js (les deux fichiers doivent rester d'accord).
 *
 * Une seule conversation (use-copilote.ts), deux interfaces :
 *  - dans le jeu en cours de partie : la discussion s'affiche DANS la scène (src/theme/jeu/src/Discussion.js),
 *    le site lui envoie le fil des messages (« fil ») et reçoit les questions et les clics ;
 *  - ailleurs (pages, écran titre du jeu) : le panneau React habituel.
 *
 *  jeu → site : "pret" · "contexte" { salle, nomSalle, proche?, vus[], objets[], salles[], enJeu } · "ouvrir" · "basculer"
 *               · "fermer" · "question" { texte } · "executer" { id, index } · "nouvelle" · "stop"
 *  site → jeu : "discussion" { ouverte, vue } · "fil" { … } · "etat" { etat } · "reponse" { clarity } · "action" { cible }
 *               · "deconnecte"
 */
import type { BipPose } from "@/components/dots/bip"
import type { SceneElement } from "@/lib/dots/types"
import type { Clarity, ContexteJeu } from "../server/dto"

export const CANAL = "bip-jeu"
/** Préfixe des cibles d'actions qui vivent dans le jeu (et pas dans la page). */
export const PREFIXE_JEU = "jeu-"

export type ContexteJeuComplet = ContexteJeu & {
  objets: { id: string; nom: string }[]
  salles: { id: string; nom: string }[]
  /** Partie en cours (pas l'écran titre) : la discussion s'affiche dans le jeu. */
  enJeu: boolean
}

/** Fil de la conversation, déjà mis en forme pour l'interface du jeu (aucun calcul côté jeu). */
export type FilJeu = {
  enCours: boolean
  sansIA: boolean
  /** Ce que Bip sait faire, avec des exemples adaptés à la salle (accueil et aide de la discussion). */
  capacites: { id: string; titre: string; detail: string; exemple: string }[]
  messages: (
    | { id: number; role: "user"; texte: string }
    | {
        id: number
        role: "assistant"
        texte: string
        statut: "streaming" | "done" | "stopped"
        etapes: { label: string; detail?: string; status: string }[]
        fiabilite?: { clarity: Clarity; libelle: string }
        sources: string[]
        limites?: string
        notice?: string
        /** Même index que reply.actions ; null = action sans bouton. */
        actions: ({ libelle: string; genre: "teleport" | "guide" | "page" | "montrer" } | null)[]
        suggestions: string[]
        meta?: string
      }
  )[]
}

export type MessageDuJeu =
  | { type: "pret" }
  | ({ type: "contexte" } & ContexteJeuComplet)
  | { type: "ouvrir"; prefill?: string }
  | { type: "basculer" }
  | { type: "fermer" }
  | { type: "question"; texte: string }
  | { type: "executer"; id: number; index: number }
  | { type: "nouvelle" }
  | { type: "stop" }

export type MessageVersJeu =
  | { type: "discussion"; ouverte: boolean; vue: "jeu" | "site" }
  | ({ type: "fil" } & FilJeu)
  /** Humeur de Bip (components/humeur.ts) : le visage du robot 3D et ceux de l'interface du jeu la suivent. */
  | { type: "humeur"; pose: BipPose }
  /** `salle` : l'objet est dans une autre salle, le jeu y téléporte le visiteur puis le pose devant. */
  | { type: "action"; cible: string; salle?: string }
  | { type: "deconnecte" }

let contexte: ContexteJeuComplet | null = null

function iframeJeu(): HTMLIFrameElement | null {
  return typeof document === "undefined" ? null : document.querySelector<HTMLIFrameElement>("iframe[data-bip-jeu]")
}

/** Le contexte du jeu, seulement s'il est affiché sur la page en ce moment. */
export function contexteJeu(): ContexteJeuComplet | null {
  return contexte && iframeJeu() ? contexte : null
}

export function envoyerAuJeu(msg: MessageVersJeu) {
  const f = iframeJeu()
  if (!f?.contentWindow) return false
  f.contentWindow.postMessage({ canal: CANAL, ...msg }, window.location.origin)
  return true
}

/** Salles et œuvres du jeu, sous forme d'éléments de scène : ce sont les cibles possibles des actions. */
export function elementsJeu(c: ContexteJeuComplet): SceneElement[] {
  return [
    ...c.salles.map((s) => ({ id: `${PREFIXE_JEU}salle-${s.id}`, role: "salle du jeu", label: s.nom, visible: true })),
    ...c.objets.map((o) => ({ id: `${PREFIXE_JEU}objet-${o.id}`, role: "oeuvre du jeu", label: o.nom, visible: true })),
  ]
}

/** Œuvres citées par Bip (sources de ses réponses) : de quoi nommer un objet d'une autre salle. */
const ciblesConnues = new Map<string, { titre: string; nomSalle: string }>()

export function memoriserCibles(sources: { id: string; title: string; room: string }[]) {
  for (const s of sources) ciblesConnues.set(s.id, { titre: s.title, nomSalle: s.room })
}

export type CibleJeu = {
  libelle: string
  salle: boolean
  /** L'objet est dans une autre salle : id de cette salle (le jeu y téléporte le visiteur, devant l'objet). */
  autreSalle?: string
  nomSalle?: string
}

/** Libellé d'une cible du jeu (« Casino Chronos », « Sac plastique »…), ou null si elle n'est pas connue. */
export function libelleCibleJeu(cible: string): CibleJeu | null {
  const c = contexteJeu()
  if (!c || !cible.startsWith(PREFIXE_JEU)) return null
  const salle = c.salles.find((s) => `${PREFIXE_JEU}salle-${s.id}` === cible)
  if (salle) return { libelle: salle.nom, salle: true }
  const objet = c.objets.find((o) => `${PREFIXE_JEU}objet-${o.id}` === cible)
  if (objet) return { libelle: objet.nom, salle: false }
  const ailleurs = ciblesConnues.get(cible.slice(`${PREFIXE_JEU}objet-`.length))
  const sa = ailleurs && c.salles.find((s) => s.nom === ailleurs.nomSalle)
  return ailleurs && sa ? { libelle: ailleurs.titre, salle: false, autreSalle: sa.id, nomSalle: sa.nom } : null
}

/** Écoute les messages du jeu (un seul abonné : le widget). Retourne la fonction de désabonnement. */
export function ecouterJeu(cb: (msg: MessageDuJeu) => void) {
  const handler = (e: MessageEvent) => {
    if (e.origin !== window.location.origin) return
    const data = e.data as { canal?: string; type?: string } | null
    if (!data || data.canal !== CANAL || e.source !== iframeJeu()?.contentWindow) return
    const msg = data as MessageDuJeu
    if (msg.type === "contexte") {
      contexte = {
        salle: String(msg.salle).slice(0, 20),
        nomSalle: String(msg.nomSalle).slice(0, 60),
        proche: msg.proche ? String(msg.proche).slice(0, 80) : undefined,
        vus: (Array.isArray(msg.vus) ? msg.vus : []).map(String).slice(0, 40),
        objets: (Array.isArray(msg.objets) ? msg.objets : []).slice(0, 40).map((o) => ({ id: String(o.id), nom: String(o.nom) })),
        salles: (Array.isArray(msg.salles) ? msg.salles : []).slice(0, 8).map((s) => ({ id: String(s.id), nom: String(s.nom) })),
        enJeu: msg.enJeu === true,
        jetons: typeof msg.jetons === "number" ? msg.jetons : undefined,
        etoiles: typeof msg.etoiles === "number" ? msg.etoiles : undefined,
        rang: typeof msg.rang === "string" ? msg.rang.slice(0, 40) : undefined,
      }
    }
    cb(msg)
  }
  window.addEventListener("message", handler)
  return () => window.removeEventListener("message", handler)
}

/** Donne le focus clavier au jeu (la discussion du jeu place ensuite le curseur dans son champ). */
export function focusJeu() {
  iframeJeu()?.focus()
}
