import type { Action, Scene } from "@/lib/dots/types"
import { ACTION_TYPES } from "@/lib/dots/types"
import { completerDefi } from "./defis"

export type Clarity = "clear" | "blurry" | "erased"

/** Rôle des cibles ajoutées par le serveur : œuvres des autres salles (non listées dans la SCÈNE du prompt). */
export const ROLE_AUTRE_SALLE = "autre-salle"
export type Level = "child" | "curious" | "expert"
export type Turn = { role: "user" | "assistant"; text: string }
export type Profile = { level: Level; minutes?: number }

/** Un défi du site, tel que le visiteur le voit dans le panneau « Défis ». */
export type DefiResume = { id: string; nom: string; description: string; actif: boolean }

/** Où en est le visiteur dans le jeu 3D (envoyé par le jeu via le pont, jamais saisi par le visiteur). */
export type ContexteJeu = {
  salle: string
  nomSalle: string
  /** Objet devant lequel se trouve le visiteur. */
  proche?: string
  /** Objets déjà présentés par Bip dans la salle. */
  vus: string[]
  /** Jetons du visiteur dans le jeu 3D (machines du casino). */
  jetons?: number
  /** Étoiles de visite (objets découverts, salles) et rang atteint. */
  etoiles?: number
  rang?: string
}

export type ChatRequest = {
  message: string
  scene: Scene
  history: Turn[]
  profile: Profile
  forceDegraded: boolean
  defis: DefiResume[]
  /** Absent hors du jeu (page d'un défi, jeu ouvert seul…). */
  jeu?: ContexteJeu
}

export type BrainOutput = {
  text: string
  clarity: Clarity
  sources: string[]
  limits?: string
  actions: Action[]
  /** Relances courtes proposées sous la réponse (facultatif). */
  suggestions?: string[]
}

export type SourceDetail = { id: string; title: string; room: string; zone: string }

export type ChatReply = BrainOutput & {
  source: "llm" | "rules"
  /** Fiches citées, résolues côté serveur (titre lisible pour l'interface). */
  sourcesDetail: SourceDetail[]
  notice?: string // ex. « L'IA est indisponible, voici la version manuelle »
  meta: { aiCalls: number; ms: number; cached?: boolean }
}

/** Étape de travail visible dans l'interface (façon « outils » d'un chatbot). */
export type StepStatus = "running" | "done" | "blocked" | "skipped"
export type StreamEvent =
  | { t: "step"; id: string; label: string; detail?: string; status: StepStatus }
  | { t: "delta"; text: string }
  | { t: "final"; reply: ChatReply }

export const MAX_MESSAGE = 600
export const MAX_HISTORY = 10

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "")

/** Valide et nettoie la requête. Retourne null si invalide. */
export function parseChatRequest(raw: unknown): ChatRequest | null {
  if (!isObj(raw)) return null
  const message = str(raw.message, MAX_MESSAGE).trim()
  if (!message) return null

  const s = isObj(raw.scene) ? raw.scene : {}
  const elements = (Array.isArray(s.elements) ? s.elements : [])
    .filter(isObj)
    .slice(0, 50)
    .map((e) => ({
      id: str(e.id, 60),
      role: str(e.role, 20),
      label: str(e.label, 80),
      visible: e.visible !== false,
      error: e.error ? str(e.error, 120) : undefined,
    }))
    .filter((e) => e.id)
  const scene: Scene = {
    route: str(s.route, 100) || "/",
    title: s.title ? str(s.title, 80) : undefined,
    elements,
    activeDefis: (Array.isArray(s.activeDefis) ? s.activeDefis : [])
      .map((d) => str(d, 20))
      .filter(Boolean)
      .slice(0, 5),
    idleSec: typeof s.idleSec === "number" ? s.idleSec : undefined,
    lastEvent: s.lastEvent ? str(s.lastEvent, 40) : undefined,
  }

  const history: Turn[] = (Array.isArray(raw.history) ? raw.history : [])
    .filter(isObj)
    .map(
      (t): Turn => ({
        role: t.role === "assistant" ? "assistant" : "user",
        text: str(t.text, 1200),
      }),
    )
    .filter((t) => t.text)
    .slice(-MAX_HISTORY)

  const p = isObj(raw.profile) ? raw.profile : {}
  const level: Level = p.level === "child" || p.level === "expert" ? p.level : "curious"
  const minutes = typeof p.minutes === "number" && p.minutes > 0 && p.minutes <= 240 ? p.minutes : undefined

  const defis: DefiResume[] = (Array.isArray(raw.defis) ? raw.defis : [])
    .filter(isObj)
    .slice(0, 8)
    .map((d) => ({ id: str(d.id, 20), nom: str(d.nom, 60), description: str(d.description, 200), actif: d.actif === true }))
    .filter((d) => /^defi-\d$/.test(d.id))
    .map(completerDefi)

  const j = isObj(raw.jeu) ? raw.jeu : null
  const jeu: ContexteJeu | undefined =
    j && str(j.salle, 20)
      ? {
          salle: str(j.salle, 20),
          nomSalle: str(j.nomSalle, 60),
          proche: j.proche ? str(j.proche, 80) : undefined,
          vus: (Array.isArray(j.vus) ? j.vus : []).map((v) => str(v, 80)).filter(Boolean).slice(0, 40),
          jetons: typeof j.jetons === "number" && j.jetons >= 0 ? Math.floor(Math.min(j.jetons, 1e6)) : undefined,
          etoiles: typeof j.etoiles === "number" && j.etoiles >= 0 ? Math.floor(Math.min(j.etoiles, 1e4)) : undefined,
          rang: j.rang ? str(j.rang, 40) : undefined,
        }
      : undefined

  return { message, scene, history, profile: { level, minutes }, forceDegraded: raw.forceDegraded === true, defis, jeu }
}

