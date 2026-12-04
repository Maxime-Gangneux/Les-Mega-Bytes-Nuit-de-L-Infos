"use client"

/** Jeu 5 — Machine à sous (`machine-a-sous`) : l'écran de la borne seul, qui remplit son conteneur. */
import { useCallback, useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

import { Jeton } from "../components/jeton"
import { JetonsJetes, type LotJete } from "../components/jetons-jetes"
import { composerPile } from "../components/pile"
import { Conseiller } from "./components/conseiller"
import { Ecran } from "./components/ecran"
import { Infos } from "./components/infos"
import { Resultat } from "./components/resultat"
import { PRIX_INTERDIT } from "./data/evenements"
import { PROFILS, REGLAGES } from "./data/profils"
import { SYMBOLES } from "./data/symboles"
import { useMouvementReduit, useVisible, useWebgl } from "./hooks/use-environnement"
import { useMachine, useStock } from "./hooks/use-machine"
import { creerAudio, type Audio5 } from "./lib/sons"
import { choisirProfil, recharger } from "./lib/stockage"
import styles from "./machine.module.css"
import type { JeuProps, ProfilId, Symbole } from "./types"

export function MachineASous({ className, onPartieTerminee, onQuitter }: JeuProps) {
  const son = useRef<Audio5 | null>(null)
  const audio = useCallback(() => son.current, [])
  const reduit = useMouvementReduit()
  const machine = useMachine({ audio, reduit, onPartieTerminee })
  const { phase, tour, evenement, spectacle } = machine
  const { solde, donnees } = useStock()
  const [mise, setMise] = useState(10)
  const [lot, setLot] = useState<LotJete | null>(null)
  /** Les règles ne s'affichent que sur demande (bouton « Règles et probabilités »). */
  const [regles, setRegles] = useState(false)
  /** Conseiller IA (bouton 🤖) : avenir simulé de la mise, habitudes, débrief de Bip. */
  const [conseil, setConseil] = useState(false)
  const finLot = useCallback(() => setLot(null), [])

  const cadre = useRef<HTMLDivElement>(null)
  const ecran = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const visible = useVisible(ecran)
  const webgl = useWebgl()

  // Sons toujours actifs : ils démarrent au premier geste dans le jeu, exigence des navigateurs.
  const reveiller = () => {
    try {
      son.current ??= creerAudio()
      if (visible) son.current.reprendre()
    } catch {
      // Audio indisponible : le jeu reste silencieux.
    }
  }
  useEffect(() => {
    if (visible) son.current?.reprendre()
    else son.current?.pause()
  }, [visible])
  useEffect(
    () => () => {
      son.current?.fermer()
      son.current = null
    },
    [],
  )

  const profil: ProfilId = donnees?.profil ?? "normale"
  const miseJouee = solde === null ? mise : Math.max(REGLAGES.miseMin, Math.min(mise, solde))
  const libre = phase !== "tourne" && !evenement
  const peutJouer = libre && solde !== null && solde >= REGLAGES.miseMin

  const jouer = () => {
    reveiller()
    if (!peutJouer || !machine.lancer(miseJouee)) return
    const zone = cadre.current?.getBoundingClientRect()
    const depuis = bouton.current?.getBoundingClientRect()
    const vers = ecran.current?.getBoundingClientRect()
    if (zone && depuis && vers)
      setLot({
        id: performance.now(),
        valeurs: composerPile(miseJouee),
        depart: { x: depuis.left + depuis.width / 2 - zone.left, y: depuis.top - zone.top },
        arrivee: { x: vers.left + vers.width / 2 - zone.left, y: vers.top + vers.height * 0.82 - zone.top },
      })
  }

  const regler = (action: () => void) => {
    reveiller()
    son.current?.selection()
    machine.effacer()
    action()
  }

  const reglesOuvertes = regles
  const pastille = "rounded-full bg-black/55 px-3 py-1 font-black tabular-nums ring-1 backdrop-blur"

  return (
    <div
      ref={cadre}
      className={cn("dark relative flex h-full w-full flex-col overflow-hidden text-white", styles.racine, className)}
      style={{ containerType: "size" }}
      onPointerDown={reveiller}
      onKeyDown={reveiller}
    >
      <JetonsJetes lot={lot} onFini={finLot} />

      <div ref={ecran} className="relative min-h-0 flex-1">
        <Ecran mode3d={webgl} angles={machine.vue} spectacle={spectacle} bande={PROFILS[profil].bande.join("")} anime={!reduit} visible={visible} />
        <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-center gap-1.5 bg-linear-to-b from-black/80 to-transparent p-2 text-sm">
          <h2 className={cn("font-heading mr-auto text-xl font-black uppercase italic @2xl:text-3xl", styles.or)}>Musée Jackpot</h2>
          {!!donnees && donnees.serie > 1 && <p className="rounded-full bg-orange-600 px-3 py-1 font-black">🔥 {donnees.serie}</p>}
          <p className={cn(pastille, "text-amber-300 ring-amber-300/70")}>
            🪙 {solde ?? "…"}
            <span className="sr-only"> jetons</span>
          </p>
          <button type="button" onClick={() => { setRegles(false); setConseil(true) }} aria-label="Conseiller IA" className={cn(pastille, "pointer-events-auto ring-sky-300/70 hover:bg-white/20")}>
            🤖<span className="sr-only @2xl:not-sr-only"> Conseiller</span>
          </button>
          <button type="button" onClick={() => { setConseil(false); setRegles(true) }} aria-label="Règles et probabilités" className={cn(pastille, "pointer-events-auto ring-white/40 hover:bg-white/20")}>
            ?
          </button>
          {onQuitter && (
            <button type="button" onClick={onQuitter} className={cn(pastille, "pointer-events-auto ring-white/40 hover:bg-white/20")}>
              Quitter
            </button>
          )}
          <p className="basis-full text-center" aria-live="polite">
            <span className="inline-block rounded-2xl bg-white/95 px-3 py-0.5 text-xs font-bold text-neutral-900 shadow-lg @2xl:text-sm">{machine.message}</span>
          </p>
        </header>
        {evenement && (
          <p key={evenement.id} aria-hidden className={cn(styles.surgit, styles.or, "pointer-events-none absolute inset-x-2 bottom-3 text-center text-3xl font-black uppercase italic drop-shadow-[0_5px_0_rgb(0_0_0/0.85)] @2xl:text-5xl")}>
            ⚡ {evenement.nom} ⚡
          </p>
        )}
        {evenement?.id === "sieste" && <p className="pointer-events-none absolute inset-0 flex items-center justify-center bg-indigo-950/70 text-6xl font-black italic">Zzz…</p>}
        <div aria-live="polite">{phase === "resultat" && tour && <Resultat key={`${tour.arrets.join()}-${tour.gain}`} tour={tour} anime={!reduit} />}</div>
        {phase === "tourne" && (
          <p className="sr-only" role="status">
            Les rouleaux tournent.
          </p>
        )}
        {phase === "resultat" && tour && (
          <p className="sr-only">Ligne centrale : {tour.arrets.map((i) => SYMBOLES[PROFILS[tour.profil].bande[i] as Symbole].nom).join(", ")}.</p>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t-2 border-amber-400/60 bg-black/60 p-2">
        {!!donnees?.historique.length && (
          <ol className="flex justify-center gap-1 overflow-hidden text-[0.68rem] [@container_(max-height:34rem)]:hidden" aria-label="Derniers tours">
            {donnees.historique.map((l, i) => (
              <li key={i} title={`Ligne ${l.symboles}, mise ${l.mise}`} className={cn("shrink-0 rounded-full px-2 font-bold tabular-nums", l.variation > 0 ? "bg-emerald-500/30 text-emerald-200" : "bg-white/10 text-white/60")}>
                {l.variation > 0 ? "+" : ""}
                {l.variation}
              </li>
            ))}
          </ol>
        )}
        <fieldset disabled={!libre} className="grid grid-cols-2 gap-1.5">
          <legend className="sr-only">Mode de jeu</legend>
          {(Object.keys(PROFILS) as ProfilId[]).map((id) => (
            <label key={id} className={cn("cursor-pointer rounded-lg border-2 border-white/10 bg-white/5 px-1 py-0.5 text-center transition has-focus-visible:ring-2 has-focus-visible:ring-white", profil === id && "border-amber-300 bg-amber-300/20 shadow-[0_0_16px_rgb(252_211_77/0.45)]", !libre && "opacity-60")}>
              <input type="radio" name="mode" className="sr-only" checked={profil === id} onChange={() => regler(() => choisirProfil(id))} />
              <span className="block text-xs font-black @2xl:text-sm">{PROFILS[id].nom}</span>
              <span className="block text-[0.65rem] text-white/60 [@container_(max-height:34rem)]:hidden">
                {PROFILS[id].resume} · jusqu’à ×{PROFILS[id].triple.A}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Mise">
            {REGLAGES.mises.map((v) => (
              <button key={v} type="button" disabled={!libre || solde === null || v > solde} aria-pressed={miseJouee === v} aria-label={`Miser ${v} jetons`} onClick={() => regler(() => setMise(v))} className={cn("rounded-full transition disabled:opacity-30", miseJouee === v ? "-translate-y-1 ring-4 ring-amber-300" : "hover:-translate-y-0.5")}>
                <Jeton valeur={v} taille={2.5} />
              </button>
            ))}
            <button type="button" disabled={!peutJouer} aria-pressed={miseJouee === solde} onClick={() => regler(() => setMise(solde ?? 10))} className={cn("h-10 rounded-full border-2 border-red-400 px-2.5 text-xs font-black text-red-200 disabled:opacity-30", miseJouee === solde && "bg-red-600 text-white")}>
              Tapis
            </button>
          </div>
          <div className="flex min-w-64 flex-1 items-center gap-2">
            {solde !== null && solde < REGLAGES.miseMin && libre ? (
              <button type="button" onClick={() => regler(recharger)} className={cn(styles.bouton, "min-h-12 flex-1 rounded-2xl font-black")}>
                🎁 Recharger {REGLAGES.recharge} jetons
              </button>
            ) : (
              <button ref={bouton} type="button" disabled={!peutJouer} onClick={jouer} className={cn(styles.bouton, "min-h-12 flex-1 rounded-2xl text-xl font-black uppercase")}>
                {phase === "tourne" ? "Ça tourne…" : `${phase === "resultat" ? "Encore" : "Lancer"} · ${miseJouee} 🪙`}
              </button>
            )}
            <button
              type="button"
              disabled={!libre || solde === null || solde < PRIX_INTERDIT}
              onClick={() => {
                reveiller()
                machine.interdit()
              }}
              className={cn(styles.interdit, "flex size-14 shrink-0 flex-col items-center justify-center rounded-full text-[0.55rem] leading-tight font-black uppercase")}
            >
              <span>Ne pas</span>
              <span>appuyer</span>
              <span className="font-normal normal-case">−{PRIX_INTERDIT}</span>
            </button>
          </div>
        </div>
      </div>

      {reglesOuvertes && <Infos profil={profil} surFermer={() => setRegles(false)} />}
      {conseil && solde !== null && (
        <Conseiller profil={profil} mise={miseJouee} solde={solde} historique={donnees?.historique ?? []} surFermer={() => setConseil(false)} />
      )}
    </div>
  )
}
