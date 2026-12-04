/**
 * Sons : échantillons de casino CC0 (Kenney, public/defi-1/trou-noir/audio/) et sons synthétisés
 * avec la Web Audio API (grondement, explosion, paliers). Désactivés par défaut (activés par un bouton).
 */

export type MoteurSon = {
  /** À appeler depuis un geste de l'utilisateur. */
  activer: () => void
  couper: () => void
  lancer: () => void
  majMultiplicateur: (m: number) => void
  /** `gros` : gain important (≥ ×5), le jingle de victoire s'ajoute aux pièces. */
  encaisser: (gros?: boolean, garderGrondement?: boolean) => void
  /** Coupe le grondement seul (nouvelle manche pendant la course fantôme). */
  arreterGrondement: () => void
  effondrer: () => void
  /** Battement de cœur qui s'accélère avec la tension (intensité 0 → 1). */
  battement: (intensite: number) => void
  palier: (indice: number) => void
  /** Jeton posé sur la table. */
  clac: () => void
  /** Les jetons sont jetés dans le trou noir. */
  jeter: () => void
  fermer: () => void
}

type FabriqueContexte = typeof AudioContext

/** Échantillons de jetons (public/defi-1/trou-noir/audio/). */
const DOSSIER = "/defi-1/trou-noir/audio/"
const ECHANTILLONS = {
  pose: ["chip-lay-1", "chip-lay-2", "chip-lay-3"],
  jete: ["chips-stack-1", "chips-stack-2", "chips-stack-3", "chips-stack-4", "chips-stack-5", "chips-stack-6"],
  manipule: ["chips-handle-1", "chips-handle-2", "chips-handle-3", "chips-handle-4", "chips-handle-5", "chips-handle-6"],
  gain: ["chips-collide-1", "chips-collide-2", "chips-collide-3", "chips-collide-4"],
  pieces: ["piece-1", "piece-2", "piece-3"],
  victoire: ["victoire"],
} as const
type Famille = keyof typeof ECHANTILLONS

