/** Jetons CC0 (Kenney) et sons synthétisés : rouleaux, artifices, jingles, musique d'ambiance. */
import type { EffetInterdit } from "../data/evenements"

const DOSSIER = "/defi-1/jeu5-machine-a-sous/sons"
const FAMILLES = {
  pose: ["chip-lay-1", "chip-lay-2", "chip-lay-3"],
  jete: ["chips-stack-1", "chips-stack-2", "chips-stack-3"],
  gain: ["chips-collide-1", "chips-collide-2", "chips-collide-3", "chips-collide-4"],
  main: ["chips-handle-1", "chips-handle-2"],
  piece: ["piece-1", "piece-2", "piece-3"],
  victoire: ["victoire"],
} as const

export type Audio5 = ReturnType<typeof creerAudio>

/** À appeler depuis un geste du joueur. */
export function creerAudio() {
  const ctx = new AudioContext()
  const maitre = ctx.createDynamicsCompressor()
  maitre.threshold.value = -15
  maitre.connect(ctx.destination)

  const impulsion = ctx.createBuffer(2, ctx.sampleRate * 1.2, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = impulsion.getChannelData(c)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = impulsion
  const retour = ctx.createGain()
  retour.gain.value = 0.28
  reverb.connect(retour).connect(maitre)

  const bruit = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const brut = bruit.getChannelData(0)
  for (let i = 0; i < brut.length; i++) brut[i] = Math.random() * 2 - 1

  type Options = { type?: OscillatorType; force?: number; vers?: number; echo?: boolean; attaque?: number }
  const note = (f: number, debut: number, duree: number, { type = "sine", force = 0.15, vers = f, echo = true, attaque = 0.006 }: Options = {}) => {
    const t = ctx.currentTime + debut
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(Math.max(1, vers), t + duree)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(force, t + attaque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    o.connect(g).connect(maitre)
    if (echo) g.connect(reverb)
    o.start(t)
    o.stop(t + duree + 0.02)
  }
  const souffle = (f: number, debut: number, duree: number, force: number, type: BiquadFilterType = "bandpass", vers = f) => {
    const t = ctx.currentTime + debut
    const s = ctx.createBufferSource()
    s.buffer = bruit
    const filtre = ctx.createBiquadFilter()
    filtre.type = type
    filtre.frequency.setValueAtTime(f, t)
    filtre.frequency.exponentialRampToValueAtTime(vers, t + duree)
    const g = ctx.createGain()
    g.gain.setValueAtTime(force, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    s.connect(filtre).connect(g).connect(maitre)
    g.connect(reverb)
    s.start(t, Math.random())
    s.stop(t + duree + 0.02)
  }

  const tampons = new Map<string, AudioBuffer>()
  for (const nom of Object.values(FAMILLES).flat()) {
    fetch(`${DOSSIER}/${nom}.ogg`)
      .then((r) => r.arrayBuffer())
      .then((a) => ctx.decodeAudioData(a))
      .then((b) => tampons.set(nom, b))
      // Fichier indisponible : les sons synthétisés suffisent.
      .catch(() => {})
  }
  const jeton = (famille: keyof typeof FAMILLES, debut = 0, force = 0.8, vitesse = 1) => {
    const liste: readonly string[] = FAMILLES[famille]
    const tampon = tampons.get(liste[Math.floor(Math.random() * liste.length)])
    if (!tampon) return
    const s = ctx.createBufferSource()
    s.buffer = tampon
    s.playbackRate.value = vitesse
    const g = ctx.createGain()
    g.gain.value = force
    s.connect(g).connect(maitre)
    s.start(ctx.currentTime + debut)
  }

  // Musique d'ambiance : boucle « lounge » de quatre accords, basse et balais.
  const ACCORDS = [
    { basse: 110, notes: [261.6, 329.6, 392] },
    { basse: 87.3, notes: [261.6, 349.2, 440] },
    { basse: 73.4, notes: [293.7, 349.2, 440] },
    { basse: 98, notes: [293.7, 392, 493.9] },
  ]
  let temps = 0
  let lances = 0
  let prochain = ctx.currentTime + 0.2
  let calme = false
  const musique = setInterval(() => {
    if (ctx.state !== "running" || ctx.currentTime < prochain - 0.1) return
    const accord = ACCORDS[Math.floor(temps / 4) % ACCORDS.length]
    const d = Math.max(0, prochain - ctx.currentTime)
    const f = calme ? 0.4 : 1
    note(accord.basse * (temps % 4 === 2 ? 1.5 : 1), d, 0.42, { type: "triangle", force: 0.07 * f, echo: false })
    souffle(6500, d + 0.26, 0.09, 0.028 * f, "highpass")
    if (temps % 2 === 0) note(105, d, 0.17, { vers: 42, force: 0.14 * f, echo: false })
    else souffle(1900, d, 0.12, 0.05 * f)
    note([523.3, 659.3, 784, 659.3][temps % 4], d + 0.13, 0.14, { force: 0.012 * f })
    if (temps % 4 === 0) accord.notes.forEach((n) => note(n, d, 1.7, { force: 0.018 * f, attaque: 0.08 }))
    if (temps % 4 === 3) note(accord.notes[temps % 3] * 2, d + 0.26, 0.5, { force: 0.025 * f })
    temps++
    prochain = Math.max(prochain, ctx.currentTime) + 0.52
  }, 40)

  // Moteur des rouleaux : souffle filtré qui bat au rythme des symboles.
  const source = ctx.createBufferSource()
  source.buffer = bruit
  source.loop = true
  const filtre = ctx.createBiquadFilter()
  filtre.type = "bandpass"
  filtre.Q.value = 2.5
  const hachoir = ctx.createGain()
  hachoir.gain.value = 0.6
  const battement = ctx.createOscillator()
  battement.type = "square"
  const profondeur = ctx.createGain()
  profondeur.gain.value = 0.4
  battement.connect(profondeur).connect(hachoir.gain)
  const volumeMoteur = ctx.createGain()
  volumeMoteur.gain.value = 0
  source.connect(filtre).connect(hachoir).connect(volumeMoteur).connect(maitre)
  source.start()
  battement.start()

  /** Détonation d'artifice : coup sourd puis crépitement. */
  const artifice = (d: number) => {
    note(110, d, 0.35, { vers: 35, force: 0.35 })
    souffle(3500, d, 0.5, 0.2, "bandpass", 900)
    for (let i = 0; i < 12; i++) souffle(5000 + Math.random() * 4000, d + 0.12 + Math.random() * 0.5, 0.025, 0.12, "highpass")
  }
  /** Nappe de chœur : accord tenu, légèrement désaccordé. */
  const choeur = (d: number, duree: number) => {
    for (const f of [261.6, 329.6, 392, 523.3, 659.3]) {
      note(f, d, duree, { type: "sawtooth", force: 0.022, attaque: 0.3 })
      note(f * 1.008, d, duree, { type: "triangle", force: 0.05, attaque: 0.25 })
    }
  }

  const cloche = (f: number, d: number, force = 0.12) => {
    note(f, d, 0.5, { force })
    note(f * 2.76, d, 0.18, { force: force * 0.4 })
  }

  return {
    reprendre: () => void ctx.resume(),
    pause: () => void ctx.suspend(),
    selection() {
      jeton("pose", 0, 0.9)
      note(880, 0, 0.07, { type: "triangle", force: 0.08 })
    },
    lancement() {
      for (let i = 0; i < 6; i++) souffle(2600 - i * 170, i * 0.022, 0.022, 0.25)
      note(170, 0.1, 0.28, { vers: 42, force: 0.65, echo: false })
      souffle(300, 0, 0.42, 0.3, "bandpass", 5200)
      note(220, 0, 0.3, { type: "sawtooth", vers: 880, force: 0.05 })
      jeton("jete", 0.02)
      jeton("main", 0.14, 0.6)
    },
    /** Nombre de rouleaux encore lancés. */
    moteur(rouleaux: number) {
      if (rouleaux === lances) return
      lances = rouleaux
      const t = ctx.currentTime
      volumeMoteur.gain.setTargetAtTime(rouleaux * 0.05, t, 0.05)
      filtre.frequency.setTargetAtTime(700 + rouleaux * 420, t, 0.1)
      battement.frequency.setTargetAtTime(9 + rouleaux * 5, t, 0.1)
      calme = rouleaux > 0
    },
    /** Cran de rouleau qui défile devant la ligne. */
    cran(hauteur: number) {
      note(420 + hauteur * 190, 0, 0.028, { type: "square", force: 0.028, echo: false })
    },
    arret(rang: number) {
      note(150 + rang * 25, 0, 0.24, { vers: 36, force: 0.75, echo: false })
      souffle(260, 0, 0.12, 0.5, "lowpass")
      cloche(1046 * 2 ** (rang * 0.25), 0.05, 0.05)
      souffle(1800, 0, 0.07, 0.3)
      cloche(523 * 2 ** (rang * 0.25), 0.02, 0.09)
    },
    suspense(duree: number) {
      // Onglet ralenti : le suspense est déjà passé.
      if (!(duree > 0.2)) return
      calme = true
      note(180, 0, duree, { type: "sawtooth", vers: 720, force: 0.055, attaque: duree * 0.8 })
      souffle(300, 0, duree, 0.12, "bandpass", 4000)
      // L'intervalle se resserre sans passer sous 80 ms : la boucle se termine toujours.
      for (let t = 0, pas = 0.24; t < duree; t += pas, pas = Math.max(0.08, pas * 0.88)) note(70, t, 0.1, { vers: 45, force: 0.4, echo: false })
    },
    perdu() {
      calme = false
      note(246.9, 0.05, 0.22, { type: "triangle", force: 0.12 })
      note(185, 0.22, 0.45, { type: "triangle", vers: 160, force: 0.12 })
    },
    /** `niveau` : 1 petit, 2 gros, 3 gros lot. */
    gagne(niveau: 1 | 2 | 3) {
      calme = false
      const gamme = [523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093]
      note(75, 0, 0.5, { vers: 30, force: 0.6, echo: false })
      souffle(600, 0, 0.35, 0.3, "bandpass", 7000)
      gamme.slice(0, 3 + niveau).forEach((f, i) => {
        cloche(f, i * 0.075, 0.13)
        cloche(f * 1.5, i * 0.075 + 0.3, 0.05)
      })
      // Tic-tic du compteur qui monte.
      for (let i = 0; i < 18; i++) note(900 + i * 70, 0.05 + i * 0.05, 0.035, { type: "square", force: 0.035, echo: false })
      jeton("gain", 0.05)
      jeton("victoire", 0.1, 0.7)
      for (let i = 0; i < niveau * 10; i++) {
        jeton("piece", 0.25 + i * 0.075, 0.55, 0.9 + (i % 8) * 0.06)
        note(1760 * 2 ** ((i % 7) / 12), 0.25 + i * 0.075, 0.09, { force: 0.045 })
      }
      if (niveau >= 2) {
        for (const f of [261.6, 329.6, 392, 523.3]) {
          note(f, 0.45, 1.1, { type: "sawtooth", force: 0.045 })
          note(f * 1.006, 0.45, 1.1, { type: "triangle", force: 0.08 })
        }
        souffle(1200, 0.2, 2.2, 0.22)
        choeur(0.4, niveau === 3 ? 3.8 : 1.8)
        for (let i = 0; i < niveau * 2; i++) artifice(0.55 + i * 0.5)
      }
      if (niveau === 3) {
        for (let i = 0; i < 28; i++) cloche(i % 2 ? 1568 : 1319, 1 + i * 0.09, 0.07)
        note(60, 0.9, 1.2, { vers: 30, force: 0.7, echo: false })
        souffle(900, 1, 3.5, 0.35)
      }
    },
    fantome() {
      for (const [f, d] of [[330, 0], [392, 0.25], [311, 0.55]]) note(f, d, 0.9, { vers: f * 1.35, force: 0.1, attaque: 0.3 })
    },
    interdit(effet: EffetInterdit) {
      // Emballement : sirène montante et descendante, rouleaux fous, détonations.
      note(180, 0, 1.3, { type: "sawtooth", vers: 1500, force: 0.07 })
      note(1500, 1.3, 1.2, { type: "sawtooth", vers: 160, force: 0.07 })
      note(200, 2.5, 1.6, { type: "square", vers: 1200, force: 0.035 })
      for (let i = 0; i < 60; i++) note(300 + ((i * 7) % 13) * 110, i * 0.075, 0.045, { type: "square", force: 0.035, echo: false })
      for (const d of [0.3, 1.5, 2.6, 3.6]) {
        souffle(300, d, 0.7, 0.25, "bandpass", 6000)
        artifice(d + 0.5)
      }
      note(70, 4.7, 0.7, { vers: 30, force: 0.7, echo: false })
      note(90, 0, 0.35, { type: "sawtooth", vers: 40, force: 0.35 })
      if (effet === "toux") for (const d of [0.4, 0.65, 1.1]) souffle(700, d, 0.14, 0.7, "bandpass", 300)
      if (effet === "chats")
        for (const d of [0.4, 1, 1.5]) {
          note(620, d, 0.16, { type: "sawtooth", vers: 980, force: 0.07 })
          note(980, d + 0.15, 0.28, { type: "sawtooth", vers: 520, force: 0.07 })
        }
      if (effet === "envers") note(900, 0.3, 1, { vers: 120, force: 0.14 })
      if (effet === "penche") note(110, 0.3, 1.3, { type: "square", vers: 70, force: 0.07 })
      if (effet === "disco")
        for (let i = 0; i < 16; i++) {
          note(60, 0.3 + i * 0.25, 0.14, { vers: 40, force: 0.45, echo: false })
          note([523, 659, 784, 659][i % 4], 0.42 + i * 0.25, 0.12, { type: "square", force: 0.045 })
        }
      if (effet === "sieste") for (const d of [0.4, 1.4]) souffle(200, d, 0.8, 0.35, "lowpass", 600)
      if (effet === "pluie" || effet === "tresor") for (let i = 0; i < 14; i++) jeton("piece", 0.35 + i * 0.07, 0.7)
    },
    fermer() {
      clearInterval(musique)
      source.stop()
      battement.stop()
      void ctx.close()
    },
  }
}
