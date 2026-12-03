/**
 * Simulation de la course. Chaque cheval est un agent autonome : son jockey gère l'allure,
 * l'énergie, l'aspiration et les dépassements. Sert aux cotes comme à la vraie course.
 */
import { CHEVAUX, COURSE, PISTE } from "../data/reglages"
import type { Course, EtatCheval, Evenement, Partant, Style } from "../types"
import type { Alea } from "./aleatoire"
import { dansUnVirage, LONGUEUR } from "./piste"

/** Allure voulue selon le style : [départ, milieu, fin]. */
const ALLURES: Record<Style, [number, number, number]> = {
  fonceur: [1.065, 1.0, 0.992],
  regulier: [1.012, 1.012, 1.018],
  finisseur: [0.974, 0.994, 1.09],
}

const COULOIRS = [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6]

export function tirerPartants(alea: Alea, marquages: Record<string, number>): Partant[] {
  const ordre = CHEVAUX.map((c) => ({ c, tri: alea() })).sort((a, b) => a.tri - b.tri)
  return ordre.map(({ c }, i) => ({
    ...c,
    numero: i + 1,
    forme: alea() * 2 - 1,
    marquage: marquages[c.id] ?? 0,
    couloirDepart: COULOIRS[i],
  }))
}

type Coureur = EtatCheval & {
  energie: number
  elan: number
  reaction: number
  boost: number
  gene: number
  /** Réussite du jour : inconnue des parieurs, tirée avec la course. */
  jour: number
}

