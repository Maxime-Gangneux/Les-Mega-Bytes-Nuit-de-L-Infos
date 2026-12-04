/**
 * Bande-son : ambiance synthétisée (galop, foule, vent, cloche, fanfare) avec compresseur et
 * réverbération, et jetons CC0 de Kenney. Rien n'est joué tant que le son est coupé.
 */
const DOSSIER = "/defi-1/jeu3-course-ia/sons"
const ECHANTILLONS = [
  "mise", "victoire", "piece-1", "piece-2", "piece-3", "choix",
  // Mêmes jetons que le jeu 1 (Black Hole Crash).
  "chip-lay-1", "chip-lay-2", "chip-lay-3",
  "chips-stack-1", "chips-stack-2", "chips-stack-3", "chips-stack-4", "chips-stack-5", "chips-stack-6",
  "chips-handle-1", "chips-handle-2", "chips-handle-3", "chips-handle-4", "chips-handle-5", "chips-handle-6",
  "chips-collide-1", "chips-collide-2", "chips-collide-3", "chips-collide-4",
] as const

type Echantillon = (typeof ECHANTILLONS)[number]

export type Audio3 = ReturnType<typeof creerAudio>

/** À appeler depuis un clic, condition imposée par les navigateurs. */
export function creerAudio() {
  const ctx = new AudioContext()
  const maitre = ctx.createDynamicsCompressor()
  maitre.threshold.value = -16
  maitre.ratio.value = 4
  const volume = ctx.createGain()
  volume.gain.value = 0.85
  maitre.connect(volume).connect(ctx.destination)

  // Réverbération : réponse impulsionnelle générée, pour donner l'espace du stade.
  const impulsion = ctx.createBuffer(2, ctx.sampleRate * 1.4, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = impulsion.getChannelData(c)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = impulsion
  const retourReverb = ctx.createGain()
  retourReverb.gain.value = 0.3
  reverb.connect(retourReverb).connect(maitre)

  const bruit = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const brut = bruit.getChannelData(0)
  for (let i = 0; i < brut.length; i++) brut[i] = Math.random() * 2 - 1

  const sortir = (noeud: AudioNode, echo: boolean, pan = 0) => {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    noeud.connect(p).connect(maitre)
    if (echo) p.connect(reverb)
  }

  const filtreBruit = (type: BiquadFilterType, frequence: number, q: number) => {
    const s = ctx.createBufferSource()
    s.buffer = bruit
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = frequence
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.value = 0
    s.connect(f).connect(g)
    return { s, f, g }
  }

  /** Percussion ou note brève avec enveloppe. */
  const note = (
    frequence: number,
    debut: number,
    duree: number,
    { type = "sine" as OscillatorType, force = 0.2, vers = frequence, echo = true, pan = 0 } = {},
  ) => {
    const t = ctx.currentTime + debut
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(frequence, t)
    o.frequency.exponentialRampToValueAtTime(vers, t + duree)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(force, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    o.connect(g)
    sortir(g, echo, pan)
    o.start(t)
    o.stop(t + duree + 0.02)
  }

  const souffle = (type: BiquadFilterType, frequence: number, debut: number, attaque: number, duree: number, force: number, pan = 0) => {
    const t = ctx.currentTime + debut
    const { s, g } = filtreBruit(type, frequence, 0.8)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(force, t + attaque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    sortir(g, true, pan)
    s.start(t, Math.random())
    s.stop(t + duree + 0.02)
  }

  // Foule : trois bandes de bruit décalées, chacune ondulant à son rythme.
  const foule = [
    { f: 420, q: 0.9, pan: -0.6, lfo: 0.23, part: 1 },
    { f: 950, q: 1.1, pan: 0.5, lfo: 0.37, part: 0.8 },
    { f: 2300, q: 1.6, pan: 0, lfo: 0.61, part: 0.28 },
  ].map(({ f, q, pan, lfo, part }) => {
    const couche = filtreBruit("bandpass", f, q)
    couche.s.loop = true
    const onde = ctx.createOscillator()
    const profondeur = ctx.createGain()
    onde.frequency.value = lfo
    profondeur.gain.value = f * 0.18
    onde.connect(profondeur).connect(couche.f.frequency)
    sortir(couche.g, true, pan)
    couche.s.start(0, Math.random() * 2)
    onde.start()
    return { gain: couche.g.gain, part }
  })

  const tampons = new Map<Echantillon, AudioBuffer>()
  for (const nom of ECHANTILLONS) {
    fetch(`${DOSSIER}/${nom}.ogg`)
      .then((r) => r.arrayBuffer())
      .then((a) => ctx.decodeAudioData(a))
      .then((b) => tampons.set(nom, b))
      // Fichier ou format indisponible : le jeu continue sans cet échantillon.
      .catch(() => {})
  }
  const hasard = (prefixe: string, n: number) => `${prefixe}-${1 + Math.floor(Math.random() * n)}` as Echantillon
  const echantillon = (nom: Echantillon, debut = 0, vitesse = 1, force = 0.9) => {
    const tampon = tampons.get(nom)
    if (!tampon) return
    const s = ctx.createBufferSource()
    s.buffer = tampon
    s.playbackRate.value = vitesse
    const g = ctx.createGain()
    g.gain.value = force
    s.connect(g)
    sortir(g, false)
    s.start(ctx.currentTime + debut)
  }

  let allure = 0
  let tension = 0
  let prochainGalop = 0
  let prochainCoeur = 0
  const boucle = setInterval(() => {
    const t = ctx.currentTime
    if (allure > 0.05 && t >= prochainGalop) {
      // Deux chevaux décalés : galop à trois temps, chaque sabot = choc sourd + claquement de sable.
      for (const [decalage, pan] of [[0, -0.25], [0.13, 0.3]] as const) {
        ;[0, 0.068, 0.142].forEach((pas, i) => {
          const d = decalage + pas + Math.random() * 0.012
          note(115 + Math.random() * 25 - i * 8, d, 0.11, { vers: 42, force: 0.32 * allure, echo: false, pan })
          souffle("bandpass", 900 + Math.random() * 700, d, 0.004, 0.065, 0.2 * allure, pan)
        })
      }
      prochainGalop = t + 0.4 - 0.1 * allure
    }
    if (tension > 0.55 && t >= prochainCoeur) {
      note(68, 0, 0.16, { vers: 40, force: 0.45 * tension, echo: false })
      note(58, 0.14, 0.18, { vers: 36, force: 0.35 * tension, echo: false })
      note(220 + 520 * tension, 0, 0.3, { type: "triangle", force: 0.035, vers: 260 + 620 * tension })
      prochainCoeur = t + 0.72 - 0.34 * tension
    }
  }, 30)

  /** Hennissement : voix en dents de scie, vibrato rapide et hauteur qui retombe. */
  const hennir = (debut: number, pan: number) => {
    const t = ctx.currentTime + debut
    const o = ctx.createOscillator()
    const vibrato = ctx.createOscillator()
    const ampleur = ctx.createGain()
    const filtre = ctx.createBiquadFilter()
    const g = ctx.createGain()
    o.type = "sawtooth"
    o.frequency.setValueAtTime(700, t)
    o.frequency.linearRampToValueAtTime(1150, t + 0.14)
    o.frequency.exponentialRampToValueAtTime(300, t + 0.9)
    vibrato.frequency.value = 17
    ampleur.gain.value = 95
    vibrato.connect(ampleur).connect(o.frequency)
    filtre.type = "bandpass"
    filtre.frequency.value = 1500
    filtre.Q.value = 1.4
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.13, t + 0.07)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95)
    o.connect(filtre).connect(g)
    sortir(g, true, pan)
    for (const n of [o, vibrato]) {
      n.start(t)
      n.stop(t + 1)
    }
  }

  /** Cuivre : deux dents de scie légèrement désaccordées. */
  const cuivre = (f: number, debut: number, duree: number, force = 0.07) => {
    note(f, debut, duree, { type: "sawtooth", force })
    note(f * 1.006, debut, duree, { type: "sawtooth", force: force * 0.7, pan: 0.3 })
    note(f / 2, debut, duree, { type: "triangle", force: force * 1.2, pan: -0.3 })
  }

  return {
    ambiance(galop: number, ferveur: number) {
      allure = galop
      tension = ferveur
      const base = galop > 0 ? 0.05 + ferveur * ferveur * 0.3 : 0.025
      for (const c of foule) c.gain.setTargetAtTime(base * c.part, ctx.currentTime, 0.35)
    },
    /** Jeton posé sur la table (même son que le jeu 1). */
    pose() {
      echantillon(hasard("chip-lay", 3), 0, 1, 0.8)
    },
    mise() {
      // Les jetons sont jetés : même son que dans le jeu 1.
      for (let i = 0; i < 3; i++) echantillon(hasard("chips-stack", 6), i * 0.12, 1, 0.8)
      echantillon(hasard("chips-handle", 6), 0.05, 1, 0.6)
      // Sonnerie d'appel des partants.
      ;[392, 523, 659, 523, 784].forEach((f, i) => cuivre(f, 0.12 + i * 0.15, i === 4 ? 0.5 : 0.14))
      hennir(0.9, -0.5)
    },
    /** Passage du poteau. */
    arrivee() {
      souffle("bandpass", 600, 0, 0.12, 0.7, 0.55, -0.4)
      souffle("bandpass", 1300, 0, 0.3, 2.4, 0.5, 0.2)
      note(90, 0, 0.6, { vers: 35, force: 0.6, echo: false })
      cuivre(784, 0.02, 0.4, 0.06)
    },
    choix() {
      echantillon("choix", 0, 1, 0.7)
    },
    bip() {
      note(660, 0, 0.16, { type: "triangle", force: 0.25 })
    },
    depart() {
      // Cloche métallique (partiels inharmoniques), claquement des portes et clameur.
      for (let k = 0; k < 7; k++) {
        ;[1, 2.76, 4.07].forEach((r, i) => note(820 * r, k * 0.065, 0.35 - i * 0.08, { force: 0.14 / (i + 1) }))
      }
      souffle("lowpass", 500, 0, 0.005, 0.3, 0.7)
      souffle("bandpass", 1000, 0.05, 0.4, 1.6, 0.35)
    },
    victoire(gros: boolean) {
      // Jetons du gain, comme dans le jeu 1.
      echantillon(hasard("chips-collide", 4), 0, 1, 0.9)
      echantillon(hasard("chips-collide", 4), 0.12, 1, 0.7)
      echantillon(hasard("chips-handle", 6), 0.25, 1, 0.8)
      souffle("bandpass", 1100, 0, 0.35, gros ? 3.2 : 2.2, 0.5, -0.3)
      souffle("bandpass", 1700, 0.1, 0.5, gros ? 3 : 2, 0.35, 0.3)
      const arpege = [523.25, 659.25, 783.99, 1046.5, 1318.5]
      arpege.forEach((f, i) => {
        note(f, i * 0.075, 0.28, { type: "triangle", force: 0.22 })
        note(f * 2, i * 0.075, 0.16, { force: 0.07 })
      })
      for (const f of [523.25, 659.25, 783.99, 1046.5]) {
        note(f, 0.42, gros ? 1.5 : 0.9, { type: "sawtooth", force: 0.045 })
        note(f * 1.005, 0.42, gros ? 1.5 : 0.9, { type: "triangle", force: 0.09 })
      }
      note(130, 0.42, 0.5, { vers: 45, force: 0.5 })
      ;[784, 784, 784, 1046.5].forEach((f, i) => cuivre(f, 0.75 + i * 0.13, i === 3 ? 0.9 : 0.1, 0.055))
      // Applaudissements.
      for (let i = 0; i < (gros ? 90 : 50); i++) souffle("bandpass", 1500 + Math.random() * 1800, 0.2 + Math.random() * 2.2, 0.003, 0.04, 0.12, Math.random() * 1.6 - 0.8)
      echantillon("victoire", 0.1)
      for (let i = 0; i < (gros ? 22 : 10); i++) {
        echantillon(`piece-${(i % 3) + 1}` as Echantillon, 0.5 + i * 0.085, 0.95 + i * 0.025, 0.55)
        note(1568 * 2 ** ((i % 12) / 12), 0.5 + i * 0.085, 0.12, { force: 0.06, pan: (i % 5) / 4 - 0.5 })
      }
    },
    defaite() {
      note(220, 0, 0.35, { type: "triangle", vers: 196, force: 0.2 })
      note(165, 0.22, 0.6, { type: "triangle", vers: 110, force: 0.22 })
      souffle("lowpass", 600, 0.05, 0.4, 1.3, 0.18)
      hennir(0.6, 0.5)
    },
    fermer() {
      clearInterval(boucle)
      void ctx.close()
    },
  }
}
