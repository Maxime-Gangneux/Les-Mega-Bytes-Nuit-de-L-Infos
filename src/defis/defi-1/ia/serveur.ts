/**
 * Débrief IA du casino, côté serveur uniquement (identifiants du modèle lus dans l'environnement,
 * jamais envoyés au navigateur). Importé seulement par `src/app/api/defi-1/debrief/route.ts`.
 */
import { createHash } from "node:crypto"

import { CHIFFRES, JEUX_DEBRIEF, NOMS_JEUX, RETOURS, SIGNAUX, type DemandeDebrief, type JeuDebrief, type ReponseDebrief, type Signal, type Unite } from "./debrief"

const nombreEnv = (v: string | undefined, defaut: number) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : defaut
}

const config = {
  hote: (process.env.OLLAMA_HOST ?? "").replace(/\/+$/, ""),
  utilisateur: process.env.IDUSER ?? "",
  motDePasse: process.env.MDP ?? "",
  modele: process.env.OLLAMA_MODEL ?? "qwen3:32b",
  delaiMs: Math.min(nombreEnv(process.env.OLLAMA_TIMEOUT_MS, 15000), 30000),
  parMinute: 6,
}

export const iaConfiguree = () => Boolean(config.hote)

/* ---------- Validation : seuls des nombres et des identifiants connus passent ---------- */

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

export function lireDemande(brut: unknown): DemandeDebrief | null {
  if (!estObjet(brut)) return null
  const jeu = brut.jeu
  if (typeof jeu !== "string" || !(JEUX_DEBRIEF as readonly string[]).includes(jeu)) return null
  const defs = CHIFFRES[jeu as JeuDebrief]
  const chiffres: Record<string, number> = {}
  if (estObjet(brut.chiffres)) {
    for (const [cle, v] of Object.entries(brut.chiffres)) {
      if (!Object.hasOwn(defs, cle) || typeof v !== "number" || !Number.isFinite(v)) continue
      const unite = defs[cle].unite
      if (unite === "pct" && (v < 0 || v > 1)) continue
      if (Math.abs(v) > 1e7) continue
      chiffres[cle] = v
    }
  }
  const signaux = (Array.isArray(brut.signaux) ? brut.signaux : [])
    .filter((s): s is Signal => typeof s === "string" && Object.hasOwn(SIGNAUX, s))
    .slice(0, 6)
  return { jeu: jeu as JeuDebrief, chiffres, signaux: [...new Set(signaux)] }
}

/* ---------- Mise en phrases des faits ---------- */

const espace = " "
function formater(v: number, unite: Unite): string {
  if (unite === "pct") return `${(Math.round(v * 1000) / 10).toLocaleString("fr-FR")}${espace}%`
  if (unite === "x") return `×${(Math.round(v * 100) / 100).toLocaleString("fr-FR")}`
  const entier = Math.round(v).toLocaleString("fr-FR")
  if (unite === "solde") return `${v > 0 ? "+" : ""}${entier} jetons`
  if (unite === "jetons") return `${entier} jetons`
  return entier
}

export function construireFaits({ jeu, chiffres, signaux }: DemandeDebrief): string[] {
  const defs = CHIFFRES[jeu]
  const faits = [`Jetons fictifs, aucun argent réel. Retour théorique du jeu : ${formater(RETOURS[jeu], "pct")} des mises en moyenne, l'avantage reste à la maison.`]
  for (const [cle, v] of Object.entries(chiffres)) faits.push(`${defs[cle].libelle} : ${formater(v, defs[cle].unite)}.`)
  for (const s of signaux) faits.push(SIGNAUX[s])
  return faits
}

/** Texte de repli, sans IA : les mêmes faits, avec le rappel de jeu responsable. */
function texteLocal(demande: DemandeDebrief, faits: string[]): string {
  const alerte = demande.signaux.some((s) => s === "poursuite" || s === "martingale" || s === "pertes-suite" || s === "tapis" || s === "vise-haut")
  return [
    ...faits.slice(1),
    "Chaque tour est indépendant : aucune méthode ne bat l'avantage de la maison.",
    alerte ? "Une pause ou une mise plus petite serait une bonne idée." : "Joue pour le plaisir et fixe-toi une limite avant de commencer.",
  ].join(" ")
}

/* ---------- Garde-fous ---------- */

/** Nombres cités (au moins deux chiffres, ou décimaux), normalisés : « 1 000 » → « 1000 », « 4,5 » → « 4.5 ». */
function nombresCites(texte: string): string[] {
  return (texte.match(/\d[\d\s  ]*(?:[.,]\d+)?/g) ?? [])
    .map((n) => n.replace(/[\s  ]/g, "").replace(",", "."))
    .filter((n) => n.length >= 2)
}

/** Le modèle n'a pas le droit d'inventer un chiffre : tout nombre cité doit venir des faits. */
function chiffresFideles(texte: string, faits: string[]): boolean {
  const permis = new Set(nombresCites(faits.join(" ")))
  return nombresCites(texte).every((n) => permis.has(n) || permis.has(n.replace(/\.0$/, "")))
}

