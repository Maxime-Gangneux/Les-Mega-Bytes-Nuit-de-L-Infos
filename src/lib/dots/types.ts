// [COMMUN] Contrat entre le copilote (cerveau) et la mascotte (corps).
// Additif uniquement : ne jamais renommer ni supprimer un type existant.

export const ACTION_TYPES = [
  "say", "point", "highlight", "scroll", "focus", "navigate", "open",
] as const

export type Action =
  | { type: "say"; text: string }
  | { type: "point" | "highlight" | "scroll" | "focus"; target: string }
  | { type: "navigate"; to: string }                  // confirmation requise
  | { type: "open"; defi: string; prefill?: string }  // confirmation requise

export const NEEDS_CONFIRM: Action["type"][] = ["navigate", "open"]

export type SceneElement = {
  id: string
  role: string
  label: string
  visible: boolean
  error?: string // jamais la valeur d'un champ
}

export type Scene = {
  route: string
  title?: string
  elements: SceneElement[]
  activeDefis: string[]
  idleSec?: number
  lastEvent?: string
}
