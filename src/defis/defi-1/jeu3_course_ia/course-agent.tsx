"use client"

/** Jeu 3 — Course de l'IA (`course-agent`) : composant autonome, remplit son conteneur. */
import { useCallback, useMemo, useRef, useState } from "react"

import { cn } from "@/lib/utils"

import { JetonsJetes, type LotJete } from "../components/jetons-jetes"
import { DebriefIA } from "../components/debrief-ia"
import { composerPile } from "../components/pile"

import { Direct } from "./components/direct"
import { decimal, pourcent } from "./components/formes"
import { Guichet } from "./components/guichet"
import { Piste } from "./components/piste"
import { Resultat } from "./components/resultat"
import styles from "./course.module.css"
import { CHEVAUX, COTES, JETONS } from "./data/reglages"
import { useBandeSon } from "./hooks/use-bande-son"
import { useCompteur } from "./hooks/use-compteur"
import { useCourse, useJetons } from "./hooks/use-course"
import { useMouvementReduit, useVisible, useWebgl } from "./hooks/use-environnement"
import { commenter } from "./lib/commentaires"
import { resumerPourDebrief } from "./lib/debrief"
import { rechargePossible } from "./lib/jetons"
import type { JeuProps } from "./types"

const bouton = "h-9 rounded-full border border-white/20 bg-white/5 px-3 text-sm hover:bg-white/15"

