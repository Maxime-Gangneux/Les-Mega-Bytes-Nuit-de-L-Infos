"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react"

import { CHEVAUX } from "../data/reglages"
import { adapter, type Adaptation } from "../lib/adaptation"
import { graineAleatoire, mulberry32 } from "../lib/aleatoire"
import { simulerCourse, tirerPartants } from "../lib/course"
import { estimerCotesEnFond } from "../lib/cotes-fond"
import { ACCELERATION, creerRelecture, DECOMPTE, type Relecture } from "../lib/relecture"
import {
  lireDonnees,
  lireSolde,
  ouvrirManche,
  recharger,
  reglerManche,
  sAbonner,
  type Reglement,
} from "../lib/stockage"
import type { Cote, Course, Partant, ResultatPartie } from "../types"

export type Phase = "calcul" | "mise" | "en-cours" | "resultat"

export type Preparation = { partants: Partant[]; adaptation: Adaptation; cotes: Cote[] }

export type Manche = { course: Course; relecture: Relecture; pari: number; mise: number; cote: number }

const AVANT_COURSE = -DECOMPTE

async function preparer(signal: AbortSignal, surProgres: (f: number) => void): Promise<Preparation> {
  const adaptation = adapter(lireDonnees().paris)
  const partants = tirerPartants(mulberry32(graineAleatoire()), adaptation.marquages)
  const cotes = await estimerCotesEnFond(partants, graineAleatoire(), { signal, surProgres })
  return { partants, adaptation, cotes }
}

const instantaneDonnees = () => JSON.stringify(lireDonnees())

export function useJetons() {
  const solde = useSyncExternalStore(sAbonner, lireSolde, () => null)
  const brut = useSyncExternalStore(sAbonner, instantaneDonnees, () => null)
  const donnees = brut ? (JSON.parse(brut) as ReturnType<typeof lireDonnees>) : null
  return { solde, donnees, recharger }
}

export function useCourse(onPartieTerminee?: (resultat: ResultatPartie) => void) {
  const [numero, setNumero] = useState(0)
  const [phase, setPhase] = useState<Phase>("calcul")
  const [preparation, setPreparation] = useState<Preparation | null>(null)
  const [progres, setProgres] = useState(0)
  const [manche, setManche] = useState<Manche | null>(null)
  const [reglement, setReglement] = useState<Reglement | null>(null)
  const [reprise, setReprise] = useState<Reglement | null>(null)
  const [erreur, setErreur] = useState(false)
  const [temps, setTemps] = useState(AVANT_COURSE)
  /** Temps de course (secondes), lu à chaque image par la 3D. */
  const tempsRef = useRef(AVANT_COURSE)
  const verrou = useRef(false)
  /** Course suivante, préparée pendant l'affichage du résultat : « Encore » est immédiat. */
  const prochaine = useRef<{ controle: AbortController; promesse: Promise<Preparation> } | null>(null)
  const rappel = useRef(onPartieTerminee)

  useEffect(() => {
    rappel.current = onPartieTerminee
  }, [onPartieTerminee])

  const annoncer = useCallback((r: Reglement) => {
    rappel.current?.({ jeu: "course-agent", gagne: r.gagne, variationJetons: r.variation })
  }, [])

  useEffect(() => {
    const avance = prochaine.current
    prochaine.current = null
    const controle = avance?.controle ?? new AbortController()
    const { signal } = controle

    // Course interrompue par un démontage : elle est réglée maintenant.
    const ancienne = reglerManche()
    if (ancienne) {
      setReprise(ancienne)
      annoncer(ancienne)
    }

    ;(avance?.promesse ?? preparer(signal, setProgres))
      .then((p) => {
        setPreparation(p)
        setPhase("mise")
      })
      .catch(() => {
        if (!signal.aborted) setErreur(true)
      })
    return () => controle.abort()
  }, [numero, annoncer])

  const terminer = useCallback(() => {
    if (!manche) return
    const final = reglerManche()
    tempsRef.current = manche.relecture.fin
    setTemps(manche.relecture.fin)
    setReglement(final)
    setPhase("resultat")
    if (final) annoncer(final)
  }, [manche, annoncer])

  // Relecture de la course, calée sur l'horloge et non sur le nombre d'images.
  useEffect(() => {
    if (phase !== "en-cours" || !manche) return
    const { relecture } = manche
    const debut = performance.now()
    let image = 0
    const avancer = () => {
      const t = relecture.tempsCourse((performance.now() - debut) / 1000)
      tempsRef.current = t
      setTemps(Math.round(t * 12) / 12)
      image = requestAnimationFrame(avancer)
    }
    image = requestAnimationFrame(avancer)
    const fin = setTimeout(terminer, relecture.duree * 1000 + 150)
    return () => {
      cancelAnimationFrame(image)
      clearTimeout(fin)
    }
  }, [phase, manche, terminer])

  useEffect(() => {
    if (phase !== "resultat" || prochaine.current) return
    const controle = new AbortController()
    const promesse = preparer(controle.signal, setProgres)
    // L'erreur éventuelle est traitée quand la course suivante est demandée.
    promesse.catch(() => {})
    prochaine.current = { controle, promesse }
  }, [phase])

  useEffect(() => () => prochaine.current?.controle.abort(), [])

  // Après l'arrivée, les chevaux continuent de galoper derrière l'écran de résultat.
  useEffect(() => {
    if (phase !== "resultat") return
    let image = 0
    let avant = performance.now()
    const avancer = (maintenant: number) => {
      tempsRef.current += (Math.min(100, Math.max(0, maintenant - avant)) / 1000) * ACCELERATION
      avant = maintenant
      image = requestAnimationFrame(avancer)
    }
    image = requestAnimationFrame(avancer)
    return () => cancelAnimationFrame(image)
  }, [phase])

  const lancer = useCallback(
    (pari: number, mise: number): boolean => {
      if (phase !== "mise" || !preparation || verrou.current) return false
      const { partants, cotes } = preparation
      // Le tirage ne reçoit ni le pari ni la mise en cours.
      const course = simulerCourse(partants, mulberry32(graineAleatoire()))
      const cote = cotes[pari].cote
      const relecture = creerRelecture(course)
      const ouverte = ouvrirManche(
        {
          mise,
          cote,
          gagne: course.ordre[0] === pari,
          vainqueur: CHEVAUX.find((c) => c.id === partants[course.ordre[0]].id)?.nom ?? "",
        },
        partants[pari].id,
      )
      if (!ouverte) return false
      verrou.current = true
      tempsRef.current = AVANT_COURSE
      setTemps(AVANT_COURSE)
      setReprise(null)
      setManche({ course, relecture, pari, mise, cote })
      setPhase("en-cours")
      return true
    },
    [phase, preparation],
  )

  const nouvelleCourse = useCallback(() => {
    verrou.current = false
    tempsRef.current = AVANT_COURSE
    setTemps(AVANT_COURSE)
    setProgres(0)
    setManche(null)
    setReglement(null)
    setErreur(false)
    setPreparation(null)
    setPhase("calcul")
    setNumero((n) => n + 1)
  }, [])

  return {
    phase,
    preparation,
    progres,
    manche,
    reglement,
    reprise,
    erreur,
    temps,
    tempsRef: tempsRef as RefObject<number>,
    lancer,
    terminer,
    nouvelleCourse,
  }
}
