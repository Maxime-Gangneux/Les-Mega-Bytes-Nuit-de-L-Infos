"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"

import { DUREE_EFFET, type Spectacle } from "../components/scene/etat"
import { PRIX_INTERDIT, type Evenement } from "../data/evenements"
import { PROFILS } from "../data/profils"
import { graineAleatoire, mulberry32 } from "../lib/aleatoire"
import { angleA, PAS, planifier } from "../lib/animation"
import { repliquer } from "../lib/bavard"
import type { Audio5 } from "../lib/sons"
import { appuyerInterdit, lireDonnees, lireSolde, ouvrirTour, reglerTour, sAbonner, type Reglement } from "../lib/stockage"
import { tirerEvenement, tirerTour } from "../lib/tirage"
import type { ResultatPartie, Tour } from "../types"

export type Phase = "attente" | "tourne" | "resultat"

const ANGLES_DEPART = [3 * PAS, 7 * PAS, 11 * PAS]
const instantane = () => JSON.stringify(lireDonnees())

export function useStock() {
  const solde = useSyncExternalStore(sAbonner, lireSolde, () => null)
  const brut = useSyncExternalStore(sAbonner, instantane, () => null)
  return { solde, donnees: brut ? (JSON.parse(brut) as ReturnType<typeof lireDonnees>) : null }
}

type Options = { audio: () => Audio5 | null; reduit: boolean; onPartieTerminee?: (r: ResultatPartie) => void }