export function CourseAgent({ className, onPartieTerminee, onQuitter }: JeuProps) {
  const course = useCourse(onPartieTerminee)
  const { solde, donnees, recharger } = useJetons()
  const { phase, preparation, manche, reglement, reprise, temps } = course

  /** Le cheval choisi est mémorisé d'une course à l'autre : rejouer tient en un clic. */
  const [choix, setChoix] = useState<string | null>(null)
  const [mise, setMise] = useState(50)

  const racine = useRef<HTMLDivElement>(null)
  const contenu = useRef<HTMLDivElement>(null)
  const [lot, setLot] = useState<LotJete | null>(null)
  const finLot = useCallback(() => setLot(null), [])
  const zone = useRef<HTMLDivElement>(null)
  const visible = useVisible(zone)
  const mouvementReduit = useMouvementReduit()
  const webgl = useWebgl()

  const partants = preparation?.partants
  const indice = partants?.findIndex((p) => p.id === choix) ?? -1
  const pari = indice < 0 ? null : indice
  const miseJouee = solde === null ? mise : Math.max(JETONS.miseMin, Math.min(mise, solde))

  const deroulement = manche?.course
  const commentaires = useMemo(
    () => (deroulement && partants ? commenter(deroulement, partants) : []),
    [deroulement, partants],
  )
  const commentaire = phase === "en-cours" && temps > 0 ? (commentaires.findLast((c) => c.t <= temps) ?? null) : null
  const son = useBandeSon({ phase, temps, manche, reglement, visible })

  // Le gain n'entre dans le solde qu'au règlement de la course.
  const soldeAffiche = useCompteur(solde ?? JETONS.depart, !mouvementReduit)
  const favori = preparation?.adaptation.favori
  const cleHistorique = JSON.stringify(donnees?.historique ?? [])
  const demandeDebrief = useMemo(
    () => ({ jeu: "course" as const, ...resumerPourDebrief(JSON.parse(cleHistorique), preparation?.adaptation) }),
    [cleHistorique, preparation?.adaptation],
  )

  const montrerPiste = () => racine.current?.scrollTo({ top: 0 })

  const lancer = () => {
    if (pari === null) return
    // Positions mesurées avant le lancement, pendant que le guichet est encore affiché.
    const depart = contenu.current?.querySelector<HTMLElement>('[aria-label="Mise"] [aria-pressed="true"]')
    const ancre = contenu.current?.getBoundingClientRect()
    const arrivee = zone.current?.getBoundingClientRect()
    if (!course.lancer(pari, miseJouee)) return
    if (depart && ancre && arrivee) {
      const d = depart.getBoundingClientRect()
      // Les jetons sont jetés vers la piste, comme ils le sont dans le trou noir du jeu 1.
      setLot({
        id: Date.now(),
        valeurs: composerPile(miseJouee),
        depart: { x: d.left + d.width / 2 - ancre.left, y: d.top + d.height / 2 - ancre.top },
        arrivee: { x: arrivee.left + arrivee.width / 2 - ancre.left, y: arrivee.top + arrivee.height / 2 - ancre.top },
      })
    }
    son.mise()
    montrerPiste()
  }

  const suivante = () => {
    course.nouvelleCourse()
    montrerPiste()
  }

  return (
    <div ref={racine} onPointerDownCapture={son.amorcer} onKeyDownCapture={son.amorcer} className={cn("@container dark relative h-full w-full overflow-auto text-white", styles.racine, className)}>
      <div ref={contenu} className="relative mx-auto flex max-w-5xl flex-col gap-2.5 p-3">
        <JetonsJetes lot={lot} onFini={finLot} />
        <header className="flex flex-wrap items-center gap-2">
          <h2 className={cn("font-heading mr-auto text-2xl font-black uppercase italic @2xl:text-3xl", styles.or)}>Course de l&apos;IA</h2>
          {!!donnees?.serie && <p className="rounded-full bg-orange-600 px-3 py-1 text-sm font-black">🔥 {donnees.serie}</p>}
          <p className="rounded-full bg-black/50 px-4 py-1 text-lg font-black text-amber-300 tabular-nums ring-1 ring-amber-300/60">
            🪙 {solde === null ? "…" : soldeAffiche}
            <span className="sr-only"> jetons</span>
          </p>
          {onQuitter && (
            <button type="button" className={bouton} onClick={onQuitter}>
              Quitter
            </button>
          )}
        </header>

        <div ref={zone} className="relative aspect-[4/5] max-h-[34rem] w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xl ring-1 ring-white/15 @lg:aspect-[4/3] @3xl:aspect-video">
          {preparation ? (
            <Piste
              partants={preparation.partants}
              course={manche?.course ?? null}
              tempsRef={course.tempsRef}
              temps={temps}
              pari={manche?.pari ?? pari}
              anime={!mouvementReduit}
              visible={visible}
              mode3d={webgl}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center" role="status">
              {course.erreur ? (
                <>
                  <p>Le calcul des cotes a échoué.</p>
                  <button type="button" className={bouton} onClick={suivante}>
                    Réessayer
                  </button>
                </>
              ) : (
                <>
                  <p className="font-bold">🏇 Les chevaux entrent en piste…</p>
                  <progress value={course.progres} max={1} aria-label="Calcul des cotes" className="w-1/2 accent-amber-400" />
                </>
              )}
            </div>
          )}
          {phase === "en-cours" && manche && preparation && (
            <Direct partants={preparation.partants} manche={manche} temps={temps} commentaire={commentaire} surPasser={course.terminer} />
          )}
          <div aria-live="polite">
            {phase === "resultat" && manche && preparation && reglement && (
              <Resultat partants={preparation.partants} manche={manche} reglement={reglement} anime={!mouvementReduit} surSuite={suivante} />
            )}
          </div>
          {phase === "resultat" && !reglement && (
            <button type="button" className={cn(bouton, "absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70")} onClick={suivante}>
              Course suivante
            </button>
          )}
        </div>

        {reprise && (
          <p role="status" className="text-center text-sm">
            Course interrompue réglée : {reprise.variation > 0 ? "+" : ""}
            {reprise.variation} jetons.
          </p>
        )}

        {solde !== null && phase === "mise" && rechargePossible(solde) ? (
          <button type="button" onClick={recharger} className={cn(styles.bouton, "rounded-2xl px-5 py-3 text-lg font-black")}>
            🎁 Recharger {JETONS.recharge} jetons gratuits
          </button>
        ) : (
          phase === "mise" && preparation && solde !== null && (
            <Guichet preparation={preparation} solde={solde} pari={pari} mise={miseJouee} surPari={(i) => { setChoix(preparation.partants[i].id); son.choix() }} surMise={(v) => { setMise(v); son.pose() }} surLancer={lancer} />
          )
        )}

        {!!donnees?.historique.length && (
          <ol className="flex items-center gap-1.5 overflow-hidden text-xs" aria-label="Derniers résultats">
            {donnees.historique.map((l, i) => {
              const c = CHEVAUX.find((x) => x.nom === l.vainqueur)
              return (
                <li key={i} className={cn("flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-bold tabular-nums", l.variation > 0 ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-white/60")} title={`Vainqueur : ${l.vainqueur}`}>
                  <span className="size-2.5 rounded-full" style={{ background: c?.casaque }} aria-hidden />
                  <span className="sr-only">{l.vainqueur} </span>
                  {l.variation > 0 ? "+" : ""}
                  {l.variation}
                </li>
              )
            })}
          </ol>
        )}

        {phase === "mise" && !!donnees?.historique.length && <DebriefIA demande={demandeDebrief} />}

        <details className="text-xs text-white/60">
          <summary className="cursor-pointer">Comment ça marche ?</summary>
          <p className="mt-1">
            Choisissez un cheval : s&apos;il gagne, vous touchez mise × cote. Probabilités estimées par {COTES.simulations.toLocaleString("fr-FR")}{" "}
            simulations, retour théorique {pourcent(JETONS.retour)} (moindre sur les très gros outsiders, cotes limitées à {decimal(COTES.coteMax)}).
            L&apos;IA des jockeys rivaux gêne (👁) les chevaux que vous avez souvent joués
            {favori ? ` : en ce moment ${CHEVAUX.find((c) => c.id === favori.id)?.nom}` : ""}, sans jamais connaître votre pari en cours. Jetons fictifs, aucun argent réel.
          </p>
        </details>
      </div>
    </div>
  )
}