export function creerMoteurSon(): MoteurSon {
  let ctx: AudioContext | null = null
  let actif = false
  let bourdon: {
    oscs: OscillatorNode[]
    gain: GainNode
    filtre: BiquadFilterNode
    lfo: OscillatorNode
    profondeur: GainNode
  } | null = null
  // Effet de palier : le grondement chute d'un coup, puis remonte plus fort qu'avant.
  let renfort = 0
  let dernierT = 0
  let silenceJusqua = 0
  const niveau = () => 0.09 + 0.1 * dernierT + renfort
  const tampons = new Map<string, AudioBuffer>()
  let chargement = false

  /** Charge les échantillons une fois ; en cas d'échec, les sons synthétisés prennent le relais. */
  const charger = () => {
    const c = ctx
    if (!c || chargement) return
    chargement = true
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

  /** Joue un échantillon de la famille ; renvoie false s'il n'est pas (encore) chargé. */
  const echantillon = (famille: Famille, volume: number, delai = 0): boolean => {
    if (!ctx) return false
    const choix = ECHANTILLONS[famille].filter((n) => tampons.has(n))
    if (choix.length === 0) return false
    const nom = choix[Math.floor(Math.random() * choix.length)]
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = tampons.get(nom) ?? null
    gain.gain.value = volume
    source.connect(gain).connect(ctx.destination)
    source.start(ctx.currentTime + delai)
    return true
  }

  const ouvrir = (): AudioContext | null => {
    if (ctx) return ctx
    const Fabrique: FabriqueContexte | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: FabriqueContexte }).webkitAudioContext
    if (!Fabrique) return null
    try {
      ctx = new Fabrique()
    } catch {
      ctx = null
    }
    return ctx
  }

  const note = (
    freq: number,
    debut: number,
    duree: number,
    type: OscillatorType,
    volume: number,
    freqFin?: number
  ) => {
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t0 = ctx.currentTime + debut
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (freqFin !== undefined) osc.frequency.exponentialRampToValueAtTime(freqFin, t0 + duree)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + duree + 0.05)
  }

  /** Onde grave : monte doucement, culmine puis retombe, comme une vague. */
  const onde = (
    freq: number,
    freqFin: number,
    duree: number,
    volume: number,
    type: OscillatorType = "sine",
    coupure = 900
  ) => {
    if (!ctx) return
    const osc = ctx.createOscillator()
    const filtre = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    const t0 = ctx.currentTime
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    osc.frequency.exponentialRampToValueAtTime(freqFin, t0 + duree)
    filtre.type = "lowpass"
    filtre.frequency.value = coupure
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(volume, t0 + duree * 0.35)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
    osc.connect(filtre).connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + duree + 0.05)
  }

  const arreterBourdon = () => {
    if (!bourdon || !ctx) return
    const { oscs, gain, lfo } = bourdon
    bourdon = null
    gain.gain.cancelScheduledValues(ctx.currentTime)
    gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05)
    for (const o of [...oscs, lfo]) o.stop(ctx.currentTime + 0.3)
  }

  return {
    activer() {
      const c = ouvrir()
      if (!c) return
      actif = true
      void c.resume()
      charger()
    },
    couper() {
      actif = false
      arreterBourdon()
    },
    lancer() {
      if (!actif || !ctx || bourdon) return
      // Grondement énervé : deux dents de scie désaccordées + sous-grave carré, saturés, avec trémolo.
      const oscs = [
        { type: "sawtooth" as const, rapport: 1, detune: -14 },
        { type: "sawtooth" as const, rapport: 1, detune: 14 },
        { type: "square" as const, rapport: 0.5, detune: 0 },
      ].map(({ type, rapport, detune }) => {
        const o = ctx!.createOscillator()
        o.type = type
        o.frequency.value = 50 * rapport
        o.detune.value = detune
        return o
      })
      const saturation = ctx.createWaveShaper()
      const courbe = new Float32Array(512)
      for (let i = 0; i < courbe.length; i++) courbe[i] = Math.tanh(((i / 255.5) - 1) * 6)
      saturation.curve = courbe
      const filtre = ctx.createBiquadFilter()
      filtre.type = "lowpass"
      filtre.Q.value = 6
      filtre.frequency.value = 350
      const gain = ctx.createGain()
      gain.gain.value = 0.0001
      gain.gain.setTargetAtTime(0.09, ctx.currentTime, 0.1)
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 5
      const profondeur = ctx.createGain()
      profondeur.gain.value = 0.04
      lfo.connect(profondeur).connect(gain.gain)
      for (const o of oscs) o.connect(saturation)
      saturation.connect(filtre).connect(gain).connect(ctx.destination)
      for (const o of [...oscs, lfo]) o.start()
      renfort = 0
      dernierT = 0
      silenceJusqua = 0
      bourdon = { oscs, gain, filtre, lfo, profondeur }
    },
    majMultiplicateur(m) {
      if (!bourdon || !ctx) return
      // Plus le trou noir grossit : plus aigu, plus fort, plus ouvert, trémolo plus rapide.
      const t = Math.pow(Math.log(Math.max(1, m)) / Math.log(100), 0.7)
      const maintenant = ctx.currentTime
      const [a, b, sub] = bourdon.oscs
      a.frequency.setTargetAtTime(50 + 150 * t, maintenant, 0.08)
      b.frequency.setTargetAtTime(50 + 150 * t, maintenant, 0.08)
      sub.frequency.setTargetAtTime(25 + 75 * t, maintenant, 0.08)
      bourdon.filtre.frequency.setTargetAtTime(350 + 3500 * t, maintenant, 0.08)
      dernierT = t
      if (maintenant >= silenceJusqua) bourdon.gain.gain.setTargetAtTime(niveau(), maintenant, 0.08)
      bourdon.lfo.frequency.setTargetAtTime(5 + 14 * t, maintenant, 0.08)
      bourdon.profondeur.gain.setTargetAtTime(0.04 + 0.06 * t, maintenant, 0.08)
    },
    encaisser(gros = false, garderGrondement = false) {
      if (!garderGrondement) arreterBourdon()
      if (!actif) return
      echantillon("gain", 0.9)
      echantillon("gain", 0.7, 0.12)
      echantillon("manipule", 0.8, 0.25)
      echantillon("pieces", 0.8, 0.1)
      echantillon("pieces", 0.6, 0.3)
      if (gros) echantillon("victoire", 0.9, 0.2)
      note(660, 0, 0.15, "triangle", 0.12)
      note(880, 0.12, 0.15, "triangle", 0.12)
      note(1320, 0.24, 0.3, "triangle", 0.12)
    },
    effondrer() {
      arreterBourdon()
      if (!actif) return
      // Effondrement d'un trou noir : grave, avalé, sans éclat aigu
      onde(300, 40, 2.4, 0.22, "sawtooth", 900) // attraction : la hauteur est aspirée vers le grave
      onde(130, 28, 3, 0.7, "triangle", 600) // corps grave, audible sur petits haut-parleurs
      onde(60, 20, 3.4, 0.6, "sine", 300) // sous-grave
      if (ctx) {
        // Grondement : bruit étouffé qui enfle lentement puis s'éteint
        const duree = 3.2
        const tampon = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duree), ctx.sampleRate)
        const donnees = tampon.getChannelData(0)
        for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1
        const source = ctx.createBufferSource()
        const filtre = ctx.createBiquadFilter()
        const gain = ctx.createGain()
        const t0 = ctx.currentTime
        source.buffer = tampon
        filtre.type = "lowpass"
        filtre.frequency.setValueAtTime(1100, t0)
        filtre.frequency.exponentialRampToValueAtTime(60, t0 + duree)
        gain.gain.setValueAtTime(0.0001, t0)
        gain.gain.exponentialRampToValueAtTime(0.9, t0 + 0.35)
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
        source.connect(filtre).connect(gain).connect(ctx.destination)
        source.start(t0)
      }
    },
    battement(intensite) {
      if (!actif) return
      note(70, 0, 0.14, "sine", 0.1 + 0.15 * intensite, 45)
      note(60, 0.16, 0.12, "sine", 0.07 + 0.1 * intensite, 40)
    },
    palier(indice) {
      if (!actif) return
      // Sursaut grave en vague, audible sur de petits haut-parleurs et discret au palier ×2
      if (bourdon && ctx) {
        const maintenant = ctx.currentTime
        renfort = Math.min(0.1, renfort + 0.03)
        silenceJusqua = maintenant + 0.3
        bourdon.gain.gain.cancelScheduledValues(maintenant)
        bourdon.gain.gain.setTargetAtTime(0.008, maintenant, 0.02) // chute brutale
        bourdon.gain.gain.setTargetAtTime(niveau(), silenceJusqua, 0.03) // remontée plus forte d'un coup
      }
      const base = 110 + indice * 25
      const volume = 0.1 + indice * 0.06
      onde(base, base * 1.3, 0.8 + indice * 0.15, volume, "triangle", 700)
      onde(base / 2, base * 0.65, 0.9 + indice * 0.15, volume * 0.8, "sine", 400)
    },
    clac() {
      if (!actif) return
      if (!echantillon("pose", 0.8)) note(1800, 0, 0.05, "square", 0.04, 600)
    },
    arreterGrondement() {
      arreterBourdon()
    },
    jeter() {
      if (!actif) return
      for (let i = 0; i < 3; i++) echantillon("jete", 0.8, i * 0.12)
      echantillon("manipule", 0.6, 0.05)
    },
    fermer() {
      actif = false
      tampons.clear()
      chargement = false
      bourdon = null
      if (ctx) {
        void ctx.close().catch(() => undefined)
        ctx = null
      }
    },
  }
}