export function useMachine({ audio, reduit, onPartieTerminee }: Options) {
  const [phase, setPhase] = useState<Phase>("attente")
  const [tour, setTour] = useState<Tour | null>(null)
  const [reglement, setReglement] = useState<Reglement | null>(null)
  const [evenement, setEvenement] = useState<Evenement | null>(null)
  const [message, setMessage] = useState("Bonjour. Je suis une machine très sérieuse.")
  /** Copie des angles pour l'affichage 2D. */
  const [vue, setVue] = useState(ANGLES_DEPART)
  const spectacle = useRef<Spectacle>({ angles: [...ANGLES_DEPART], temps: 0, plan: null, tour: null, resultat: false, effet: null, debutEffet: 0, secousse: 0 })
  const verrou = useRef(false)
  const compteur = useRef(0)
  const rappel = useRef(onPartieTerminee)

  useEffect(() => {
    rappel.current = onPartieTerminee
  }, [onPartieTerminee])

  const annoncer = useCallback((r: Reglement) => {
    rappel.current?.({ jeu: "machine-a-sous", gagne: r.variation > 0, variationJetons: r.variation })
  }, [])

  // Tour interrompu par un démontage : réglé maintenant.
  useEffect(() => {
    const ancien = reglerTour()
    if (!ancien) return
    setMessage(`Tu étais parti au milieu d'un tour. Réglé : ${ancien.variation > 0 ? "+" : ""}${ancien.variation} jetons.`)
    annoncer(ancien)
  }, [annoncer])

  const terminer = useCallback(
    (joue: Tour) => {
      audio()?.moteur(0)
      const r = reglerTour()
      const s = spectacle.current
      if (s.plan) s.angles = s.plan.rouleaux.map((x) => x.arrivee)
      s.resultat = true
      setVue([...s.angles])
      setReglement(r)
      setPhase("resultat")
      verrou.current = false
      const ratio = joue.gain / joue.mise
      if (joue.gain < joue.mise) audio()?.perdu()
      else {
        audio()?.gagne(ratio >= 40 ? 3 : ratio >= 6 ? 2 : 1)
        s.secousse = ratio > 1 ? Math.min(0.8, ratio / 20) : 0
      }
      if (r) {
        setMessage(repliquer(joue, r.pertes, compteur.current++))
        annoncer(r)
      }
    },
    [audio, annoncer],
  )

  // Animation des rouleaux, calée sur l'horloge.
  useEffect(() => {
    if (phase !== "tourne" || !tour) return
    const s = spectacle.current
    const plan = s.plan
    if (!plan) return
    const debut = performance.now()
    let image = 0
    let dernierCran = 0
    let dernierSon = 0
    const arretes = [false, false, false]
    let annonce = false
    let derniereVue = 0
    const avancer = () => {
      const t = (performance.now() - debut) / 1000
      s.temps = t
      s.angles = plan.rouleaux.map((r) => angleA(r, t))
      // La 3D lit la référence à chaque image ; seul le repli 2D a besoin d'un nouveau rendu.
      if (t - derniereVue > 0.08) {
        derniereVue = t
        setVue([...s.angles])
      }
      const libre = plan.rouleaux.findIndex((r) => t < r.duree)
      audio()?.moteur(plan.rouleaux.filter((r) => t < r.duree * 0.9).length)
      if (libre >= 0) {
        const cran = Math.floor(s.angles[libre] / PAS)
        if (cran !== dernierCran && t - dernierSon > 0.05) {
          audio()?.cran(libre)
          dernierSon = t
        }
        dernierCran = cran
      }
      plan.rouleaux.forEach((r, i) => {
        if (arretes[i] || t < r.duree * 0.93) return
        arretes[i] = true
        audio()?.arret(i)
        if (!reduit) s.secousse = Math.max(s.secousse, 0.14)
      })
      if (plan.suspense && !annonce && arretes[1]) {
        annonce = true
        audio()?.suspense(plan.rouleaux[2].duree - t)
      }
      if (t < plan.duree) image = requestAnimationFrame(avancer)
    }
    image = requestAnimationFrame(avancer)
    // Le minuteur règle le tour même si l'onglet n'est plus dessiné.
    const fin = setTimeout(() => terminer(tour), plan.duree * 1000)
    return () => {
      cancelAnimationFrame(image)
      clearTimeout(fin)
      audio()?.moteur(0)
    }
  }, [phase, tour, audio, reduit, terminer])

  useEffect(() => {
    if (!evenement) return
    const fin = setTimeout(() => {
      spectacle.current.effet = null
      setEvenement(null)
    }, DUREE_EFFET)
    return () => clearTimeout(fin)
  }, [evenement])

  const lancer = useCallback(
    (mise: number): boolean => {
      if (verrou.current || evenement) return false
      const profil = lireDonnees().profil
      const nouveau = ouvrirTour(
        mise,
        () => tirerTour(profil, mise, mulberry32(graineAleatoire())),
        (t) => t.arrets.map((i) => PROFILS[t.profil].bande[i]).join(""),
      )
      if (!nouveau) return false
      verrou.current = true
      const s = spectacle.current
      s.plan = planifier(nouveau, s.angles, reduit)
      s.tour = nouveau
      s.temps = 0
      s.resultat = false
      s.secousse = reduit ? 0 : 0.55
      audio()?.lancement()
      if (nouveau.fantome) audio()?.fantome()
      setMessage(
        nouveau.fantome ? "👻 Tour hanté… un petit cadeau t'attend." : nouveau.gravite ? "🙃 Gravité inversée !" : nouveau.rebelle !== null ? "😈 Un rouleau fait sa tête de mule." : "Ça tourne…",
      )
      setTour(nouveau)
      setReglement(null)
      setPhase("tourne")
      return true
    },
    [audio, reduit, evenement],
  )

  const interdit = useCallback(() => {
    if (verrou.current || evenement) return
    const tire = tirerEvenement(mulberry32(graineAleatoire()))
    if (!appuyerInterdit(PRIX_INTERDIT, tire.gain)) return
    const s = spectacle.current
    s.effet = tire.id
    s.debutEffet = performance.now()
    s.resultat = false
    s.secousse = reduit ? 0 : 1
    audio()?.interdit(tire.id)
    setPhase("attente")
    setMessage(`${tire.message} (−${PRIX_INTERDIT}${tire.gain ? `, +${tire.gain}` : ""} jetons)`)
    setEvenement(tire)
  }, [audio, reduit, evenement])

  /** Retire le résultat affiché (changement de profil ou de mise). */
  const effacer = useCallback(() => {
    if (verrou.current) return
    spectacle.current.resultat = false
    spectacle.current.tour = null
    spectacle.current.plan = null
    setTour(null)
    setReglement(null)
    setPhase("attente")
  }, [])

  return { phase, tour, reglement, evenement, message, vue, spectacle, lancer, interdit, effacer }
}
