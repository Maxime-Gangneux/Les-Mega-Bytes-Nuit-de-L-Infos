/** Commentateur algorithmique : transforme les événements de la course en phrases. */
import type { Course, Evenement, Partant } from "../types"
import { estPhotoFinish } from "./course"

const PHRASES: Record<Evenement["type"], string> = {
  depart: "C'est parti !",
  tete: "{c} prend la tête",
  acceleration: "⚡ {c} accélère",
  "faux-pas": "{c} trébuche !",
  "mi-course": "Mi-course",
  "ligne-droite": "🔥 Dernière ligne droite !",
  arrivee: "🏆 {c} !",
}

export type Commentaire = { t: number; texte: string; fort: boolean }

/** Bandeaux courts affichés pendant la course. */
export function commenter(course: Course, partants: Partant[]): Commentaire[] {
  let dernier = -9
  return course.evenements.flatMap((e) => {
    const important = e.type === "depart" || e.type === "ligne-droite" || e.type === "arrivee"
    if (e.type === "arrivee" && e.cheval !== course.ordre[0]) return []
    if (!important && e.t - dernier < 3) return []
    dernier = e.t
    let texte = PHRASES[e.type].replace("{c}", partants[e.cheval].nom)
    if (e.type === "arrivee" && estPhotoFinish(course)) texte = `📸 Photo-finish ! ${texte}`
    return [{ t: e.t, texte, fort: important }]
  })
}
