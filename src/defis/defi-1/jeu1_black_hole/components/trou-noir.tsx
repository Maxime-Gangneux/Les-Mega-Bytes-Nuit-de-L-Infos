"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { BarChart3, BookOpen, Brain, Coins, Flame, Sparkles, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import { MANCHES_AFFICHEES, SEUILS_RAPIDES } from "../data/reglages"
import { creerAlea, graineSecurisee } from "../lib/aleatoire"
import { analyserHabitudes, resumerPourDebrief } from "../lib/coach"
import {
  AUTO_MIN,
  MISE_MIN,
  MULTIPLICATEUR_MAX,
  VITESSE,
  evaluer,
  multiplicateurA,
  gainPour,
  multiplicateurAuDemontage,
  probabiliteAtteindre,
  tirerEffondrement,
  type Manche,
} from "../lib/crash"
import {
  formaterJetons,
  formaterMultiplicateur,
  formaterPourcentage,
  formaterVariation,
} from "../lib/format"
import { ajouterManche, useHistorique } from "../lib/historique"
import { RECHARGE, SEUIL_RECHARGE, crediter, debiter, recharger, soldeActuel, useJetons } from "../lib/jetons"
import { CHANCE_DOREE, PALIERS, VALEURS_JETONS, composerPile, serieEnCours } from "../lib/paliers"
import { creerMoteurSon, type MoteurSon } from "../lib/sons"
import type { EtatVisuel } from "../render/scene-trou-noir"
import type { JeuProps, PhaseManche } from "../types"
import { JetonsJetes, type LotJete } from "../../components/jetons-jetes"
import { CompteurGain, PluieJetons } from "../../components/effets-gain"
import { Jeton, PileJetons } from "../../components/jeton"
import { DebriefIA } from "../../components/debrief-ia"
import { SceneTrouNoir } from "./scene-trou-noir"

type MancheEnCours = Manche & { mise: number; debut: number; reglee: boolean }

type ResultatAffiche = {
  id: number
  gagne: boolean
  multiplicateur: number
  effondrement: number
  variation: number
  mise: number
  /** Dernier multiplicateur vu avant l'effondrement (manche perdue). */
  dernierVu: number
  /** Faux tant que le trou noir « fantôme » poursuit sa course après l'encaissement. */
  revele: boolean
}

/** Après un encaissement, le trou noir continue visuellement jusqu'à son vrai effondrement. */
type Fantome = {
  idResultat: number
  tEncaisse: number
  tEffondrement: number
  debutReel: number
  /** Accélération pour que l'attente ne dépasse pas ~6 s. */
  facteur: number
  effondrement: number
}

type Popup = "regles" | "coach" | "historique" | null

const OMBRE = "[text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
const BOUTON_ICONE =
  "border-white/30 bg-black/50 text-white hover:bg-white/20 hover:text-white aria-pressed:bg-white/25"
const PUCE =
  "rounded-full border border-white/30 bg-black/60 px-2.5 py-1 text-xs text-white hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-40"

const tirerDoree = () => creerAlea(graineSecurisee())() < CHANCE_DOREE

/** Couleur du multiplicateur : blanc → or → rouge avec la tension. */
const couleurTension = (t: number) => `hsl(${Math.round(50 - 50 * t)} 100% ${Math.round(92 - 30 * t)}%)`

