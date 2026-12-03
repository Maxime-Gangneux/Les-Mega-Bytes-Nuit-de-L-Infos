// DONNÉES DE TEST. Le vrai contenu appartient à l'équipe thème :
// s'accorder tôt sur ce format (changement commun si déplacé dans src/data).

export type Exhibit = {
  id: string
  title: string
  room: string
  year: number
  theme: string
  minutes: number
  summary: string
}

export const EXHIBITS: Exhibit[] = [
  { id: "expo-energie-1", title: "La batterie de sable", room: "energie", year: 2029, theme: "énergie stockage",
    minutes: 5, summary: "Stockage de chaleur dans du sable, capable d'alimenter un quartier pendant l'hiver." },
  { id: "expo-energie-2", title: "Les toits-cellules", room: "energie", year: 2034, theme: "énergie solaire ville",
    minutes: 4, summary: "Tuiles photovoltaïques souples posées sur les bâtiments anciens sans les abîmer." },
  { id: "expo-sante-1", title: "Le patch sentinelle", room: "sante", year: 2031, theme: "santé prévention capteur",
    minutes: 5, summary: "Un patch cutané qui surveille quelques constantes et prévient avant les crises." },
  { id: "expo-sante-2", title: "La pharmacie de quartier imprimée", room: "sante", year: 2038, theme: "santé médicament impression",
    minutes: 6, summary: "Impression locale de certains médicaments pour éviter les ruptures de stock." },
  { id: "expo-ocean-1", title: "Les récifs semés", room: "ocean", year: 2036, theme: "océan climat biodiversité",
    minutes: 5, summary: "Programme de restauration de coraux résistants à la chaleur." },
  { id: "expo-memoire-1", title: "Le grenier des souvenirs", room: "memoire", year: 2045, theme: "mémoire archives numérique",
    minutes: 4, summary: "Les archives du musée, dont certaines fiches restent partielles." },
]

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
// Mots vides : sans ça, « visite de 15 min SUR la santé » trouvait les toits « posés SUR les bâtiments »
const STOP = new Set([
  "les", "des", "une", "sur", "pour", "par", "avec", "dans", "que", "qui", "quoi", "est", "son", "ses", "aux",
  "pas", "plus", "moi", "toi", "mon", "ton", "visite", "minute", "min", "salle", "musee", "expo", "exposition",
  "compose", "propose", "veux", "voudrais", "explique", "parle", "cette", "cet", "ces", "tout", "tres",
])
const tokens = (s: string) =>
  norm(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3)
    .map((t) => t.replace(/s$/, ""))
    .filter((t) => !STOP.has(t))

export const getExhibit = (id: string) => EXHIBITS.find((e) => e.id === id)

/** Recherche par mots-clés, utilisée par le mode dégradé. */
export function searchExhibits(query: string): Exhibit[] {
  const q = tokens(query)
  return EXHIBITS.map((e) => {
    const hay = tokens(`${e.title} ${e.theme} ${e.summary} ${e.room}`)
    return { e, score: q.filter((t) => hay.includes(t)).length }
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.e)
}

const line = (e: Exhibit) => `${e.id} | ${e.title} | salle ${e.room} | ${e.year} | ${e.minutes} min | ${e.summary}`

/**
 * Mini-RAG : on n'injecte que les fiches utiles (peu de jetons, donc sobre).
 * Petit catalogue : tout est injecté. Gros catalogue : les fiches trouvées d'abord, complétées au besoin.
 */
export function catalogForPrompt(hits: Exhibit[] = [], max = 12): string {
  if (EXHIBITS.length <= max) return EXHIBITS.map(line).join("\n")
  const picked = [...hits, ...EXHIBITS.filter((e) => !hits.includes(e))].slice(0, max)
  return picked.map(line).join("\n")
}

/** Les fiches dont le titre est cité dans un texte (pour retrouver les sources si le modèle les oublie). */
export function exhibitsMentioned(text: string): Exhibit[] {
  const t = norm(text)
  return EXHIBITS.filter((e) => t.includes(norm(e.title)))
}
