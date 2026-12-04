/**
 * Conseiller IA de la machine à sous : un algorithme local, sans modèle externe.
 *  1. Il projette l'avenir de la mise choisie (Monte-Carlo sur la loi EXACTE des gains, tirée des 8000 arrêts).
 *  2. Il lit les 10 derniers tours pour repérer les pièges classiques (poursuite des pertes, tapis,
 *     « presque gagné », séries) et les explique avec les vrais chiffres.
 * Il ne connaît jamais le prochain tour et ne le prétend pas. Fonctions pures, aléa injectable.
 */
import { PROFILS, REGLAGES } from "../data/profils"
import type { Signal } from "../../ia/debrief"
import type { LigneHistorique } from "./stockage"
import type { Alea } from "./aleatoire"
import { calculerGain, evaluer } from "./gains"
import { analyser } from "./retour"
import type { Ligne, ProfilId } from "../types"

/** Loi des cotes de ligne d'un profil : cumul pour un tirage en O(log n). Calculée une fois par profil. */
type Loi = { cotes: number[]; cumul: number[] }
const LOIS = new Map<ProfilId, Loi>()

function loi(id: ProfilId): Loi {
  const deja = LOIS.get(id)
  if (deja) return deja
  const profil = PROFILS[id]
  const comptes = new Map<number, number>()
  for (const a of profil.bande)
    for (const b of profil.bande)
      for (const c of profil.bande) {
        const cote = evaluer([a, b, c] as Ligne, profil)?.cote ?? 0
        comptes.set(cote, (comptes.get(cote) ?? 0) + 1)
      }
  const total = profil.bande.length ** 3
  const cotes = [...comptes.keys()].sort((x, y) => x - y)
  let somme = 0
  const cumul = cotes.map((c) => (somme += comptes.get(c)! / total))
  const resultat = { cotes, cumul }
  LOIS.set(id, resultat)
  return resultat
}

function tirerCote({ cotes, cumul }: Loi, u: number): number {
  let bas = 0
  let haut = cumul.length - 1
  while (bas < haut) {
    const milieu = (bas + haut) >> 1
    if (u < cumul[milieu]) haut = milieu
    else bas = milieu + 1
  }
  return cotes[bas]
}

export type Avenir = {
  tours: number
  sessions: number
  /** Part des tours qui rapportent plus que la mise (calcul exact). */
  tauxGain: number
  retour: number
  perteMoyenneTour: number
  chanceBenefice: number
  chanceRuine: number
  soldeMedian: number
}

/** Rejoue `tours` fois la même mise depuis le solde actuel, sur `sessions` sessions indépendantes. */
export function projeterAvenir(profil: ProfilId, mise: number, solde: number, alea: Alea, sessions = 2000, tours = 100): Avenir | null {
  if (mise < REGLAGES.miseMin || solde < mise) return null
  const l = loi(profil)
  const stats = analyser(PROFILS[profil])
  const finals: number[] = []
  let benefices = 0
  let ruines = 0
  for (let s = 0; s < sessions; s++) {
    let argent = solde
    for (let t = 0; t < tours; t++) {
      if (argent < mise) {
        ruines++
        break
      }
      argent -= mise
      argent += calculerGain(mise, tirerCote(l, alea()))
      if (alea() < REGLAGES.chanceFantome) argent += calculerGain(mise, REGLAGES.cadeauFantome)
    }
    if (argent > solde) benefices++
    finals.push(argent)
  }
  finals.sort((a, b) => a - b)
  return {
    tours,
    sessions,
    tauxGain: stats.tauxGain,
    retour: stats.retour,
    perteMoyenneTour: mise * (1 - stats.retour),
    chanceBenefice: benefices / sessions,
    chanceRuine: ruines / sessions,
    soldeMedian: finals[Math.floor(sessions / 2)],
  }
}

export type Remarque = { id: Signal | "bilan" | "serie"; texte: string }

const TRESORS = new Set(["A", "B", "C"])