/** Promesses de gain ou « recettes » : jamais dans un débrief de jeu responsable. */
const INTERDIT = /(tu vas gagner|tu gagneras|strat[ée]gie gagnante|m[ée]thode gagnante|gain assur[ée]|à coup s[ûu]r)/i

const appels = new Map<string, number[]>()
function tropDAppels(ip: string): boolean {
  const maintenant = Date.now()
  const recents = (appels.get(ip) ?? []).filter((t) => maintenant - t < 60_000)
  recents.push(maintenant)
  appels.set(ip, recents)
  if (appels.size > 5000) appels.clear()
  return recents.length > config.parMinute
}

/** Même débrief demandé deux fois : réponse gardée 10 minutes (un appel au modèle en moins). */
const cache = new Map<string, { texte: string; expire: number }>()

const CONSIGNE = `Tu es Bip, le petit robot guide du casino du Musée des Étoiles (jetons fictifs, jeu pédagogique).
Tu fais le débrief d'une session de jeu, en français, en tutoyant, en 3 à 4 phrases courtes, sans markdown ni liste.
Règles strictes :
- Utilise uniquement les FAITS fournis. N'invente aucun chiffre ; tu peux recopier ceux des faits, à l'identique.
- Explique l'idée statistique qui compte (indépendance des tours, avantage de la maison, variance), simplement.
- Ne donne jamais de méthode pour gagner, ne prédis rien, n'incite jamais à rejouer ni à miser plus.
- Si les faits montrent des pertes en série, une poursuite des pertes, une martingale ou un tapis, propose une pause ou une mise plus faible.
- Ton bienveillant, jamais moralisateur.`

async function appelerModele(jeu: JeuDebrief, faits: string[], signal: AbortSignal): Promise<string> {
  const entetes: Record<string, string> = { "Content-Type": "application/json" }
  if (config.utilisateur) entetes.Authorization = "Basic " + Buffer.from(`${config.utilisateur}:${config.motDePasse}`).toString("base64")
  const res = await fetch(`${config.hote}/api/chat`, {
    method: "POST",
    headers: entetes,
    signal,
    body: JSON.stringify({
      model: config.modele,
      stream: false,
      think: false,
      options: { temperature: 0.4, num_predict: 220 },
      messages: [
        { role: "system", content: CONSIGNE },
        { role: "user", content: `Jeu : ${NOMS_JEUX[jeu]}.\nFAITS (calculés par l'algorithme local du jeu, exacts) :\n- ${faits.join("\n- ")}` },
      ],
    }),
  })
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`)
  const data = (await res.json()) as { message?: { content?: unknown } }
  const brut = typeof data.message?.content === "string" ? data.message.content : ""
  return brut.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/[*#_`]/g, "").trim().slice(0, 900)
}

export async function debriefer(demande: DemandeDebrief, ip: string, signalClient?: AbortSignal): Promise<ReponseDebrief> {
  const debut = Date.now()
  const faits = construireFaits(demande)
  const repli = (notice?: string): ReponseDebrief => ({ texte: texteLocal(demande, faits), source: "local", faits, notice, ms: Date.now() - debut })

  if (!iaConfiguree()) return repli("IA non configurée : voici le débrief calculé sans IA.")
  if (demande.signaux.length === 0 && Object.keys(demande.chiffres).length === 0) return repli()

  const cle = createHash("sha256").update(JSON.stringify(demande)).digest("hex")
  const garde = cache.get(cle)
  if (garde && garde.expire > Date.now()) return { texte: garde.texte, source: "ia", faits, ms: Date.now() - debut }
  if (tropDAppels(ip)) return repli("Beaucoup de débriefs en une minute : voici la version sans IA.")

  const controleur = new AbortController()
  const minuteur = setTimeout(() => controleur.abort(new Error("delai")), config.delaiMs)
  const surAnnulation = () => controleur.abort(new Error("annule"))
  signalClient?.addEventListener("abort", surAnnulation, { once: true })
  try {
    const texte = await appelerModele(demande.jeu, faits, controleur.signal)
    if (texte.length < 40) return repli("Réponse de l'IA inutilisable : voici le débrief calculé sans IA.")
    if (!chiffresFideles(texte, faits) || INTERDIT.test(texte))
      return repli("L'IA a cité un chiffre ou un conseil non vérifié : réponse écartée, voici le débrief calculé sans IA.")
    if (cache.size > 500) cache.clear()
    cache.set(cle, { texte, expire: Date.now() + 10 * 60_000 })
    return { texte, source: "ia", faits, ms: Date.now() - debut }
  } catch {
    return repli("L'IA ne répond pas pour l'instant : voici le débrief calculé sans IA.")
  } finally {
    clearTimeout(minuteur)
    signalClient?.removeEventListener("abort", surAnnulation)
  }
}
