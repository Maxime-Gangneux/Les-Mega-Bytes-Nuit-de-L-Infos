"use client"

/**
 * Course de l'IA, version borne du Casino Chronos : plein écran, console de mise « casino haut de gamme ».
 *
 * Les mécaniques sont exactement celles du jeu du défi 1 (tirage, cotes, solde partagé, historique, sons,
 * piste 3D, direct, résultat) : on réutilise ses hooks et composants sans les modifier. Seuls la mise en
 * page et l'interface de mise sont propres au casino 3D. La page /defis/defi-1 garde l'interface d'origine.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Eye, Info, LogOut, RotateCcw, X } from "lucide-react"

import { Jeton, PileJetons } from "@/defis/defi-1/components/jeton"
import { JetonsJetes, type LotJete } from "@/defis/defi-1/components/jetons-jetes"
import { composerPile } from "@/defis/defi-1/components/pile"
import { Casaque } from "@/defis/defi-1/jeu3_course_ia/components/casaque"
import { Direct } from "@/defis/defi-1/jeu3_course_ia/components/direct"
import { decimal, pourcent } from "@/defis/defi-1/jeu3_course_ia/components/formes"
import { Piste } from "@/defis/defi-1/jeu3_course_ia/components/piste"
import { Resultat } from "@/defis/defi-1/jeu3_course_ia/components/resultat"
import { CHEVAUX, COTES, JETONS } from "@/defis/defi-1/jeu3_course_ia/data/reglages"
import { useBandeSon } from "@/defis/defi-1/jeu3_course_ia/hooks/use-bande-son"
import { useCompteur } from "@/defis/defi-1/jeu3_course_ia/hooks/use-compteur"
import { useCourse, useJetons } from "@/defis/defi-1/jeu3_course_ia/hooks/use-course"
import { useMouvementReduit, useVisible, useWebgl } from "@/defis/defi-1/jeu3_course_ia/hooks/use-environnement"
import { commenter } from "@/defis/defi-1/jeu3_course_ia/lib/commentaires"
import { calculerGain, miseValide, rechargePossible } from "@/defis/defi-1/jeu3_course_ia/lib/jetons"
import type { JeuProps } from "@/defis/defi-1/jeu3_course_ia/types"
import { cn } from "@/lib/utils"

import s from "./course-borne.module.css"

const VALEURS = [10, 50, 100, 500] as const
const MISE_DEPART = 50

export function CourseBorne({ className, onPartieTerminee, onQuitter }: JeuProps) {
  const course = useCourse(onPartieTerminee)
  const { solde, donnees, recharger } = useJetons()
  const { phase, preparation, manche, reglement, reprise, temps } = course

  const [choix, setChoix] = useState<string | null>(null)
  const [mise, setMise] = useState(MISE_DEPART)
  /** Change à chaque jeton posé : relance l'animation de la pile. */
  const [pose, setPose] = useState(0)
  const [aide, setAide] = useState(false)
  const [lot, setLot] = useState<LotJete | null>(null)
  const finLot = useCallback(() => setLot(null), [])

  const racine = useRef<HTMLDivElement>(null)
  const zone = useRef<HTMLDivElement>(null)
  const caseMise = useRef<HTMLDivElement>(null)
  const visible = useVisible(zone)
  const mouvementReduit = useMouvementReduit()
  const webgl = useWebgl()

  const partants = preparation?.partants
  const indice = partants?.findIndex((p) => p.id === choix) ?? -1
  const pari = indice < 0 ? null : indice
  const soldeConnu = solde ?? 0
  const miseJouee = solde === null ? mise : Math.min(mise, solde)
  const valide = solde !== null && miseValide(miseJouee, solde)
  const gainPotentiel = pari !== null && preparation ? calculerGain(miseJouee, preparation.cotes[pari].cote) : null

  const commentaires = useMemo(
    () => (manche?.course && partants ? commenter(manche.course, partants) : []),
    [manche?.course, partants],
  )
  const commentaire = phase === "en-cours" && temps > 0 ? (commentaires.findLast((c) => c.t <= temps) ?? null) : null
  const son = useBandeSon({ phase, temps, manche, reglement, visible })
  const soldeAffiche = useCompteur(solde ?? JETONS.depart, !mouvementReduit)
  const favori = preparation?.adaptation.favori

  // ---------- Mise ----------

  /** Base de la mise : la mise courante si elle est jouable, sinon on repart de zéro. */
  const base = miseJouee >= JETONS.miseMin ? miseJouee : 0
  const ajouter = (valeur: number) => {
    if (solde === null || base + valeur > solde) return
    const suivante = base + valeur
    setMise(suivante)
    setPose((n) => n + 1)
    son.pose()
  }
  const regler = (valeur: number) => {
    setMise(Math.max(0, Math.min(soldeConnu, valeur)))
    setPose((n) => n + 1)
    son.pose()
  }
  const choisir = (i: number) => {
    if (!partants) return
    setChoix(partants[i].id)
    son.choix()
  }

  const lancer = () => {
    if (pari === null || !valide) return
    const depart = caseMise.current?.getBoundingClientRect()
    const ancre = racine.current?.getBoundingClientRect()
    if (!course.lancer(pari, miseJouee)) return
    if (depart && ancre) {
      // Les jetons misés sont jetés vers la piste
      setLot({
        id: Date.now(),
        valeurs: composerPile(miseJouee),
        depart: { x: depart.left + depart.width / 2 - ancre.left, y: depart.top + depart.height / 2 - ancre.top },
        arrivee: { x: ancre.width / 2, y: ancre.height * 0.42 },
      })
    }
    son.mise()
  }

  // Raccourcis : 1 à 6 choisissent un cheval, Entrée lance la course
  useEffect(() => {
    if (phase !== "mise") return
    const surTouche = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.repeat) return
      const n = Number(e.key)
      if (partants && n >= 1 && n <= partants.length) choisir(n - 1)
      else if (e.key === "Enter" && pari !== null && valide) {
        e.preventDefault()
        lancer()
      }
    }
    window.addEventListener("keydown", surTouche)
    return () => window.removeEventListener("keydown", surTouche)
  })

  const suivante = () => course.nouvelleCourse()

  // ---------- Rendu ----------

  return (
    <div
      ref={racine}
      onPointerDownCapture={son.amorcer}
      onKeyDownCapture={son.amorcer}
      className={cn("@container dark relative h-full w-full overflow-hidden text-white select-none", s.racine, className)}
    >
      {/* La piste occupe tout l'écran */}
      <div ref={zone} className="absolute inset-0">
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
          <div className="flex h-full flex-col items-center justify-center gap-4" role="status">
            {course.erreur ? (
              <>
                <p className="text-lg">Le calcul des cotes a échoué.</p>
                <button type="button" onClick={suivante} className={cn(s.lancer, "rounded-full px-6 py-2 font-black")}>
                  Réessayer
                </button>
              </>
            ) : (
              <>
                <p className={cn(s.titre, "text-sm font-bold uppercase")}>Les chevaux entrent en piste</p>
                <div className="h-1 w-64 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-linear-to-r from-amber-200 to-amber-500 transition-[width]" style={{ width: `${course.progres * 100}%` }} />
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <div className={cn("pointer-events-none absolute inset-0", s.vignette)} aria-hidden />

      {/* Direct et résultat, sous la barre du haut */}
      <div className="absolute inset-x-0 top-16 bottom-0">
        {phase === "en-cours" && manche && preparation && (
          <Direct partants={preparation.partants} manche={manche} temps={temps} commentaire={commentaire} surPasser={course.terminer} />
        )}
        <div aria-live="polite">
          {phase === "resultat" && manche && preparation && reglement && (
            <Resultat partants={preparation.partants} manche={manche} reglement={reglement} anime={!mouvementReduit} surSuite={suivante} />
          )}
        </div>
        {phase === "resultat" && !reglement && (
          <button type="button" onClick={suivante} className={cn(s.lancer, "absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full px-8 py-3 font-black uppercase")}>
            Course suivante
          </button>
        )}
      </div>

      <JetonsJetes lot={lot} onFini={finLot} />

      {/* Barre du haut */}
      <header className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 py-3">
        <div className="mr-auto flex items-baseline gap-3">
          <h2 className={cn(s.titre, "font-heading text-xl font-black uppercase @3xl:text-2xl")}>Course de l&apos;IA</h2>
          <span className="hidden text-[0.65rem] font-semibold tracking-[0.3em] text-amber-100/50 uppercase @3xl:inline">Casino Chronos</span>
        </div>

        {!!donnees?.historique.length && (
          <ol className="hidden items-center gap-1 @4xl:flex" aria-label="Derniers résultats">
            {donnees.historique.slice(0, 6).map((l, i) => {
              const c = CHEVAUX.find((x) => x.nom === l.vainqueur)
              return (
                <li key={i} className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums", l.variation > 0 ? "bg-emerald-400/15 text-emerald-200" : "bg-white/5 text-white/45")} title={`Vainqueur : ${l.vainqueur}`}>
                  <span className="size-2 rounded-full" style={{ background: c?.casaque }} aria-hidden />
                  <span className="sr-only">{l.vainqueur} </span>
                  {l.variation > 0 ? "+" : ""}
                  {l.variation}
                </li>
              )
            })}
          </ol>
        )}

        {!!donnees?.serie && <p className="rounded-full bg-orange-500/90 px-3 py-1 text-sm font-black">🔥 {donnees.serie}</p>}

        <p className={cn(s.verre, "flex items-center gap-2 rounded-full py-1 pr-4 pl-1.5")}>
          <Jeton valeur={100} taille={1.7} />
          <span className="text-lg font-black text-amber-200 tabular-nums">{solde === null ? "…" : soldeAffiche.toLocaleString("fr-FR")}</span>
          <span className="sr-only"> jetons</span>
        </p>
        <button type="button" onClick={() => setAide(true)} aria-label="Comment ça marche ?" className={cn(s.verre, "grid size-9 place-items-center rounded-full text-amber-100/80 hover:text-white")}>
          <Info className="size-4" aria-hidden />
        </button>
        {onQuitter && (
          <button type="button" onClick={onQuitter} className={cn(s.verre, "flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold text-amber-50 hover:bg-white/10")}>
            <LogOut className="size-4" aria-hidden />
            Quitter
          </button>
        )}
      </header>

      {reprise && (
        <p role="status" className={cn(s.verre, s.apparait, "absolute top-16 left-1/2 -translate-x-1/2 rounded-full px-4 py-1.5 text-sm")}>
          Course interrompue réglée : {reprise.variation > 0 ? "+" : ""}
          {reprise.variation} jetons
        </p>
      )}

      {/* Console de mise */}
      {phase === "mise" && preparation && solde !== null && (
        <form
          className={cn(s.console, "absolute inset-x-0 bottom-0 px-4 pt-10 pb-4")}
          onSubmit={(e) => {
            e.preventDefault()
            lancer()
          }}
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3">
            {/* Chevaux */}
            <fieldset>
              <legend className="mb-2 flex items-center gap-3 text-[0.68rem] font-bold tracking-[0.28em] text-amber-100/70 uppercase">
                <span>Choisissez votre champion</span>
                <span className={cn(s.filet, "h-px flex-1")} aria-hidden />
                <span className="tracking-normal text-white/40 normal-case">touches 1 à 6</span>
              </legend>
              <div className="grid grid-cols-3 gap-2 @4xl:grid-cols-6">
                {preparation.partants.map((p, i) => {
                  const cote = preparation.cotes[i]
                  const choisi = pari === i
                  return (
                    <label
                      key={p.id}
                      className={cn(s.verre, s.carte, "relative flex cursor-pointer flex-col gap-1.5 rounded-2xl p-2.5 has-focus-visible:ring-2 has-focus-visible:ring-amber-300", choisi && s.carteChoisie)}
                    >
                      <input type="radio" name="cheval" checked={choisi} onChange={() => choisir(i)} className="sr-only" />
                      <span className="flex items-center gap-2">
                        <Casaque partant={p} className="size-7 shadow-[0_0_12px_rgb(0_0_0/0.5)]" />
                        <span className="min-w-0 flex-1 truncate text-sm font-bold">{p.nom}</span>
                        {p.marquage > 0.1 && (
                          <Eye className="size-3.5 shrink-0 text-rose-300" aria-label="Marqué par l'IA : vous le jouez souvent" />
                        )}
                      </span>
                      <span className="flex items-end justify-between gap-2">
                        <span className="text-2xl leading-none font-black text-amber-200 tabular-nums">×{decimal(cote.cote)}</span>
                        <span className="text-[0.68rem] text-white/55 tabular-nums">{pourcent(cote.probabilite)}</span>
                      </span>
                      <span className="h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                        <span className="block h-full rounded-full" style={{ width: `${Math.max(4, cote.probabilite * 100)}%`, background: p.casaque }} />
                      </span>
                      {choisi && <span className="absolute -top-2 right-3 rounded-full bg-amber-300 px-2 text-[0.6rem] font-black tracking-wider text-black uppercase">Votre pari</span>}
                    </label>
                  )
                })}
              </div>
            </fieldset>

            {/* Jetons, mise, lancement */}
            <div className="flex flex-wrap items-center gap-3">
              {rechargePossible(solde) ? (
                <button type="button" onClick={recharger} className={cn(s.lancer, "h-16 rounded-2xl px-6 font-black uppercase")}>
                  Recharge offerte : +{JETONS.recharge} jetons
                </button>
              ) : (
                <div className={cn(s.plateau, "flex items-center gap-2.5 rounded-[1.4rem] px-4 py-2.5")} role="group" aria-label="Ajouter des jetons à la mise">
                  {VALEURS.map((v) => (
                    <button key={v} type="button" disabled={base + v > solde} onClick={() => ajouter(v)} aria-label={`Ajouter ${v} jetons`} className={cn(s.jeton, "rounded-full focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none disabled:opacity-25")}>
                      <Jeton valeur={v} taille={3.1} />
                    </button>
                  ))}
                </div>
              )}

              {/* Emplacement de mise */}
              <div className="flex items-center gap-3">
                <div ref={caseMise} className={cn(s.case, "relative grid size-[4.6rem] shrink-0 place-items-center rounded-full")} aria-hidden>
                  {miseJouee >= JETONS.miseMin && <PileJetons key={pose} pile={composerPile(miseJouee)} className={cn(s.pose, "-mt-6 scale-75")} />}
                </div>
                <div className="flex flex-col">
                  <span className="text-[0.62rem] font-bold tracking-[0.25em] text-amber-100/60 uppercase">Votre mise</span>
                  <output aria-live="polite" className="text-3xl leading-tight font-black tabular-nums">
                    {miseJouee.toLocaleString("fr-FR")}
                  </output>
                  <span className="flex gap-1">
                    <button type="button" onClick={() => regler(0)} disabled={miseJouee === 0} className="rounded-full border border-white/15 px-2 py-0.5 text-[0.7rem] font-semibold text-white/70 hover:bg-white/10 disabled:opacity-30" aria-label="Effacer la mise">
                      <RotateCcw className="inline size-3" aria-hidden /> Effacer
                    </button>
                    <button type="button" onClick={() => regler(miseJouee * 2)} disabled={miseJouee < JETONS.miseMin || miseJouee >= solde} className="rounded-full border border-white/15 px-2 py-0.5 text-[0.7rem] font-semibold text-white/70 hover:bg-white/10 disabled:opacity-30">
                      ×2
                    </button>
                    <button type="button" onClick={() => regler(solde)} disabled={solde < JETONS.miseMin || miseJouee === solde} className="rounded-full border border-rose-300/40 px-2 py-0.5 text-[0.7rem] font-bold text-rose-200 hover:bg-rose-500/20 disabled:opacity-30">
                      Tapis
                    </button>
                  </span>
                </div>
              </div>

              <button type="submit" disabled={pari === null || !valide} className={cn(s.lancer, "ml-auto flex min-h-16 min-w-64 flex-1 flex-col items-center justify-center rounded-2xl px-6 @4xl:flex-none")}>
                <span className="text-lg font-black tracking-wide uppercase">
                  {pari === null ? "Choisissez un cheval" : !valide ? `Mise minimale : ${JETONS.miseMin}` : "Lancer la course"}
                </span>
                {gainPotentiel !== null && valide && (
                  <span className="text-xs font-bold opacity-75">Gain potentiel : {gainPotentiel.toLocaleString("fr-FR")} jetons</span>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Règles */}
      {aide && (
        <div role="dialog" aria-label="Comment ça marche ?" className={cn(s.verre, s.apparait, "absolute top-16 right-4 z-20 w-[min(26rem,calc(100%-2rem))] rounded-2xl p-4 text-sm leading-relaxed")}>
          <button type="button" onClick={() => setAide(false)} aria-label="Fermer" className="absolute top-2 right-2 rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white">
            <X className="size-4" aria-hidden />
          </button>
          <p className={cn(s.titre, "mb-2 text-xs font-black uppercase")}>Comment ça marche ?</p>
          <p className="text-white/80">
            Choisissez un cheval et posez vos jetons : s&apos;il gagne, vous touchez mise × cote. Probabilités estimées par{" "}
            {COTES.simulations.toLocaleString("fr-FR")} simulations, retour théorique {pourcent(JETONS.retour)}, cotes limitées à ×
            {decimal(COTES.coteMax)}.
          </p>
          <p className="mt-2 text-white/80">
            L&apos;IA des jockeys rivaux gêne (<Eye className="inline size-3.5 text-rose-300" aria-label="œil" />) les chevaux que vous jouez souvent
            {favori ? ` — en ce moment ${CHEVAUX.find((c) => c.id === favori.id)?.nom}` : ""}, sans jamais connaître votre pari en cours.
          </p>
          <p className="mt-2 text-xs text-white/50">Jetons fictifs, aucun argent réel.</p>
        </div>
      )}
    </div>
  )
}
