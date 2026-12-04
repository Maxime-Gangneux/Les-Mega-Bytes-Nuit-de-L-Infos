/**
 * Sons de la roulette : échantillons de jetons CC0 (Kenney, public/defi-1/jeu4-roulette/sons/)
 * et sons synthétisés (roue qui tourne, bille). Toujours actifs : ils démarrent au premier geste
 * du joueur dans le jeu (condition imposée par les navigateurs).
 */
const DOSSIER = "/defi-1/jeu4-roulette/sons/"
const ECHANTILLONS = {
  pose: ["chip-lay-1", "chip-lay-2", "chip-lay-3"],
  jete: ["chips-stack-1", "chips-stack-2", "chips-stack-3", "chips-stack-4", "chips-stack-5", "chips-stack-6"],
  manipule: ["chips-handle-1", "chips-handle-2", "chips-handle-3", "chips-handle-4", "chips-handle-5", "chips-handle-6"],
  gain: ["chips-collide-1", "chips-collide-2", "chips-collide-3", "chips-collide-4"],
  pieces: ["piece-1", "piece-2", "piece-3"],
  victoire: ["victoire"],
} as const
type Famille = keyof typeof ECHANTILLONS

export type MoteurSon = {
  activer: () => void
  pose: () => void
  lancer: () => void
  /** Le jeton est jeté sur la roue. */
  jeter: () => void
  /** Tape sur la roulette : la bille repart. */
  tape: () => void
  /** Bille qui passe un séparateur ; `vitesse` entre 0 (lente) et 1 (rapide). */
  tic: (vitesse: number) => void
  chute: () => void
  gain: (gros: boolean) => void
  perte: () => void
  fermer: () => void
}

export function creerMoteurSon(): MoteurSon {
  let ctx: AudioContext | null = null
  const tampons = new Map<string, AudioBuffer>()
  let dernierTic = 0

  const ouvrir = (): AudioContext | null => {
    if (ctx) return ctx
    const Fabrique: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Fabrique) return null
    try {
      ctx = new Fabrique()
    } catch {
      ctx = null
    }
    return ctx
  }

  const charger = (c: AudioContext) => {
    for (const nom of Object.values(ECHANTILLONS).flat()) {
      fetch(`${DOSSIER}${nom}.ogg`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
        .then((donnees) => c.decodeAudioData(donnees))
        .then((tampon) => {
          if (ctx === c) tampons.set(nom, tampon)
        })
        .catch(() => undefined)
    }
  }

  const echantillon = (famille: Famille, volume: number, delai = 0): boolean => {
    if (!ctx) return false
    const choix = ECHANTILLONS[famille].filter((n) => tampons.has(n))
    if (choix.length === 0) return false
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = tampons.get(choix[Math.floor(Math.random() * choix.length)]) ?? null
    gain.gain.value = volume
    source.connect(gain).connect(ctx.destination)
    source.start(ctx.currentTime + delai)
    return true
  }

  const note = (freq: number, debut: number, duree: number, type: OscillatorType, volume: number, freqFin?: number) => {
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t0 = ctx.currentTime + debut
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (freqFin !== undefined) osc.frequency.exponentialRampToValueAtTime(freqFin, t0 + duree)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + duree + 0.05)
  }

  /** Bruit filtré dont le timbre glisse de `f0` à `f1` : sert au souffle de la roue. */
  const souffle = (f0: number, f1: number, duree: number, volume: number) => {
    if (!ctx) return
    const tampon = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duree), ctx.sampleRate)
    const donnees = tampon.getChannelData(0)
    for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    const filtre = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    const t0 = ctx.currentTime
    source.buffer = tampon
    filtre.type = "bandpass"
    filtre.Q.value = 1.5
    filtre.frequency.setValueAtTime(f0, t0)
    filtre.frequency.exponentialRampToValueAtTime(f1, t0 + duree)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.6)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
    source.connect(filtre).connect(gain).connect(ctx.destination)
    source.start(t0)
  }

  return {
    activer() {
      const c = ouvrir()
      if (!c) return
      void c.resume()
      charger(c)
    },
    pose() {
      echantillon("pose", 0.8)
    },
    lancer() {
      echantillon("manipule", 0.6)
      souffle(900, 250, 8, 0.25) // la roue lancée
      note(110, 0, 8, "sine", 0.05, 70)
    },
    tape() {
      note(180, 0, 0.09, "square", 0.12, 90) // coup sec
      note(95, 0, 0.18, "sine", 0.2, 60)
      souffle(1400, 350, 3.5, 0.18) // la bille relancée
    },
    jeter() {
      for (let i = 0; i < 2; i++) echantillon("jete", 0.8, i * 0.1)
      echantillon("manipule", 0.5, 0.05)
    },
    tic(vitesse) {
      if (!ctx || ctx.currentTime - dernierTic < 0.045) return
      dernierTic = ctx.currentTime
      note(1500 + vitesse * 900, 0, 0.03, "square", 0.03 + 0.03 * vitesse, 700)
    },
    chute() {
      note(520, 0, 0.08, "triangle", 0.12, 260)
      echantillon("pose", 0.6, 0.05)
    },
    gain(gros) {
      echantillon("gain", 0.9)
      echantillon("gain", 0.7, 0.12)
      echantillon("pieces", 0.8, 0.1)
      echantillon("pieces", 0.6, 0.3)
      echantillon("manipule", 0.8, 0.25)
      if (gros) echantillon("victoire", 0.9, 0.2)
    },
    perte() {
      note(196, 0, 0.5, "triangle", 0.12, 130)
      echantillon("manipule", 0.5, 0.1)
    },
    fermer() {
      tampons.clear()
      if (ctx) {
        void ctx.close().catch(() => undefined)
        ctx = null
      }
    },
  }
}
