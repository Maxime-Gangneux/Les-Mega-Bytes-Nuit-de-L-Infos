"use client"

/** Jeu 4 : Roulette américaine. Tapis 3D cliquable, glisser-déposer des jetons, blocage d'alvéole. */
import dynamic from "next/dynamic"
import { BookOpen, BrainCircuit, Coins, ListChecks, Lock, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"

import { cn } from "@/lib/utils"

import { Jeton } from "../../components/jeton"
import { CompteurGain, PluieJetons, formaterVariation as variationAffichee } from "../../components/effets-gain"
import { VALEURS_JETONS } from "../../components/pile"
import { JETONS_MAX, TAPES_MAX } from "../data/reglages"
import { couleurDe, libelleNumero, ORDRE_ROUE } from "../data/roue"
import { useMouvementReduit, useVisible, useWebgl } from "../hooks/use-environnement"
import { creerAlea, graineSecurisee } from "../lib/aleatoire"
import { casesPossibles, probabiliteEmplacement, tirerAlveoleBloquee, type Blocage } from "../lib/blocage"
import { EMPLACEMENT_PAR_ID } from "../lib/emplacements"
import { formaterCote, formaterJetons, formaterPourcentage, formaterVariation } from "../lib/format"
import { nombreJetons, totalMises, validerMises, type Mise } from "../lib/mises"
import { resoudre, tirerNumero, type Resolution } from "../lib/roulette"
import { RECHARGE, SEUIL_RECHARGE, crediter, debiter, recharger, soldeActuel, useJetons } from "../lib/jetons"
import { creerMoteurSon, type MoteurSon } from "../lib/sons"
import { ajouterTirage } from "../lib/stockage"
import type { JeuProps, PhaseManche } from "../types"
import { Croupier } from "./croupier"
import { ListeMises } from "./liste-mises"
import type { Commande, JetonLance, Lancement, Pont } from "./scene/scene-roulette"

const SceneRoulette = dynamic(() => import("./scene/scene-roulette"), { ssr: false })

type Manche = {
  resolution: Resolution
  mises: Mise[]
  blocage: Blocage | null
  indexCase: number
  graine: number
  tapes: number
  reglee: boolean
}
type Resultat = { id: number; numero: number; variation: number; totalDebit: number; totalGain: number; blocage: Blocage | null }
type Popup = "mises" | "regles" | "croupier" | null

const OMBRE = "[text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
const BOUTON =
  "inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/55 px-3 py-1.5 text-sm text-white hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-40"
const NOMS_COULEUR = { rouge: "rouge ◆", noir: "noir ●", vert: "vert ★" } as const

export function Roulette({ className, onPartieTerminee, onQuitter }: JeuProps) {
  const solde = useJetons()
  const zone = useRef<HTMLDivElement>(null)
  const visible = useVisible(zone)
  const mouvementReduit = useMouvementReduit()
  const webgl = useWebgl()

  const [phase, setPhase] = useState<PhaseManche>("attente")
  const [mises, setMises] = useState<Mise[]>([])
  const [jetonChoisi, setJetonChoisi] = useState<number>(50)
  /** Valeur du jeton armé : il sera jeté sur la roue au lancement du prochain tour. */
  const [jetonArme, setJetonArme] = useState<number | null>(null)
  /** Jeton en vol ou posé sur la roue pendant le tour (alvéole tirée au hasard). */
  const [jetonRoue, setJetonRoue] = useState<JetonLance | null>(null)
  const [blocage, setBlocage] = useState<Blocage | null>(null)
  const [survol, setSurvol] = useState<string | null>(null)
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [annonce, setAnnonce] = useState("")
  const [popup, setPopup] = useState<Popup>(null)
  const [lancement, setLancement] = useState<Lancement | null>(null)
  const [vue, setVue] = useState<"tapis" | "roue">("tapis")
  const [pluie, setPluie] = useState(0)
  const [glisse, setGlisse] = useState<{ valeur: number; x: number; y: number } | null>(null)

  const pont = useRef<Pont | null>(null)
  const commande = useRef<Commande | null>(null)
  const [tapes, setTapes] = useState(0)
  const [tapePossible, setTapePossible] = useState(false)
  const manche = useRef<Manche | null>(null)
  const ordrePose = useRef<string[]>([])
  const sonRef = useRef<MoteurSon | null>(null)
  const minuterie = useRef(0)
  const delaiBille = useRef(0)
  const idLancement = useRef(0)
  const glisseRef = useRef<{ valeur: number; x: number; y: number; deplace: boolean } | null>(null)
  const rappel = useRef(onPartieTerminee)

  useEffect(() => {
    rappel.current = onPartieTerminee
  }, [onPartieTerminee])

  /** Règle la manche une seule fois : crédit des gains, historique, et affichage si le jeu est monté. */
  const regler = useCallback((affichage: boolean) => {
    const m = manche.current
    if (!m || m.reglee) return
    m.reglee = true
    const { resolution } = m
    const totalDebit = resolution.totalMise + (m.blocage?.valeur ?? 0)
    const variation = resolution.totalGain - totalDebit
    if (resolution.totalGain > 0) crediter(resolution.totalGain)
    ajouterTirage({
      numero: resolution.numero,
      bloque: m.blocage?.numero ?? null,
      totalMise: totalDebit,
      variation,
      emplacements: m.mises.map((x) => x.emplacement),
    })
    rappel.current?.({ jeu: "roulette", gagne: variation > 0, variationJetons: variation })
    if (!affichage) return
    const couleur = couleurDe(resolution.numero)
    setResultat({
      id: ++idLancement.current,
      numero: resolution.numero,
      variation,
      totalDebit,
      totalGain: resolution.totalGain,
      blocage: m.blocage,
    })
    setAnnonce(
      `Numéro ${libelleNumero(resolution.numero)}, ${NOMS_COULEUR[couleur]}. ${variation >= 0 ? "Gagné" : "Perdu"} : ${formaterVariation(variation)} jetons.`
    )
    setBlocage(null) // le jeton jeté sur la roue est perdu après le tour
    setTapePossible(false)
    setJetonRoue(null)
    setJetonArme(null)
    setPhase("resultat")
    if (resolution.totalGain > 0) {
      setPluie((n) => n + 1)
      sonRef.current?.gain(resolution.totalGain >= totalDebit * 5)
    } else {
      sonRef.current?.perte()
    }
    // Retour au tapis après le résultat, sauf si un nouveau tour a déjà été lancé entre-temps.
    window.clearTimeout(minuterie.current)
    minuterie.current = window.setTimeout(() => {
      if (manche.current?.reglee !== false) setVue("tapis")
    }, 2600)
  }, [])

  // Démontage : le tirage est déjà fait, la manche en cours est donc réglée immédiatement.
  useEffect(() => {
    return () => {
      window.clearTimeout(minuterie.current)
      window.clearTimeout(delaiBille.current)
      regler(false)
      sonRef.current?.fermer()
      sonRef.current = null
    }
  }, [regler])

  const amorcerSon = () => {
    if (sonRef.current) return
    sonRef.current = creerMoteurSon()
    sonRef.current.activer()
  }

  const enCours = phase === "en-cours"
  const total = totalMises(mises)
  const coutJeton = jetonArme ?? 0
  const bloque = blocage?.numero ?? null

  function poser(id: string, valeur: number) {
    if (enCours) return
    if (total + coutJeton + valeur > solde) {
      setErreur("Vous n'avez pas assez de jetons pour en poser un de plus.")
      return
    }
    if (nombreJetons(mises) >= JETONS_MAX) {
      setErreur(`Pas plus de ${JETONS_MAX} jetons sur le tapis.`)
      return
    }
    setErreur(null)
    setResultat(null)
    setMises((prev) => {
      const i = prev.findIndex((m) => m.emplacement === id)
      if (i < 0) return [...prev, { emplacement: id, jetons: [valeur] }]
      return prev.map((m, j) => (j === i ? { ...m, jetons: [...m.jetons, valeur] } : m))
    })
    ordrePose.current.push(id)
    sonRef.current?.pose()
  }

  function retirer(id: string) {
    if (enCours) return
    setMises((prev) =>
      prev.flatMap((m) => {
        if (m.emplacement !== id) return [m]
        const jetons = m.jetons.slice(0, -1)
        return jetons.length > 0 ? [{ ...m, jetons }] : []
      })
    )
    const i = ordrePose.current.lastIndexOf(id)
    if (i >= 0) ordrePose.current.splice(i, 1)
    sonRef.current?.pose()
  }

  function annuler() {
    const id = ordrePose.current.at(-1)
    if (id) retirer(id)
  }

  function vider() {
    if (enCours) return
    setMises([])
    ordrePose.current = []
    setErreur(null)
  }

  function doubler() {
    if (enCours || mises.length === 0) return
    if (total * 2 + coutJeton > solde || nombreJetons(mises) * 2 > JETONS_MAX) {
      setErreur("Impossible de doubler : pas assez de jetons ou trop de jetons sur le tapis.")
      return
    }
    setErreur(null)
    setMises((prev) => prev.map((m) => ({ ...m, jetons: [...m.jetons, ...m.jetons] })))
    ordrePose.current = [...ordrePose.current, ...ordrePose.current]
    sonRef.current?.pose()
  }

  // --- Jeton jeté sur la roue : armé ici, lancé au tour, il retombe au hasard ---
  function armer(valeur: number) {
    if (enCours) return
    if (total + valeur > solde) {
      setErreur("Vous n'avez pas assez de jetons pour jeter ce jeton sur la roue.")
      return
    }
    setErreur(null)
    setJetonArme((actuel) => (actuel === valeur ? null : valeur))
    sonRef.current?.pose()
  }

  function desarmer() {
    if (enCours) return
    setJetonArme(null)
  }

  function tourner() {
    if (manche.current && !manche.current.reglee) return // double clic
    const verdict = validerMises(mises, soldeActuel())
    if (!verdict.valide) {
      setErreur(verdict.erreur)
      return
    }
    const totalDebit = totalMises(mises) + coutJeton
    if (!debiter(totalDebit)) {
      setErreur("Vous n'avez pas assez de jetons.")
      return
    }
    // Un nouveau tour annule le retour au tapis programmé à la fin du précédent : la caméra reste sur la roue.
    window.clearTimeout(minuterie.current)
    window.clearTimeout(delaiBille.current)
    setErreur(null)
    setResultat(null)
    setPopup(null)
    // Tout est tiré ici, avant les animations, qui ne font que les illustrer : d'abord l'alvéole sur laquelle le jeton
    // retombe (les mises sont verrouillées, donc rien à exploiter), puis le numéro, jamais sur l'alvéole bloquée.
    const graine = graineSecurisee()
    const alveole = jetonArme !== null ? tirerAlveoleBloquee(creerAlea(graine ^ 0x5bd1e995)) : null
    const numero = tirerNumero(creerAlea(graine), alveole)
    const resolution = resoudre(mises, numero)
    const bloc = jetonArme !== null && alveole !== null ? { numero: alveole, valeur: jetonArme } : null
    manche.current = {
      resolution,
      mises: mises.map((m) => ({ ...m, jetons: [...m.jetons] })),
      blocage: bloc,
      indexCase: ORDRE_ROUE.indexOf(numero),
      graine: graine ^ 0x9e3779b9,
      tapes: 0,
      reglee: false,
    }
    setTapes(0)
    setPhase("en-cours")
    setAnnonce(`Tour lancé, mise de ${formaterJetons(totalDebit)} jetons.`)
    if (webgl === false) {
      if (bloc) setBlocage(bloc)
      regler(true) // sans 3D : résultat immédiat
      return
    }
    setVue("roue")
    if (bloc) {
      idLancement.current += 1
      setJetonRoue({ id: idLancement.current, numero: bloc.numero, valeur: bloc.valeur })
    } else {
      lancerBille()
    }
  }

  /** Lance la bille vers la case déjà tirée (appelé tout de suite, ou une fois le jeton posé sur la roue). */
  function lancerBille() {
    const m = manche.current
    if (!m || m.reglee) return
    idLancement.current += 1
    setLancement({ id: idLancement.current, indexCase: m.indexCase, graine: m.graine })
  }

  const jetonPose = useCallback(() => {
    const m = manche.current
    if (!m || m.reglee || !m.blocage) return
    setBlocage(m.blocage)
    setAnnonce(`Le jeton retombe sur l'alvéole ${libelleNumero(m.blocage.numero)} : la bille ne pourra pas y tomber.`)
    window.clearTimeout(delaiBille.current)
    delaiBille.current = window.setTimeout(() => {
      const courant = manche.current
      if (courant && !courant.reglee) {
        idLancement.current += 1
        setLancement({ id: idLancement.current, indexCase: courant.indexCase, graine: courant.graine })
      }
    }, 450)
  }, [])

  /**
   * Taper sur la roulette : la bille repart, en sens inverse et plus fort, et le résultat est **tiré à nouveau**
   * (toujours au hasard et jamais sur l'alvéole bloquée). Possible seulement tant que la bille tourne vite sur la
   * piste, où sa position ne laisse rien deviner du résultat : taper ne peut donc pas améliorer les chances.
   */
  function taper() {
    const m = manche.current
    if (!m || m.reglee || m.tapes >= TAPES_MAX || !tapePossible) return
    const graine = graineSecurisee()
    const numero = tirerNumero(creerAlea(graine), m.blocage?.numero ?? null)
    const indexCase = ORDRE_ROUE.indexOf(numero)
    const graineBille = graine ^ 0x9e3779b9
    if (!commande.current?.relancer({ indexCase, graine: graineBille })) return
    m.tapes += 1
    m.resolution = resoudre(m.mises, numero)
    m.indexCase = indexCase
    m.graine = graineBille
    setTapes(m.tapes)
    sonRef.current?.tape()
    setAnnonce(`Vous tapez sur la roulette : la bille repart (tape ${m.tapes} sur ${TAPES_MAX}).`)
  }

  const fin = useCallback(() => regler(true), [regler])
  /** Sons calés sur l'animation : ils partent quand la bille ou le jeton partent vraiment à l'écran. */
  const billeLancee = useCallback(() => sonRef.current?.lancer(), [])
  const jetonVol = useCallback(() => sonRef.current?.jeter(), [])
  const jetonImpact = useCallback(() => sonRef.current?.chute(), [])
  const tic = useCallback((vitesse: number) => sonRef.current?.tic(vitesse), [])
  const chute = useCallback(() => sonRef.current?.chute(), [])

  // --- Pointeur sur la scène 3D ---
  function surDeplacement(e: PointerEvent<HTMLDivElement>) {
    if (glisseRef.current || enCours) return
    const id = pont.current?.trouver(e.clientX, e.clientY) ?? null
    setSurvol((actuel) => (actuel === id ? actuel : id))
  }

  function surClicScene(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || enCours) return
    const id = pont.current?.trouver(e.clientX, e.clientY)
    if (id) poser(id, jetonChoisi)
  }

  // --- Glisser-déposer des jetons depuis le plateau vers le tapis ---
  function debutGlisse(e: PointerEvent<HTMLButtonElement>, valeur: number) {
    if (enCours || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    glisseRef.current = { valeur, x: e.clientX, y: e.clientY, deplace: false }
  }

  function mouvementGlisse(e: PointerEvent<HTMLButtonElement>) {
    const g = glisseRef.current
    const racine = zone.current
    if (!g || !racine) return
    if (!g.deplace && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) g.deplace = true
    if (!g.deplace) return
    const r = racine.getBoundingClientRect()
    setGlisse({ valeur: g.valeur, x: e.clientX - r.left, y: e.clientY - r.top })
    const id = pont.current?.trouver(e.clientX, e.clientY) ?? null
    setSurvol((actuel) => (actuel === id ? actuel : id))
  }

  function finGlisse(e: PointerEvent<HTMLButtonElement>) {
    const g = glisseRef.current
    glisseRef.current = null
    setGlisse(null)
    if (!g) return
    if (!g.deplace) {
      setJetonChoisi(g.valeur) // simple clic : on choisit le jeton
      sonRef.current?.pose()
      return
    }
    const id = pont.current?.trouver(e.clientX, e.clientY)
    if (id) poser(id, g.valeur)
  }

  function surClavier(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && popup) setPopup(null)
    else if (e.key === "Enter" && e.target === e.currentTarget && !enCours) tourner()
    else if (e.key === " " && enCours && e.target === e.currentTarget) {
      e.preventDefault()
      taper()
    }
  }

  const emplacementSurvol = survol ? EMPLACEMENT_PAR_ID.get(survol) : undefined
  const surbrillance = useMemo(
    () =>
      phase === "resultat" && vue === "tapis" && resultat
        ? [resultat.numero]
        : emplacementSurvol
          ? [...emplacementSurvol.numeros]
          : [],
    [phase, vue, resultat, emplacementSurvol]
  )

  const texteSurvol = emplacementSurvol
    ? `${emplacementSurvol.libelle} · ${formaterCote(emplacementSurvol.cote)} · ${formaterPourcentage(probabiliteEmplacement(emplacementSurvol, bloque))} de chances`
    : "Cliquez sur le tapis pour poser un jeton, ou glissez-en un depuis le plateau."

  const statut = enCours
    ? "La bille tourne…"
    : resultat
      ? `Numéro ${libelleNumero(resultat.numero)} · ${NOMS_COULEUR[couleurDe(resultat.numero)]}`
      : "Posez vos jetons puis lancez la roue"

  return (
    <div
      ref={zone}
      role="group"
      aria-label="Roulette américaine"
      tabIndex={-1}
      onKeyDown={surClavier}
      onPointerDownCapture={amorcerSon}
      onKeyDownCapture={amorcerSon}
      className={cn("@container relative isolate h-full min-h-[36rem] w-full overflow-hidden text-white", className)}
    >
      {webgl === false ? (
        <p className="p-4 pt-16 text-center text-sm">
          L&apos;affichage 3D n&apos;est pas disponible sur cet appareil : le tour est joué sans animation. Utilisez la liste des
          mises.
        </p>
      ) : (
        <div
          className="absolute inset-0"
          onPointerMove={surDeplacement}
          onPointerLeave={() => {
            setSurvol(null)
          }}
          onPointerUp={surClicScene}
        >
          <SceneRoulette
            className="absolute inset-0"
            lancement={lancement}
            onFin={fin}
            visible={visible}
            mouvementReduit={mouvementReduit}
            vue={vue}
            mises={mises}
            surbrillance={surbrillance}
            jeton={jetonRoue}
            onJetonPose={jetonPose}
            pont={pont}
            onTic={tic}
            onChute={chute}
            tourEnCours={enCours}
            onBilleLancee={billeLancee}
            onJetonVol={jetonVol}
            onJetonImpact={jetonImpact}
            commande={commande}
            onTapePossible={setTapePossible}
          />
        </div>
      )}
      <PluieJetons declencheur={pluie} quantite={resultat && resultat.totalGain >= resultat.totalDebit * 5 ? 28 : 16} />

      {/* Barre du haut */}
      <header className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center gap-2 p-3">
        <h2 className={cn("mr-1 font-heading text-xl font-black uppercase italic text-amber-300 @xl:text-2xl", OMBRE)}>Roulette</h2>
        <span
          className={cn("flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums", OMBRE)}
          aria-label={`Solde : ${formaterJetons(solde)} jetons fictifs, aucun argent réel`}
        >
          <Coins className="size-5 text-amber-400" aria-hidden />
          {formaterJetons(solde)}
        </span>
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <button type="button" className={BOUTON} aria-pressed={popup === "mises"} onClick={() => setPopup((p) => (p === "mises" ? null : "mises"))}>
            <ListChecks className="size-4" aria-hidden />
            <span className="sr-only @xl:not-sr-only">Liste des mises</span>
          </button>
          <button type="button" className={BOUTON} aria-pressed={popup === "croupier"} onClick={() => setPopup((p) => (p === "croupier" ? null : "croupier"))}>
            <BrainCircuit className="size-4" aria-hidden />
            <span className="sr-only @xl:not-sr-only">Croupier IA</span>
          </button>
          <button type="button" className={BOUTON} aria-pressed={popup === "regles"} onClick={() => setPopup((p) => (p === "regles" ? null : "regles"))}>
            <BookOpen className="size-4" aria-hidden />
            <span className="sr-only @xl:not-sr-only">Règles</span>
          </button>
          {onQuitter && (
            <button type="button" className={BOUTON} onClick={onQuitter}>
              Quitter
            </button>
          )}
        </span>
      </header>

      {/* Statut et résultat */}
      <div className="pointer-events-none absolute inset-x-0 top-14 z-10 flex flex-col items-center gap-1 px-3 text-center">
        <span className={cn("text-base font-semibold", OMBRE)}>{statut}</span>
        {jetonArme !== null && !enCours && (
          <span className={cn("flex items-center gap-1 text-sm text-sky-200", OMBRE)}>
            <Lock className="size-4" aria-hidden />
            Jeton de {jetonArme} prêt : il sera jeté sur la roue au lancement et retombera au hasard
          </span>
        )}
        {blocage && enCours && (
          <span className={cn("flex items-center gap-1 text-sm text-sky-200", OMBRE)}>
            <Lock className="size-4" aria-hidden />
            Alvéole {libelleNumero(blocage.numero)} bloquée : {casesPossibles(blocage.numero)} cases possibles, un plein
            passe à {formaterPourcentage(1 / casesPossibles(blocage.numero))}
          </span>
        )}
        {resultat && !enCours && (
          <div key={resultat.id} className={cn("flex flex-col items-center", OMBRE)}>
            <span className="font-mono text-3xl font-extrabold tabular-nums @xl:text-4xl">
              {resultat.variation > 0 ? "GAGNÉ " : resultat.variation === 0 ? "ÉGALITÉ " : "PERDU "}
              {resultat.variation > 0 ? <CompteurGain valeur={resultat.variation} /> : variationAffichee(resultat.variation)}
            </span>
            <span className="text-sm">
              Dépensé {formaterJetons(resultat.totalDebit)}
              {resultat.blocage ? ` (dont ${formaterJetons(resultat.blocage.valeur)} de blocage)` : ""} · gains {formaterJetons(resultat.totalGain)}
            </span>
          </div>
        )}
      </div>

      {/* Popups : liste des mises accessible, règles */}
      {popup && (
        <div
          role="dialog"
          aria-label={popup === "mises" ? "Liste des mises" : popup === "croupier" ? "Croupier IA" : "Règles du jeu"}
          className="absolute right-3 top-14 z-30 max-h-[60%] w-[min(24rem,calc(100%-1.5rem))] overflow-y-auto rounded-lg border border-white/25 bg-black/90 p-3 text-sm backdrop-blur"
        >
          <button
            type="button"
            onClick={() => setPopup(null)}
            aria-label="Fermer"
            className="absolute right-2 top-2 rounded p-1 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden />
          </button>
          {popup === "mises" ? (
            <>
              <h3 className="mb-2 pr-6 font-semibold">Liste des mises</h3>
              <ListeMises
                mises={mises}
                desactive={enCours}
                onAjouter={poser}
                onRetirer={retirer}
                jetonArme={jetonArme}
                onArmer={armer}
                onDesarmer={desarmer}
              />
            </>
          ) : popup === "croupier" ? (
            <>
              <h3 className="mb-2 pr-6 font-semibold">Croupier IA : le statisticien</h3>
              <Croupier mises={mises} solde={solde} />
            </>
          ) : (
            <>
              <h3 className="mb-2 pr-6 font-semibold">Règles du jeu</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>Roue américaine : 38 cases (1 à 36, 0 et 00). Chaque tirage est indépendant.</li>
                <li>Posez des jetons fictifs sur le tapis : un numéro, deux numéros, une douzaine, rouge/noir…</li>
                <li>Plus la mise couvre de numéros, plus elle gagne souvent mais moins elle paie : plein ×36, chance simple ×2.</li>
                <li>Le 0 et le 00 font perdre les mises extérieures : retour théorique de 94,7 % pour toutes les mises.</li>
                <li>
                  Jeton sur la roue : si vous l&apos;armez, un jeton est jeté sur la roue au lancement du tour et retombe au
                  hasard sur une alvéole, que la bille ne peut plus atteindre (37 cases possibles). Il peut bloquer l&apos;un de
                  vos numéros ou en libérer d&apos;autres : en moyenne il ne change pas vos chances, mais il rend le tour plus
                  imprévisible et coûte sa valeur. Un seul par tour, perdu après le tour.
                </li>
                <li>
                  Taper sur la roulette : tant que la bille tourne vite (début du tour, {TAPES_MAX} tapes au maximum), un coup
                  la relance en sens inverse et plus fort, et le résultat est tiré à nouveau. Cela ne change pas vos chances :
                  la position de la bille ne laisse rien deviner du résultat à ce moment-là.
                </li>
                <li>Aucun argent réel. Ce que vous y gagnez : voir ce que valent vraiment vos mises.</li>
              </ul>
            </>
          )}
        </div>
      )}

      {/* Barre du bas */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 p-3">
        <p className={cn("text-center text-sm", OMBRE)} aria-live="off">
          {texteSurvol}
        </p>
        {erreur && (
          <p role="alert" className={cn("text-sm font-semibold text-red-300", OMBRE)}>
            {erreur}
          </p>
        )}
        <div className="flex w-full flex-wrap items-end justify-center gap-x-5 gap-y-3">
          <div role="group" aria-label="Plateau de jetons : cliquez pour choisir, ou glissez sur le tapis" className="flex items-end gap-2">
            {VALEURS_JETONS.map((valeur) => (
              <button
                key={valeur}
                type="button"
                aria-label={`Jeton de ${valeur}`}
                aria-pressed={jetonChoisi === valeur}
                disabled={enCours}
                onPointerDown={(e) => debutGlisse(e, valeur)}
                onPointerMove={mouvementGlisse}
                onPointerUp={finGlisse}
                onPointerCancel={() => {
                  glisseRef.current = null
                  setGlisse(null)
                }}
                onClick={(e) => {
                  if (e.detail === 0) setJetonChoisi(valeur) // activation au clavier
                }}
                className={cn(
                  "touch-none rounded-full transition-transform hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-35",
                  jetonChoisi === valeur && "ring-4 ring-amber-300"
                )}
              >
                <Jeton valeur={valeur} taille={3} />
              </button>
            ))}
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className={cn("font-mono text-base font-bold tabular-nums", OMBRE)}>
              Mise : {formaterJetons(total)}
              {jetonArme !== null ? ` + jeton ${formaterJetons(jetonArme)}` : ""}
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              <button type="button" className={BOUTON} onClick={annuler} disabled={enCours || mises.length === 0}>
                Annuler
              </button>
              <button type="button" className={BOUTON} onClick={doubler} disabled={enCours || mises.length === 0}>
                Doubler
              </button>
              <button type="button" className={BOUTON} onClick={vider} disabled={enCours || mises.length === 0}>
                Vider
              </button>
              <button
                type="button"
                className={cn(BOUTON, jetonArme !== null && "border-sky-300 bg-sky-500/30")}
                aria-pressed={jetonArme !== null}
                onClick={() => armer(jetonChoisi)}
                disabled={enCours || webgl === false}
                title="Le jeton choisi sera jeté sur la roue au lancement et retombera au hasard sur une alvéole"
              >
                <Lock className="size-4" aria-hidden />
                {jetonArme !== null ? `Jeton de ${jetonArme} prêt` : "Jeter un jeton sur la roue"}
              </button>
            </div>
            {enCours ? (
              <button
                type="button"
                onClick={taper}
                disabled={!tapePossible || tapes >= TAPES_MAX}
                className="h-14 min-w-52 rounded-full bg-sky-500 px-8 text-xl font-extrabold text-black hover:bg-sky-400 focus-visible:ring-4 focus-visible:ring-white focus-visible:outline-none disabled:opacity-50"
              >
                {tapes >= TAPES_MAX
                  ? "Plus de tape"
                  : tapePossible
                    ? `Taper la roulette (${TAPES_MAX - tapes})`
                    : "La bille est trop lente"}
              </button>
            ) : (
              <button
                type="button"
                onClick={tourner}
                className="h-14 min-w-52 rounded-full bg-amber-500 px-8 text-xl font-extrabold text-black hover:bg-amber-400 focus-visible:ring-4 focus-visible:ring-white focus-visible:outline-none"
              >
                {resultat ? "Rejouer (Entrée)" : "Tourner"}
              </button>
            )}
            {solde < SEUIL_RECHARGE && !enCours && (
              <button type="button" className={BOUTON} onClick={() => recharger()}>
                Recharge gratuite : +{RECHARGE} jetons
              </button>
            )}
          </div>
        </div>
      </div>

      {glisse && (
        <span
          aria-hidden
          className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2 scale-110 drop-shadow-xl"
          style={{ left: glisse.x, top: glisse.y }}
        >
          <Jeton valeur={glisse.valeur} taille={3} />
        </span>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {annonce}
      </p>
    </div>
  )
}
