"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import {
  gainPour,
  instabilite,
  type IssueManche,
  miseValide,
  MULTIPLICATEUR_DEPART,
  multiplicateurA,
  resoudreManche,
  seuilAutoValide,
  tempsPour,
  tirerPointEffondrement,
} from "../lib/crash"
import { ajouterJetons, recevoirJetonsSiVide, useJetons } from "../lib/jetons"
import type { JeuProps, PartieHistorique, PhaseCrash } from "../types"
import { ReglesCrash } from "./regles-crash"
import { TrouNoirCanvas } from "./trou-noir-canvas"

const NOM_JEU = "black-hole-crash"
const MISES_RAPIDES = [10, 50, 100, 250]
const TAILLE_HISTORIQUE = 8

const abonnerMouvement = (fn: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  mq.addEventListener("change", fn)
  return () => mq.removeEventListener("change", fn)
}
const lireMouvement = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

const formaterMult = (m: number) => `×${m.toFixed(2).replace(".", ",")}`

/** Jeu 3 — Black Hole Crash : encaissez avant l'effondrement du trou noir. */
export function BlackHoleCrash({ className, onPartieTerminee, onQuitter }: JeuProps) {
  const solde = useJetons()
  const reduireMouvement = useSyncExternalStore(abonnerMouvement, lireMouvement, () => false)

  const [phase, setPhase] = useState<PhaseCrash>("attente")
  const [miseTexte, setMiseTexte] = useState("50")
  const [autoActif, setAutoActif] = useState(false)
  const [autoTexte, setAutoTexte] = useState("2")
  const [multAffiche, setMultAffiche] = useState(MULTIPLICATEUR_DEPART)
  const [issue, setIssue] = useState<IssueManche | null>(null)
  const [historique, setHistorique] = useState<PartieHistorique[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  const multRef = useRef(MULTIPLICATEUR_DEPART)
  const instabRef = useRef(0)
  const phaseRef = useRef<PhaseCrash>("attente")
  const rafRef = useRef(0)
  const debutRef = useRef(0)
  const effondrementRef = useRef(1)
  const miseRef = useRef(0)
  const compteurRef = useRef(0)
  const callbackRef = useRef(onPartieTerminee)

  useEffect(() => {
    callbackRef.current = onPartieTerminee
  }, [onPartieTerminee])

  const changerPhase = (p: PhaseCrash) => {
    phaseRef.current = p
    setPhase(p)
  }

  const terminer = useCallback((encaisseA: number | null) => {
    cancelAnimationFrame(rafRef.current)
    const mise = miseRef.current
    const resultat = resoudreManche(mise, effondrementRef.current, encaisseA)
    if (resultat.gain > 0) ajouterJetons(resultat.gain)
    multRef.current = resultat.multiplicateur
    instabRef.current = instabilite(resultat.multiplicateur)
    setMultAffiche(resultat.multiplicateur)
    setIssue(resultat)
    compteurRef.current += 1
    const entree: PartieHistorique = {
      id: compteurRef.current,
      mise,
      multiplicateur: resultat.multiplicateur,
      gagne: resultat.gagne,
      variation: resultat.variation,
    }
    setHistorique((h) => [entree, ...h].slice(0, TAILLE_HISTORIQUE))
    phaseRef.current = resultat.gain > 0 ? "encaisse" : "effondre"
    setPhase(phaseRef.current)
    callbackRef.current?.({ jeu: NOM_JEU, gagne: resultat.gagne, variationJetons: resultat.variation })
  }, [])

  const demarrer = () => {
    const mise = Number(miseTexte)
    if (!miseValide(mise, solde)) {
      setErreur(`La mise doit être un nombre entier de jetons entre 1 et ${solde}.`)
      return
    }
    let seuil: number | null = null
    if (autoActif) {
      seuil = Number(autoTexte.replace(",", "."))
      if (!seuilAutoValide(seuil)) {
        setErreur("Le multiplicateur d'encaissement automatique doit être compris entre 1,01 et 1000.")
        return
      }
    }
    setErreur(null)
    setIssue(null)
    ajouterJetons(-mise)
    miseRef.current = mise
    effondrementRef.current = tirerPointEffondrement()
    const tEffondrement = tempsPour(effondrementRef.current)
    const tAuto = seuil !== null && seuil < effondrementRef.current ? tempsPour(seuil) : Infinity
    multRef.current = MULTIPLICATEUR_DEPART
    instabRef.current = 0
    setMultAffiche(MULTIPLICATEUR_DEPART)
    debutRef.current = performance.now()
    changerPhase("en-cours")

    const boucle = (maintenant: number) => {
      const t = (maintenant - debutRef.current) / 1000
      if (t >= tAuto && seuil !== null) return terminer(seuil)
      if (t >= tEffondrement) return terminer(null)
      const m = multiplicateurA(t)
      multRef.current = m
      instabRef.current = instabilite(m)
      setMultAffiche(m)
      rafRef.current = requestAnimationFrame(boucle)
    }
    rafRef.current = requestAnimationFrame(boucle)
  }

  const encaisser = () => {
    if (phaseRef.current !== "en-cours") return
    const t = (performance.now() - debutRef.current) / 1000
    if (t >= tempsPour(effondrementRef.current)) return terminer(null)
    terminer(Math.floor(multiplicateurA(t) * 100) / 100)
  }

  // Démontage : stoppe la boucle ; une manche en cours est remboursée (aucune perte silencieuse).
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current)
      if (phaseRef.current === "en-cours") ajouterJetons(miseRef.current)
    }
  }, [])

  const enCours = phase === "en-cours"
  const mise = Number(miseTexte)
  const gainPotentiel = enCours ? gainPour(miseRef.current, multAffiche) : null

  let annonce = ""
  if (issue && phase === "encaisse") {
    annonce = `Encaissé à ${formaterMult(issue.multiplicateur)} : ${issue.gain} jetons récupérés, soit ${issue.variation >= 0 ? "+" : ""}${issue.variation}.`
  } else if (issue && phase === "effondre") {
    annonce = `Le trou noir s'est effondré à ${formaterMult(issue.multiplicateur)}. Mise perdue : ${-issue.variation} jetons.`
  }

  return (
    <section
      aria-label="Black Hole Crash"
      className={cn("flex size-full min-h-[480px] flex-col gap-3 overflow-auto", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold">Black Hole Crash</h2>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" aria-label={`Solde : ${solde} jetons`}>
            {solde} jetons
          </Badge>
          {onQuitter && (
            <Button variant="outline" size="sm" onClick={onQuitter}>
              Quitter
            </Button>
          )}
        </div>
      </div>

      <div className="relative min-h-[220px] flex-1 overflow-hidden rounded-xl border bg-black">
        <TrouNoirCanvas
          phase={phase}
          multiplicateurRef={multRef}
          instabiliteRef={instabRef}
          reduireMouvement={reduireMouvement}
        />
        <div className="pointer-events-none absolute inset-x-0 top-3 flex flex-col items-center gap-1 text-center">
          <span
            aria-hidden="true"
            className={cn(
              "font-mono text-4xl font-bold tabular-nums text-white drop-shadow sm:text-5xl",
              phase === "effondre" && "text-red-400",
              phase === "encaisse" && "text-emerald-300",
            )}
          >
            {formaterMult(multAffiche)}
          </span>
          {gainPotentiel !== null && (
            <span aria-hidden="true" className="text-sm text-white/80">
              Gain si vous encaissez : {gainPotentiel} jetons
            </span>
          )}
          {phase === "effondre" && <span className="text-sm font-semibold text-red-300">Effondrement !</span>}
          {phase === "encaisse" && <span className="text-sm font-semibold text-emerald-200">Encaissé</span>}
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {enCours ? "Partie en cours." : annonce}
      </p>
      {!enCours && annonce && (
        <p aria-hidden="true" className="text-center text-sm font-medium">
          {annonce}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor="bhc-mise">Mise (jetons)</Label>
          <input
            id="bhc-mise"
            type="number"
            inputMode="numeric"
            min={1}
            max={solde}
            step={1}
            value={miseTexte}
            disabled={enCours}
            onChange={(e) => setMiseTexte(e.target.value)}
            className="h-9 w-28 rounded-md border bg-background px-2 text-sm disabled:opacity-50"
          />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Mises rapides">
          {MISES_RAPIDES.map((m) => (
            <Button key={m} type="button" variant="outline" size="sm" disabled={enCours || m > solde} onClick={() => setMiseTexte(String(m))}>
              {m}
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="bhc-auto" className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={autoActif}
              disabled={enCours}
              onChange={(e) => setAutoActif(e.target.checked)}
              aria-label="Activer l'encaissement automatique"
            />
            Encaisser auto à ×
          </Label>
          <input
            id="bhc-auto"
            type="text"
            inputMode="decimal"
            value={autoTexte}
            disabled={enCours || !autoActif}
            onChange={(e) => setAutoTexte(e.target.value)}
            className="h-9 w-24 rounded-md border bg-background px-2 text-sm disabled:opacity-50"
          />
        </div>
        <div className="ml-auto flex gap-2">
          {enCours ? (
            <Button size="lg" onClick={encaisser} autoFocus>
              Encaisser
            </Button>
          ) : solde === 0 ? (
            <Button size="lg" onClick={() => recevoirJetonsSiVide()}>
              Recevoir des jetons
            </Button>
          ) : (
            <Button size="lg" onClick={demarrer} disabled={!Number.isFinite(mise)}>
              {phase === "attente" ? "Miser et lancer" : "Rejouer"}
            </Button>
          )}
        </div>
      </div>
      {erreur && (
        <p role="alert" className="text-sm text-destructive">
          {erreur}
        </p>
      )}

      {historique.length > 0 && (
        <div>
          <h3 className="text-sm font-medium">Dernières parties</h3>
          <ul className="mt-1 flex flex-wrap gap-2 text-sm">
            {historique.map((p) => (
              <li key={p.id}>
                <Badge variant={p.gagne ? "default" : "destructive"}>
                  {p.gagne ? "Gagné" : "Perdu"} {formaterMult(p.multiplicateur)} ({p.variation >= 0 ? "+" : ""}
                  {p.variation})
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ReglesCrash />
    </section>
  )
}