/** Deux trésors précieux identiques sur la ligne, sans gain : le « presque gagné ». */
function presqueGagne(l: LigneHistorique): boolean {
  if (l.variation > 0 || l.symboles.length !== 3) return false
  const [a, b, c] = l.symboles
  return (b === c && TRESORS.has(b) && a !== b && a !== "W") || (a === c && TRESORS.has(a) && b !== a && b !== "W")
}

/** Habitudes du joueur sur les 10 derniers tours (historique du plus récent au plus ancien). */
export function observerJoueur(
  historique: readonly LigneHistorique[],
  { profil, mise, solde, retour, tauxGain }: { profil: ProfilId; mise: number; solde: number; retour: number; tauxGain: number },
): Remarque[] {
  const h = [...historique].reverse() // du plus ancien au plus récent
  const remarques: Remarque[] = []
  if (profil === "booster")
    remarques.push({ id: "booster", texte: "Mode Booster : les gros lots sont plus gros mais bien plus rares. Le retour moyen reste le même, seules les séries de pertes s'allongent." })

  let relances = 0
  let pertes = 0
  for (let i = 1; i < h.length; i++) {
    if (h[i - 1].variation < 0) {
      pertes++
      if (h[i].mise > h[i - 1].mise) relances++
    }
  }
  if (relances >= 2 && relances >= pertes / 3)
    remarques.push({ id: "poursuite", texte: `Tu as augmenté ta mise après une perte ${relances} fois. La machine n'a pas de mémoire : le tour suivant n'est pas « dû ». Miser plus pour se refaire accélère surtout les pertes.` })

  if (mise >= solde && solde >= 100) {
    const pct = Math.round((1 - tauxGain) * 100)
    remarques.push({ id: "tapis", texte: `Ta mise actuelle est tout ton solde : un seul tour peut tout emporter, et ${pct} % des tours ne rapportent pas plus que la mise.` })
  }

  const presque = h.filter(presqueGagne).length
  if (presque >= 1)
    remarques.push({ id: "presque-gagne", texte: `${presque} « presque gagné » sur tes derniers tours. Ils sont fréquents par construction de la bande et n'annoncent aucun gain : le prochain tour est tiré à neuf.` })

  const dernieres = h.slice(-3)
  if (dernieres.length === 3 && dernieres.every((l) => l.variation <= 0))
    remarques.push({ id: "pertes-suite", texte: "Trois tours sans gain d'affilée : c'est normal sur une machine, et c'est le bon moment pour une pause." })

  if (h.length >= 5) {
    const bilan = h.reduce((a, l) => a + l.variation, 0)
    const mises = h.reduce((a, l) => a + l.mise, 0)
    const attendu = Math.round(mises * (1 - retour))
    remarques.push({
      id: bilan > -attendu ? "chanceux" : "malchanceux",
      texte: `Sur tes ${h.length} derniers tours : ${bilan >= 0 ? "+" : ""}${bilan} jetons, pour ${attendu} jetons de perte attendue. ${bilan > -attendu ? "Tu as eu de la chance, elle ne dure pas." : "C'est la part de la maison, plus un peu de malchance."}`,
    })
  }
  return remarques
}

/** Résumé chiffré envoyé au débrief IA (nombres et identifiants seulement). */
export function chiffresDebrief(historique: readonly LigneHistorique[], avenir: Avenir | null, retour: number) {
  const chiffres: Record<string, number> = {}
  if (historique.length > 0) {
    const mises = historique.reduce((a, l) => a + l.mise, 0)
    chiffres.tours = historique.length
    chiffres.bilan = historique.reduce((a, l) => a + l.variation, 0)
    chiffres.perteAttendue = Math.round(mises * (1 - retour))
  }
  if (avenir) {
    chiffres.tauxGain = avenir.tauxGain
    chiffres.chanceBenefice = avenir.chanceBenefice
    chiffres.chanceRuine = avenir.chanceRuine
  }
  return chiffres
}