export function simulerCourse(partants: Partant[], alea: Alea, detail = true): Course {
  const dt = COURSE.pas
  const coureurs: Coureur[] = partants.map((p) => ({
    s: 0,
    couloir: p.couloirDepart,
    v: 0,
    energie: 1,
    elan: 0,
    reaction: alea() * 0.5,
    boost: 0,
    gene: 0,
    jour: (alea() + alea() - 1) * 0.048,
  }))
  const images: EtatCheval[][] = []
  const evenements: Evenement[] = [{ t: 0, type: "depart", cheval: 0 }]
  const temps = partants.map(() => 0)
  let arrives = 0
  let tete = -1
  let derniereTete = 0
  let miCourse = false
  let ligneDroite = false
  let finTous = 0
  const { longueurCheval: encombrement, largeurCheval: largeur } = COURSE

  const noter = (e: Evenement) => detail && evenements.push(e)
  const copier = () => coureurs.map(({ s, couloir, v }) => ({ s, couloir, v }))
  if (detail) images.push(copier())

  /** Vrai si `c` peut se décaler vers `couloir` sans entrer dans un autre cheval. */
  const peutAller = (c: Coureur, couloir: number) =>
    coureurs.every(
      (o) =>
        o === c ||
        Math.abs(o.s - c.s) >= encombrement ||
        Math.abs(o.couloir - couloir) >= largeur ||
        Math.abs(o.couloir - couloir) >= Math.abs(o.couloir - c.couloir),
    )

  const tour = coureurs.map((_, i) => i)

  for (let k = 1; k * dt <= COURSE.dureeMax; k++) {
    const t = k * dt
    if (arrives === partants.length) {
      finTous ||= t
      // Les cotes n'ont pas besoin de la suite ; l'affichage, si.
      if (!detail || t > finTous + COURSE.prolongation) break
    }
    // Les chevaux de tête avancent d'abord : ceux de derrière se calent sur leur nouvelle position.
    // Tri par insertion : l'ordre change peu d'un pas à l'autre.
    for (let a = 1; a < tour.length; a++) {
      for (let b = a; b > 0 && coureurs[tour[b]].s > coureurs[tour[b - 1]].s; b--) {
        ;[tour[b], tour[b - 1]] = [tour[b - 1], tour[b]]
      }
    }
    for (const i of tour) {
      const c = coureurs[i]
      const p = partants[i]
      if (t < c.reaction) continue
      const f = c.s / LONGUEUR
      const allure = ALLURES[p.style][f < 0.3 ? 0 : f < 0.72 ? 1 : 2]

      // Aléas de course.
      c.elan = c.elan * 0.97 + (alea() - 0.5) * 0.015
      if (!temps[i] && c.boost <= 0 && alea() < 0.003 + 0.002 * p.acceleration) {
        c.boost = 1.6
        noter({ t, type: "acceleration", cheval: i })
      }
      if (!temps[i] && c.gene <= 0 && alea() < 0.0005 + 0.0012 * p.marquage) {
        c.gene = 1
        noter({ t, type: "faux-pas", cheval: i })
      }

      let cible =
        COURSE.vitesse *
        allure *
        (1 + (p.vitesse - 0.6) * 0.045 + p.forme * 0.009 - p.marquage * 0.012 + c.jour + c.elan)
      if (f > 0.74) cible *= 1 + p.acceleration * 0.05 * Math.min(1, c.energie * 3)
      if (c.energie < 0.25) cible *= 0.9 + c.energie * 0.4
      if (c.boost > 0) cible *= 1.09
      if (c.gene > 0) cible *= 0.84
      // Poteau franchi : tous reprennent le même galop.
      if (temps[i]) cible = COURSE.vitesse * 0.96
      c.boost -= dt
      c.gene -= dt

      // Perception des autres : aspiration, cheval qui bouche le passage, couloir libre.
      let abrite = false
      let devant: Coureur | null = null
      let libreInterieur = true
      let libreExterieur = true
      for (let j = 0; j < coureurs.length; j++) {
        if (j === i) continue
        const o = coureurs[j]
        const ds = o.s - c.s
        const dl = o.couloir - c.couloir
        if (Math.abs(ds) > 6) continue
        if (ds > 1 && Math.abs(dl) < 1.2) abrite = true
        if (ds > 0 && ds < encombrement + 1.5 && Math.abs(dl) < largeur) devant = o
        if (Math.abs(ds) < encombrement + 0.4) {
          if (dl < -0.1 && dl > -(largeur + 0.5)) libreInterieur = false
          if (dl > 0.1 && dl < largeur + 0.5) libreExterieur = false
        }
      }
      let lateral = 0
      if (devant && cible > devant.v) {
        if (libreExterieur && c.couloir < PISTE.demiLargeur - 0.9) lateral = 2.2
        else if (libreInterieur && c.couloir > -PISTE.demiLargeur + 0.9) lateral = -2.2
        else cible = Math.min(cible, devant.v * 0.995)
      } else if (libreInterieur && c.couloir > -PISTE.demiLargeur + 0.8) {
        lateral = -0.7
      }
      if (lateral && peutAller(c, c.couloir + lateral * dt)) c.couloir += lateral * dt

      c.energie = Math.max(
        0,
        c.energie - (dt * 0.027 * allure ** 6 * (abrite ? 0.72 : 1)) / (0.55 + p.endurance * 0.75),
      )
      c.v += (cible - c.v) * Math.min(1, dt * (0.9 + p.acceleration * 0.9))

      // En virage, l'extérieur fait parcourir plus de chemin.
      const rendement = dansUnVirage(c.s) ? PISTE.rayon / (PISTE.rayon + c.couloir * 0.09) : 1
      const avant = c.s
      c.s += c.v * dt * rendement
      // Collision impossible : on ne dépasse jamais la croupe d'un cheval situé sur la même ligne.
      for (const o of coureurs) {
        if (o === c || o.s < avant || Math.abs(o.couloir - c.couloir) >= largeur) continue
        const limite = Math.max(avant, o.s - encombrement)
        if (c.s > limite && o.s - avant >= encombrement - 1e-6) {
          c.s = limite
          c.v = Math.min(c.v, o.v)
        }
      }
      if (avant < LONGUEUR && c.s >= LONGUEUR) {
        temps[i] = t - dt + (dt * (LONGUEUR - avant)) / (c.s - avant)
        arrives++
        noter({ t, type: "arrivee", cheval: i })
      }
    }

    if (!detail) continue
    images.push(copier())
    const meneur = coureurs.reduce((m, c, i) => (c.s > coureurs[m].s ? i : m), 0)
    if (arrives === 0 && t > 2 && meneur !== tete && t - derniereTete > 1.2) {
      tete = meneur
      derniereTete = t
      noter({ t, type: "tete", cheval: meneur })
    }
    if (!miCourse && coureurs[meneur].s > LONGUEUR / 2) {
      miCourse = true
      noter({ t, type: "mi-course", cheval: meneur })
    }
    if (!ligneDroite && coureurs[meneur].s > LONGUEUR - PISTE.droite + PISTE.apresArrivee) {
      ligneDroite = true
      noter({ t, type: "ligne-droite", cheval: meneur })
    }
  }

  // Un cheval non arrivé est classé selon la distance parcourue.
  const rang = (i: number) => temps[i] || COURSE.dureeMax + LONGUEUR - coureurs[i].s
  const ordre = partants.map((_, i) => i).sort((a, b) => rang(a) - rang(b))
  return { images, ordre, temps: temps.map((_, i) => rang(i)), evenements }
}

export const estPhotoFinish = (c: Course) => c.temps[c.ordre[1]] - c.temps[c.ordre[0]] < COURSE.ecartPhoto