/** Black Hole Crash : on glisse des jetons pour miser, puis on encaisse avant l'effondrement. */
export function TrouNoir({ className, onPartieTerminee, onQuitter }: JeuProps) {
  const solde = useJetons()
  const historique = useHistorique()

  const [phase, setPhase] = useState<PhaseManche>("attente")
  const [pile, setPile] = useState<number[]>(() => composerPile(50))
  const [autoTxt, setAutoTxt] = useState("")
  const [erreur, setErreur] = useState<string | null>(null)
  const [resultat, setResultat] = useState<ResultatAffiche | null>(null)
  const [annonce, setAnnonce] = useState("")
  const [popup, setPopup] = useState<Popup>(null)
  const [doree, setDoree] = useState(false)
  const [palier, setPalier] = useState<{ id: number; m: number } | null>(null)
  const [pluie, setPluie] = useState(0)
  const [lotJete, setLotJete] = useState<LotJete | null>(null)
  const [glisse, setGlisse] = useState<{ valeur: number; x: number; y: number } | null>(null)

  const mancheRef = useRef<MancheEnCours | null>(null)
  const etatRef = useRef<EtatVisuel>({
    phase: "attente",
    multiplicateur: 1,
    battement: 0,
    impulsion: 0,
    serie: 0,
    doree: false,
  })
  const multRef = useRef<HTMLSpanElement>(null)
  const sonRef = useRef<MoteurSon | null>(null)
  const racineRef = useRef<HTMLDivElement>(null)
  const zoneRef = useRef<HTMLButtonElement>(null)
  const encaisserRef = useRef<HTMLButtonElement>(null)
  const miserRef = useRef<HTMLButtonElement>(null)
  const rappelRef = useRef(onPartieTerminee)
  const paliersVusRef = useRef(0)
  const dernierBattementRef = useRef(0)
  const dernierVuRef = useRef(1)
  const minuterieRef = useRef(0)
  const glisseRef = useRef<{ valeur: number; x: number; y: number; deplace: boolean } | null>(null)
  const idResultatRef = useRef(0)
  const fantomeRef = useRef<Fantome | null>(null)

  const serie = serieEnCours(historique)

  useEffect(() => {
    rappelRef.current = onPartieTerminee
  }, [onPartieTerminee])

  useEffect(() => {
    etatRef.current.serie = serie
    etatRef.current.doree = doree
  }, [serie, doree])

  useEffect(() => {
    setDoree(tirerDoree())
  }, [])

  const analyse = useMemo(() => analyserHabitudes(historique), [historique])
  const demandeDebrief = useMemo(() => ({ jeu: "trou-noir" as const, ...resumerPourDebrief(historique) }), [historique])

  // Le focus suit le déroulement pour que Espace / Entrée restent dans le jeu.
  useEffect(() => {
    if (phase === "en-cours") encaisserRef.current?.focus({ preventScroll: true })
    else if (phase === "resultat") miserRef.current?.focus({ preventScroll: true })
  }, [phase])

  // Démontage : sons et minuteries coupés ; manche en cours réglée (mise perdue sauf encaissement auto ≤ M).
  useEffect(() => {
    return () => {
      window.clearTimeout(minuterieRef.current)
      sonRef.current?.fermer()
      sonRef.current = null
      const manche = mancheRef.current
      if (!manche || manche.reglee) return
      manche.reglee = true
      const multiplicateur = multiplicateurAuDemontage(manche)
      const gain = multiplicateur !== null ? gainPour(manche.mise, multiplicateur) : 0
      if (gain > 0) crediter(gain)
      ajouterManche({
        mise: manche.mise,
        cible: multiplicateur ?? manche.auto,
        effondrement: manche.effondrement,
        gagne: multiplicateur !== null,
        variationJetons: gain - manche.mise,
      })
      rappelRef.current?.({
        jeu: "trou-noir",
        gagne: multiplicateur !== null,
        variationJetons: gain - manche.mise,
      })
    }
  }, [])

  const mise = pile.reduce((a, b) => a + b, 0)

  const finLot = useCallback(() => setLotJete(null), [])

  function afficherMultiplicateur(m: number, tension: number, fantome = false) {
    const el = multRef.current
    if (!el) return
    el.textContent = formaterMultiplicateur(m)
    el.style.color = fantome ? "hsl(0 0% 72%)" : couleurTension(tension)
    el.style.opacity = fantome ? "0.6" : "1"
    el.style.transform = `scale(${1 + 0.4 * tension})`
  }

  /** Règle la manche une seule fois (protégé contre le double clic et la boucle d'animation). */
  function regler(manche: MancheEnCours, statut: "encaisse" | "effondre", multiplicateur: number) {
    if (manche.reglee) return
    manche.reglee = true
    const gagne = statut === "encaisse"
    const gain = gagne ? gainPour(manche.mise, multiplicateur) : 0
    const variation = gain - manche.mise
    if (gain > 0) crediter(gain)
    ajouterManche({
      mise: manche.mise,
      cible: gagne ? multiplicateur : manche.auto,
      effondrement: manche.effondrement,
      gagne,
      variationJetons: variation,
    })
    etatRef.current.phase = gagne ? "encaisse" : "effondre"
    etatRef.current.multiplicateur = gagne ? multiplicateur : manche.effondrement
    afficherMultiplicateur(gagne ? multiplicateur : manche.effondrement, gagne ? 0.2 : 1)
    idResultatRef.current += 1
    setResultat({
      id: idResultatRef.current,
      gagne,
      multiplicateur,
      effondrement: manche.effondrement,
      variation,
      mise: manche.mise,
      dernierVu: dernierVuRef.current,
      revele: !gagne,
    })
    fantomeRef.current = null
    if (gagne && manche.effondrement > multiplicateur) {
      // Le trou noir va jusqu'au bout, même après l'encaissement (effet de déception)
      const tEncaisse = (performance.now() - manche.debut) / 1000
      const tEffondrement = Math.log(manche.effondrement + 0.01) / VITESSE
      fantomeRef.current = {
        idResultat: idResultatRef.current,
        tEncaisse,
        tEffondrement,
        debutReel: performance.now(),
        facteur: Math.max(1, (tEffondrement - tEncaisse) / 6),
        effondrement: manche.effondrement,
      }
    } else if (gagne) {
      setResultat((r) => (r ? { ...r, revele: true } : r))
    }
    setPhase("resultat")
    setPalier(null)
    if (gagne) setPluie((n) => n + 1)
    setDoree(tirerDoree()) // annoncée avant la prochaine mise
    setAnnonce(
      gagne
        ? `Encaissé à ${formaterMultiplicateur(multiplicateur)} : ${formaterVariation(variation)} jetons.`
        : `Effondrement à ${formaterMultiplicateur(manche.effondrement)} : mise de ${formaterJetons(manche.mise)} jetons perdue.`
    )
    if (gagne) sonRef.current?.encaisser(multiplicateur >= 5, fantomeRef.current !== null)
    else sonRef.current?.effondrer()
    rappelRef.current?.({ jeu: "trou-noir", gagne, variationJetons: variation })
  }

  /** Appelée à chaque image : le temps vient de performance.now(), pas du nombre d'images. */
  function suivreFantome(f: Fantome) {
    const t = f.tEncaisse + ((performance.now() - f.debutReel) / 1000) * f.facteur
    if (t >= f.tEffondrement) {
      fantomeRef.current = null
      etatRef.current.phase = "effondre"
      etatRef.current.multiplicateur = f.effondrement
      afficherMultiplicateur(f.effondrement, 1)
      setResultat((r) => (r && r.id === f.idResultat ? { ...r, revele: true } : r))
      setAnnonce(`Le trou noir s'est effondré à ${formaterMultiplicateur(f.effondrement)}.`)
      sonRef.current?.effondrer()
      return
    }
    const m = multiplicateurA(t)
    const tension = Math.pow(Math.log(Math.max(1, m)) / Math.log(MULTIPLICATEUR_MAX), 0.7)
    etatRef.current.phase = "en-cours"
    etatRef.current.multiplicateur = m
    afficherMultiplicateur(m, tension, true)
    // Le son continue : grondement et battement de cœur suivent la course fantôme.
    sonRef.current?.majMultiplicateur(m)
    const maintenant = performance.now()
    if (maintenant - dernierBattementRef.current > 1000 / (0.8 + 2 * tension)) {
      dernierBattementRef.current = maintenant
      etatRef.current.battement += 1
      sonRef.current?.battement(tension)
    }
  }

  function suivreManche(maintenant: number) {
    if (fantomeRef.current) suivreFantome(fantomeRef.current)
    const manche = mancheRef.current
    if (!manche || manche.reglee) return
    const ev = evaluer(manche, (performance.now() - manche.debut) / 1000)
    if (ev.statut !== "en-cours") {
      regler(manche, ev.statut, ev.multiplicateur)
      return
    }
    const m = ev.multiplicateur
    const tension = Math.pow(Math.log(Math.max(1, m)) / Math.log(MULTIPLICATEUR_MAX), 0.7)
    dernierVuRef.current = m
    etatRef.current.phase = "en-cours"
    etatRef.current.multiplicateur = m
    afficherMultiplicateur(m, tension)
    sonRef.current?.majMultiplicateur(m)

    // Battement de cœur : de 0,8 à 2,8 par seconde (jamais plus de 3 par seconde).
    if (maintenant - dernierBattementRef.current > 1000 / (0.8 + 2 * tension)) {
      dernierBattementRef.current = maintenant
      etatRef.current.battement += 1
      sonRef.current?.battement(tension)
    }

    // Paliers de célébration
    while (paliersVusRef.current < PALIERS.length && m >= PALIERS[paliersVusRef.current]) {
      const indice = paliersVusRef.current
      paliersVusRef.current += 1
      etatRef.current.impulsion += 1
      sonRef.current?.palier(indice)
      setPalier({ id: indice + 1, m: PALIERS[indice] })
      window.clearTimeout(minuterieRef.current)
      minuterieRef.current = window.setTimeout(() => setPalier(null), 1400)
    }
  }

  function lancer() {
    const enCours = mancheRef.current
    if (enCours && !enCours.reglee) return // double clic
    if (mise < MISE_MIN) {
      setErreur(`Posez au moins ${MISE_MIN} jetons dans la zone de mise.`)
      return
    }
    if (mise > soldeActuel()) {
      setErreur("Vous n'avez pas assez de jetons pour cette mise.")
      return
    }
    let auto: number | null = null
    if (autoTxt.trim() !== "") {
      const valeur = Number(autoTxt.replace(",", "."))
      if (!Number.isFinite(valeur) || valeur < AUTO_MIN || valeur > MULTIPLICATEUR_MAX) {
        setErreur(`L'encaissement automatique doit être entre ${AUTO_MIN.toString().replace(".", ",")} et ${MULTIPLICATEUR_MAX}.`)
        return
      }
      auto = Math.floor(valeur * 100) / 100
    }
    if (!debiter(mise)) {
      setErreur("Vous n'avez pas assez de jetons pour cette mise.")
      return
    }
    fantomeRef.current = null
    setErreur(null)
    setResultat(null)
    setPopup(null)
    // Les jetons partent de la zone de mise vers le trou noir.
    const racine = racineRef.current?.getBoundingClientRect()
    const zone = zoneRef.current?.getBoundingClientRect()
    if (racine && zone) {
      idResultatRef.current += 1
      setLotJete({
        id: idResultatRef.current,
        valeurs: pile,
        depart: { x: zone.left + zone.width / 2 - racine.left, y: zone.top + zone.height / 2 - racine.top },
        arrivee: { x: racine.width / 2, y: racine.height * 0.4 },
      })
    }
    sonRef.current?.jeter()
    // Le tirage est fait avant l'animation et n'est jamais affiché avant la fin.
    const effondrement = tirerEffondrement(creerAlea(graineSecurisee()))
    mancheRef.current = { mise, auto, effondrement, debut: performance.now(), reglee: false }
    paliersVusRef.current = 0
    dernierBattementRef.current = 0
    dernierVuRef.current = 1
    etatRef.current.phase = "en-cours"
    etatRef.current.multiplicateur = 1
    afficherMultiplicateur(1, 0)
    setAnnonce(`Manche lancée, mise de ${formaterJetons(mise)} jetons.`)
    sonRef.current?.arreterGrondement() // course fantôme en cours : on repart de zéro
    sonRef.current?.lancer()
    setPhase("en-cours")
  }

  function encaisser() {
    const manche = mancheRef.current
    if (!manche || manche.reglee) return
    const ev = evaluer(manche, (performance.now() - manche.debut) / 1000)
    if (ev.statut === "en-cours") {
      if (ev.multiplicateur <= 1) return // aucun encaissement possible à ×1,00
      regler(manche, "encaisse", ev.multiplicateur)
    } else {
      regler(manche, ev.statut, ev.multiplicateur)
    }
  }

  // --- Jetons : glisser-déposer, clic et clavier ---

  function ajouterJeton(valeur: number) {
    if (phase === "en-cours") return
    if (mise + valeur > solde) {
      setErreur("Pas assez de jetons pour en poser un de plus.")
      return
    }
    setErreur(null)
    setPile((p) => (p.length >= 60 ? p : [...p, valeur]))
    sonRef.current?.clac()
  }

  function retirerJeton() {
    if (phase === "en-cours") return
    setPile((p) => p.slice(0, -1))
    sonRef.current?.clac()
  }

  function debutGlisse(e: PointerEvent<HTMLButtonElement>, valeur: number) {
    if (phase === "en-cours" || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    glisseRef.current = { valeur, x: e.clientX, y: e.clientY, deplace: false }
  }

  function mouvementGlisse(e: PointerEvent<HTMLButtonElement>) {
    const g = glisseRef.current
    const racine = racineRef.current
    if (!g || !racine) return
    if (!g.deplace && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) g.deplace = true
    if (g.deplace) {
      const r = racine.getBoundingClientRect()
      setGlisse({ valeur: g.valeur, x: e.clientX - r.left, y: e.clientY - r.top })
    }
  }

  function finGlisse(e: PointerEvent<HTMLButtonElement>) {
    const g = glisseRef.current
    glisseRef.current = null
    setGlisse(null)
    if (!g) return
    if (!g.deplace) {
      ajouterJeton(g.valeur) // simple clic ou toucher
      return
    }
    const zone = zoneRef.current?.getBoundingClientRect()
    if (
      zone &&
      e.clientX >= zone.left - 24 &&
      e.clientX <= zone.right + 24 &&
      e.clientY >= zone.top - 24 &&
      e.clientY <= zone.bottom + 24
    ) {
      ajouterJeton(g.valeur)
    }
  }

  function annulerGlisse() {
    glisseRef.current = null
    setGlisse(null)
  }

  function surClavier(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && popup) {
      setPopup(null)
      return
    }
    if (e.target instanceof HTMLInputElement) return
    const manche = mancheRef.current
    if (e.key === " " && manche && !manche.reglee) {
      e.preventDefault()
      encaisser()
    } else if (e.key === "Enter" && (!manche || manche.reglee) && e.target === racineRef.current) {
      e.preventDefault()
      lancer()
    }
  }

  /** Le son est toujours actif : les navigateurs exigent un geste, il démarre donc au premier clic ou à la première touche. */
  function amorcerSon() {
    if (sonRef.current) return
    sonRef.current = creerMoteurSon()
    sonRef.current.activer()
  }

  function basculerPopup(p: Exclude<Popup, null>) {
    setPopup((actuel) => (actuel === p ? null : p))
  }

  const enCours = phase === "en-cours"
  const autoNombre = autoTxt.trim() !== "" ? Number(autoTxt.replace(",", ".")) : null
  const autoValide = autoNombre !== null && autoNombre >= AUTO_MIN && autoNombre <= MULTIPLICATEUR_MAX
  const peutRecharger = solde < SEUIL_RECHARGE && !enCours
  const dernieres = historique.slice(-MANCHES_AFFICHEES).reverse()

  const statut = enCours
    ? "Le trou noir absorbe de la matière…"
    : resultat
      ? resultat.gagne
        ? resultat.revele
          ? `Encaissé à ${formaterMultiplicateur(resultat.multiplicateur)}`
          : `Encaissé à ${formaterMultiplicateur(resultat.multiplicateur)} · le trou noir continue…`
        : `Effondrement à ${formaterMultiplicateur(resultat.effondrement)}`
      : "Posez vos jetons et lancez la manche"

  return (
    <div
      ref={racineRef}
      role="group"
      aria-label="Black Hole Crash"
      tabIndex={-1}
      onKeyDown={surClavier}
      onPointerDownCapture={amorcerSon}
      onKeyDownCapture={amorcerSon}
      className={cn("@container relative isolate h-full min-h-[36rem] w-full overflow-hidden text-white", className)}
    >
      <SceneTrouNoir
        etatRef={etatRef}
        onImage={suivreManche}
        description="Trou noir en 3D entouré d'un disque de matière. Plus le multiplicateur monte, plus il vibre et se déforme, jusqu'à l'effondrement."
        className="absolute inset-0"
      />
      <JetonsJetes lot={lotJete} onFini={finLot} />
      <PluieJetons declencheur={pluie} quantite={doree ? 28 : 16} />

      {/* Barre du haut */}
      <header className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center gap-2 p-3">
        <h2 className={cn("mr-1 font-heading text-xl font-black uppercase italic text-amber-300 @xl:text-2xl", OMBRE)}>
          Black Hole Crash
        </h2>
        <span
          className={cn("flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums", OMBRE)}
          aria-label={`Solde : ${formaterJetons(solde)} jetons fictifs, aucun argent réel`}
        >
          <Coins className="size-5 text-amber-400" aria-hidden />
          {formaterJetons(solde)}
        </span>
        {serie >= 2 && (
          <span className={cn("flex items-center gap-1 rounded-full bg-orange-600/80 px-2.5 py-0.5 text-sm font-semibold")}>
            <Flame className="size-4" aria-hidden />
            Série de {serie}
          </span>
        )}
        {doree && (
          <span className="flex items-center gap-1 rounded-full bg-amber-400/90 px-2.5 py-0.5 text-sm font-semibold text-black">
            <Sparkles className="size-4" aria-hidden />
            Trou noir doré
          </span>
        )}
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" aria-pressed={popup === "coach"} onClick={() => basculerPopup("coach")} className={BOUTON_ICONE}>
            <Brain aria-hidden />
            <span className="sr-only @xl:not-sr-only">Coach</span>
          </Button>
          <Button type="button" size="sm" variant="outline" aria-pressed={popup === "historique"} onClick={() => basculerPopup("historique")} className={BOUTON_ICONE}>
            <BarChart3 aria-hidden />
            <span className="sr-only @xl:not-sr-only">Historique</span>
          </Button>
          <Button type="button" size="sm" variant="outline" aria-pressed={popup === "regles"} onClick={() => basculerPopup("regles")} className={BOUTON_ICONE}>
            <BookOpen aria-hidden />
            <span className="sr-only @xl:not-sr-only">Règles</span>
          </Button>
          {onQuitter && (
            <Button type="button" size="sm" variant="secondary" onClick={onQuitter}>
              Quitter
            </Button>
          )}
        </span>
      </header>

      {/* Multiplicateur, palier et résultat */}
      <div className="pointer-events-none absolute inset-x-0 top-14 z-10 flex flex-col items-center gap-1 px-3 text-center">
        <span
          ref={multRef}
          aria-hidden
          className={cn("block origin-center font-mono text-5xl font-extrabold tabular-nums @xl:text-7xl", OMBRE)}
          style={{ color: couleurTension(0) }}
        >
          ×1,00
        </span>
        <span className={cn("text-sm font-medium", OMBRE)}>{statut}</span>
        {palier && (
          <span
            key={palier.id}
            className="rounded-full bg-amber-400 px-4 py-1 text-lg font-extrabold text-black shadow-lg"
          >
            PALIER {formaterMultiplicateur(palier.m)} !
          </span>
        )}
        {resultat && !enCours && (
          <div key={resultat.id} className={cn("flex flex-col items-center gap-0.5", OMBRE)}>
            <span className="font-mono text-3xl font-extrabold tabular-nums @xl:text-4xl">
              {resultat.gagne ? "GAGNÉ " : "PERDU "}
              {resultat.gagne ? <CompteurGain valeur={resultat.variation} /> : formaterVariation(resultat.variation)}
            </span>
            <span className="text-sm">
              {resultat.gagne && !resultat.revele
                ? "Jusqu'où serait-il monté ?"
                : resultat.gagne
                ? `Le trou noir tenait jusqu'à ${formaterMultiplicateur(resultat.effondrement)}${
                    resultat.effondrement > resultat.multiplicateur
                      ? ` : vous auriez pu gagner ${formaterJetons(gainPour(resultat.mise, resultat.effondrement) - resultat.mise)} jetons.`
                      : "."
                  }`
                : resultat.dernierVu > 1
                  ? `Vous étiez à ${formaterMultiplicateur(resultat.dernierVu)}, il s'est effondré à ${formaterMultiplicateur(resultat.effondrement)}. À un souffle !`
                  : `Il s'est effondré à ${formaterMultiplicateur(resultat.effondrement)}.`}
            </span>
          </div>
        )}
      </div>

      {/* Popups : coach, historique, règles */}
      {popup && (
        <div
          role="dialog"
          aria-label={popup === "coach" ? "Coach local" : popup === "historique" ? "Dernières manches" : "Règles du jeu"}
          className="absolute right-3 top-14 z-30 max-h-[45%] w-[min(22rem,calc(100%-1.5rem))] overflow-y-auto rounded-lg border border-white/25 bg-black/85 p-3 text-sm backdrop-blur"
        >
          <button
            type="button"
            onClick={() => setPopup(null)}
            aria-label="Fermer"
            className="absolute right-2 top-2 rounded p-1 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden />
          </button>
          {popup === "coach" && (
            <>
              <h3 className="pr-6 font-semibold">Coach local</h3>
              <p className="mb-2 text-xs text-white/75">
                Algorithme qui analyse vos {Math.min(historique.length, 20)} dernières manches dans ce navigateur. Il ne
                prédit jamais l&apos;effondrement.
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                {analyse.observations.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <DebriefIA demande={demandeDebrief} className="mt-2" />
            </>
          )}
          {popup === "historique" && (
            <>
              <h3 className="mb-2 pr-6 font-semibold">Dernières manches</h3>
              {dernieres.length === 0 ? (
                <p className="text-white/75">Aucune manche pour l&apos;instant.</p>
              ) : (
                <table className="w-full text-left">
                  <thead className="text-xs text-white/75">
                    <tr>
                      <th scope="col" className="pb-1 font-medium">Mise</th>
                      <th scope="col" className="pb-1 font-medium">Issue</th>
                      <th scope="col" className="pb-1 text-right font-medium">Jetons</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {dernieres.map((m, i) => (
                      <tr key={historique.length - i}>
                        <td className="py-0.5">{formaterJetons(m.mise)}</td>
                        <td className="py-0.5">
                          {m.gagne
                            ? `Encaissé ${formaterMultiplicateur(m.cible ?? 1)}`
                            : `Effondré ${formaterMultiplicateur(m.effondrement)}`}
                        </td>
                        <td className="py-0.5 text-right font-medium">{formaterVariation(m.variationJetons)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
          {popup === "regles" && (
            <>
              <h3 className="mb-2 pr-6 font-semibold">Règles du jeu</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>Glissez des jetons fictifs dans la zone de mise (ou cliquez dessus), puis lancez la manche.</li>
                <li>Le multiplicateur monte. « Encaisser » (ou Espace) avant l&apos;effondrement : mise × multiplicateur.</li>
                <li>Effondrement avant : mise perdue. Le moment est tiré avant la manche, et caché.</li>
                <li>Attendre rapporte plus mais réussit moins : ×2 arrive 47,5 % du temps, ×10 seulement 9,5 %.</li>
                <li>~6 % des manches s&apos;effondrent tout de suite. Retour théorique : 95 %, quelle que soit la stratégie.</li>
                <li>Séries, paliers et trou noir doré sont décoratifs : ils ne changent jamais les probabilités.</li>
                <li>Aucun argent réel : ce que vous y gagnez, c&apos;est de sentir le risque avec les vraies probabilités.</li>
              </ul>
            </>
          )}
        </div>
      )}

      {/* Barre du bas : encaissement auto, jetons, zone de mise, action */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 p-3">
        {erreur && (
          <p role="alert" className={cn("text-sm font-semibold text-red-300", OMBRE)}>
            {erreur}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Label htmlFor="trou-noir-auto" className={cn("text-xs text-white", OMBRE)}>
            Encaissement auto ×
          </Label>
          <input
            id="trou-noir-auto"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="aucun"
            value={autoTxt}
            disabled={enCours}
            onChange={(e) => setAutoTxt(e.target.value)}
            aria-describedby="trou-noir-auto-aide"
            className="h-8 w-20 rounded-md border border-white/30 bg-black/60 px-2 text-sm text-white tabular-nums outline-none placeholder:text-white/50 focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-40"
          />
          {SEUILS_RAPIDES.map((s) => (
            <button key={s} type="button" className={PUCE} disabled={enCours} onClick={() => setAutoTxt(String(s))}>
              {formaterMultiplicateur(s)} · {formaterPourcentage(probabiliteAtteindre(s))}
            </button>
          ))}
          <button type="button" className={PUCE} disabled={enCours} onClick={() => setAutoTxt("")}>
            Aucun
          </button>
        </div>
        <p id="trou-noir-auto-aide" className={cn("text-xs", OMBRE)}>
          {autoValide
            ? `Chance réelle d'atteindre ${formaterMultiplicateur(autoNombre)} : ${formaterPourcentage(probabiliteAtteindre(autoNombre))}.`
            : "Sans seuil : encaissez à la main (bouton ou Espace)."}
        </p>

        <div className="flex w-full flex-wrap items-end justify-center gap-x-5 gap-y-3">
          <div role="group" aria-label="Jetons à miser" className="flex items-end gap-2">
            {VALEURS_JETONS.map((valeur) => (
              <button
                key={valeur}
                type="button"
                aria-label={`Poser un jeton de ${valeur}`}
                disabled={enCours || mise + valeur > solde}
                onPointerDown={(e) => debutGlisse(e, valeur)}
                onPointerMove={mouvementGlisse}
                onPointerUp={finGlisse}
                onPointerCancel={annulerGlisse}
                onClick={(e) => {
                  if (e.detail === 0) ajouterJeton(valeur) // activation au clavier
                }}
                className="touch-none rounded-full transition-transform hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-35 disabled:hover:translate-y-0"
              >
                <Jeton valeur={valeur} taille={3.25} />
              </button>
            ))}
          </div>

          <button
            ref={zoneRef}
            type="button"
            disabled={enCours || pile.length === 0}
            onClick={retirerJeton}
            aria-label={`Zone de mise : ${formaterJetons(mise)} jetons. Activer pour retirer le dernier jeton.`}
            className="flex h-24 w-28 flex-col items-center justify-end gap-1 rounded-[50%] border-2 border-dashed border-white/50 bg-emerald-950/40 pb-2 focus-visible:ring-4 focus-visible:ring-amber-400 focus-visible:outline-none"
          >
            {pile.length === 0 ? (
              <span className="m-auto px-3 text-center text-xs">Glissez vos jetons ici</span>
            ) : enCours ? (
              <span className="m-auto px-3 text-center text-xs font-semibold">
                Mise engagée : {formaterJetons(mise)}
              </span>
            ) : (
              <>
                <PileJetons pile={pile} />
                <span className="-mt-1 rounded bg-black/70 px-1.5 font-mono text-xs font-bold tabular-nums">
                  {formaterJetons(mise)}
                </span>
              </>
            )}
          </button>

          <div className="flex w-full max-w-[16rem] flex-col gap-2">
            {enCours ? (
              <Button
                ref={encaisserRef}
                type="button"
                size="lg"
                onClick={encaisser}
                className="h-16 w-full animate-pulse bg-emerald-500 text-xl font-extrabold text-white hover:bg-emerald-400 focus-visible:ring-4 focus-visible:ring-amber-300 motion-reduce:animate-none"
              >
                Encaisser (Espace)
              </Button>
            ) : (
              <Button
                ref={miserRef}
                type="button"
                size="lg"
                onClick={lancer}
                className="h-16 w-full bg-amber-500 text-xl font-extrabold text-black hover:bg-amber-400 focus-visible:ring-4 focus-visible:ring-white"
              >
                {resultat ? "Rejouer (Entrée)" : "Miser"}
              </Button>
            )}
            {!enCours && (
              <span className="flex justify-center gap-1.5">
                <button type="button" className={PUCE} onClick={() => setPile(composerPile(Math.min(solde, 60 * 500)))}>
                  Tout miser
                </button>
                <button type="button" className={PUCE} onClick={() => setPile([])}>
                  Vider
                </button>
              </span>
            )}
            {peutRecharger && (
              <Button type="button" variant="outline" onClick={() => recharger()} className={BOUTON_ICONE}>
                Recharge gratuite : +{RECHARGE} jetons
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Jeton en cours de glissement */}
      {glisse && (
        <span
          aria-hidden
          className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2 scale-110 drop-shadow-xl"
          style={{ left: glisse.x, top: glisse.y }}
        >
          <Jeton valeur={glisse.valeur} taille={3.25} />
        </span>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {annonce}
      </p>
    </div>
  )
}