/** Filtre les actions : type connu, cible présente dans la scène, chemins internes seulement. */
export function sanitizeActions(raw: unknown, scene: Scene): Action[] {
  if (!Array.isArray(raw)) return []
  const ids = new Set(scene.elements.map((e) => e.id))
  const out: Action[] = []
  for (const a of raw.filter(isObj)) {
    const type = a.type as Action["type"]
    if (!(ACTION_TYPES as readonly string[]).includes(type)) continue
    if (type === "say") {
      const text = str(a.text, 300)
      if (text) out.push({ type, text })
    } else if (type === "navigate") {
      const to = str(a.to, 100)
      // Chemin interne uniquement : « /\evil.com » ou « /%5Cevil.com » seraient lus comme « //evil.com » (site externe)
      if (/^\/(?![/\\])[\w\-./]*$/.test(to) && !to.includes("..")) out.push({ type, to })
    } else if (type === "open") {
      const defi = str(a.defi, 20)
      if (/^defi-[1-5]$/.test(defi)) {
        out.push({ type, defi, prefill: a.prefill ? str(a.prefill, 200) : undefined })
      }
    } else {
      const target = str(a.target, 60)
      if (ids.has(target)) out.push({ type, target })
    }
    if (out.length >= 4) break
  }
  return out
}

/** Séparateur entre le texte streamé et les métadonnées JSON écrites par le modèle. */
export const META_MARK = "@@META"

export type Meta = {
  sources: string[]
  clarity?: Clarity
  limits?: string
  actions: Action[]
  suggestions: string[]
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{")
  const end = raw.lastIndexOf("}")
  if (start < 0 || end <= start) return null
  try {
    const data: unknown = JSON.parse(raw.slice(start, end + 1))
    return isObj(data) ? data : null
  } catch {
    return null
  }
}

/** Lit les métadonnées écrites après le séparateur. Retourne null si inutilisables. */
export function parseMeta(raw: string, scene: Scene): Meta | null {
  const data = parseJsonObject(raw)
  if (!data) return null
  return {
    sources: (Array.isArray(data.sources) ? data.sources : []).map((x) => str(x, 40)).filter(Boolean),
    clarity: data.clarity === "clear" || data.clarity === "erased" || data.clarity === "blurry" ? data.clarity : undefined,
    limits: data.limits ? str(data.limits, 300) : undefined,
    actions: sanitizeActions(data.actions, scene),
    suggestions: (Array.isArray(data.suggestions) ? data.suggestions : [])
      .map((x) => str(x, 70).trim())
      .filter(Boolean)
      .slice(0, 3),
  }
}

/** Compatibilité : certains modèles répondent tout en JSON ({"text": …}) malgré la consigne. */
export function parseLegacyJson(content: string, scene: Scene): { text: string; meta: Meta } | null {
  const data = parseJsonObject(content.replace(/<think>[\s\S]*?<\/think>/g, ""))
  if (!data) return null
  const text = str(data.text ?? data.reponse ?? data.answer, 2000).trim()
  if (!text) return null
  const meta = parseMeta(JSON.stringify(data), scene)
  return meta ? { text, meta } : null
}
