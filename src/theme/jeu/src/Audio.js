/**
 * Tous les sons du jeu, générés en direct avec Web Audio : aucun fichier à télécharger.
 *
 * - voix de Bip (petits « bips » pendant qu'il parle), hélice qui ronronne près de nous
 * - pas, clics d'interface, portails, apparition de Bip
 * - musique d'ambiance douce, différente selon la salle
 *
 * Le navigateur n'autorise le son qu'après un geste du joueur : `demarrer()` est appelé au clic sur « Jouer ».
 */

const NOTE = (n) => 440 * 2 ** ((n - 69) / 12) // numéro MIDI → fréquence

// Accords (notes MIDI) de la musique d'ambiance, par salle
const AMBIANCES = {
  musee: { accords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 69]], gamme: [72, 74, 76, 79, 81, 84], duree: 5 },
  casino: { accords: [[57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [52, 56, 59, 62]], gamme: [69, 72, 74, 76, 79], duree: 4 },
  laser: { accords: [[50, 57, 62, 65], [48, 55, 60, 63], [46, 53, 58, 62], [45, 52, 57, 61]], gamme: [74, 77, 79, 81, 86], duree: 3.2 },
  bonus: { accords: [[65, 69, 72, 76], [62, 65, 69, 72], [67, 71, 74, 77], [60, 64, 67, 72]], gamme: [77, 79, 81, 84, 86], duree: 4.5 },
}

export class Audio {
  constructor() {
    this.ac = null
    this.volume = 0.7
    this.muet = false
    this.ambianceId = null
    this.minuteurAmbiance = 0
    this.dernierBip = 0
    this.bipsPhrase = 0
  }

  get pret() {
    return this.ac !== null && this.ac.state === "running"
  }

  /** À appeler pendant un geste du joueur (clic, touche). */
  demarrer() {
    if (!this.ac) {
      const Contexte = window.AudioContext ?? window.webkitAudioContext
      if (!Contexte) return
      const ac = new Contexte()
      this.ac = ac

      this.maitre = ac.createGain()
      const compresseur = ac.createDynamicsCompressor()
      compresseur.threshold.value = -14
      compresseur.ratio.value = 4
      this.maitre.connect(compresseur).connect(ac.destination)

      this.effets = ac.createGain()
      this.effets.connect(this.maitre)
      this.musique = ac.createGain()
      this.musique.gain.value = 0.22
      // Petit écho pour donner de l'espace à la musique (le musée est grand)
      const echo = ac.createDelay(1)
      echo.delayTime.value = 0.38
      const retour = ac.createGain()
      retour.gain.value = 0.35
      const filtreEcho = ac.createBiquadFilter()
      filtreEcho.type = "lowpass"
      filtreEcho.frequency.value = 1800
      this.musique.connect(this.maitre)
      this.musique.connect(echo)
      echo.connect(filtreEcho).connect(retour).connect(echo)
      retour.connect(this.maitre)

      // Bruit blanc réutilisé (pas, souffle des portails, hélice)
      const longueur = ac.sampleRate * 1.5
      this.bruit = ac.createBuffer(1, longueur, ac.sampleRate)
      const donnees = this.bruit.getChannelData(0)
      for (let i = 0; i < longueur; i++) donnees[i] = Math.random() * 2 - 1

      this.#creerHelice()
      this.majVolume(this.volume, this.muet)
    }
    if (this.ac.state === "suspended") this.ac.resume().catch(() => {})
    if (this.ambianceId && !this.minuteurAmbiance) this.ambiance(this.ambianceId)
  }

  majVolume(volume, muet) {
    this.volume = volume
    this.muet = muet
    if (!this.ac) return
    const cible = muet ? 0 : volume
    this.maitre.gain.setTargetAtTime(cible, this.ac.currentTime, 0.05)
  }

  // ---------- Voix de Bip ----------

  /** Un « bip » de voix (pendant l'écriture du dialogue). */
  /**
   * Un bip de Bip qui parle. Doux et espacé : au plus ~8 bips par seconde, et une douzaine par réplique
   * (au-delà, le texte continue de s'écrire en silence : on entend qu'il parle, sans être saoulé).
   */
  bip() {
    if (!this.pret) return
    const t = this.ac.currentTime
    if (t - this.dernierBip > 0.6) this.bipsPhrase = 0 // nouvelle réplique
    if (t - this.dernierBip < 0.12 || this.bipsPhrase >= 12) return
    this.dernierBip = t
    this.bipsPhrase += 1
    const f = NOTE(74 + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)])
    this.#chirp(t, f, 0.05, 0.05, "triangle")
  }

  /** Une petite phrase de bips (bulle de remarque). */
  babiller(texte = "") {
    if (!this.pret) return
    const n = Math.min(9, Math.max(3, Math.round(texte.length / 9)))
    const t = this.ac.currentTime
    for (let i = 0; i < n; i++) {
      const f = NOTE(74 + [0, 3, 5, 7, 10, 12][Math.floor(Math.random() * 6)])
      this.#chirp(t + i * 0.085 + Math.random() * 0.02, f, 0.055, 0.1)
    }
  }

  #chirp(t, f, duree, gain, type = "square") {
    const ac = this.ac
    const osc = ac.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(f * 0.85, t)
    osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + duree)
    const filtre = ac.createBiquadFilter()
    filtre.type = "lowpass"
    filtre.frequency.value = 2600
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.001, t + duree)
    osc.connect(filtre).connect(g).connect(this.effets)
    osc.start(t)
    osc.stop(t + duree + 0.02)
  }

  // ---------- Hélice de Bip ----------

  #creerHelice() {
    const ac = this.ac
    const source = ac.createBufferSource()
    source.buffer = this.bruit
    source.loop = true
    this.filtreHelice = ac.createBiquadFilter()
    this.filtreHelice.type = "bandpass"
    this.filtreHelice.frequency.value = 520
    this.filtreHelice.Q.value = 2.5
    // Modulation rapide du volume : le « flap-flap » des pales
    const lfo = ac.createOscillator()
    lfo.frequency.value = 28
    const profondeur = ac.createGain()
    profondeur.gain.value = 0.5
    const modulation = ac.createGain()
    modulation.gain.value = 0.5
    lfo.connect(profondeur).connect(modulation.gain)
    this.gainHelice = ac.createGain()
    this.gainHelice.gain.value = 0
    source.connect(this.filtreHelice).connect(modulation).connect(this.gainHelice).connect(this.effets)
    source.start()
    lfo.start()
    this.lfoHelice = lfo
  }

  /**
   * @param {number} distance distance entre Bip et la caméra
   * @param {number} vitesse vitesse de vol de Bip
   */
  helice(distance, vitesse) {
    if (!this.pret) return
    const t = this.ac.currentTime
    const proche = Math.max(0, 1 - distance / 7)
    this.gainHelice.gain.setTargetAtTime(0.05 * proche * proche + 0.004, t, 0.1)
    this.filtreHelice.frequency.setTargetAtTime(480 + vitesse * 60, t, 0.1)
    this.lfoHelice.frequency.setTargetAtTime(26 + vitesse * 3, t, 0.1)
  }

  // ---------- Effets ----------

  pas() {
    if (!this.pret) return
    const ac = this.ac
    const t = ac.currentTime
    const source = ac.createBufferSource()
    source.buffer = this.bruit
    source.playbackRate.value = 0.7 + Math.random() * 0.3
    const filtre = ac.createBiquadFilter()
    filtre.type = "lowpass"
    filtre.frequency.value = 380 + Math.random() * 160
    const g = ac.createGain()
    g.gain.setValueAtTime(0.32, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
    source.connect(filtre).connect(g).connect(this.effets)
    source.start(t, Math.random())
    source.stop(t + 0.1)
  }

  /** Petit pas métallique de Bip (plus discret quand il est loin). */
  pasBip(distance = 2) {
    if (!this.pret) return
    const t = this.ac.currentTime
    const volume = 0.05 * Math.max(0.15, 1 - distance / 8)
    this.#note(t, 1400 + Math.random() * 300, 0.05, volume, "triangle")
    this.#note(t, 700 + Math.random() * 100, 0.04, volume * 0.6, "sine")
  }

  // ---------- Archives audio du musée ----------

  /** Lit un témoignage à voix haute (synthèse vocale du navigateur), au volume du jeu. */
  archive(texte) {
    const synthese = window.speechSynthesis
    if (!synthese || this.muet || this.volume <= 0) return
    synthese.cancel()
    const voix = new SpeechSynthesisUtterance(texte)
    voix.lang = "fr-FR"
    voix.rate = 0.95
    voix.volume = Math.min(1, this.volume)
    const francaise = synthese.getVoices().find((v) => v.lang?.toLowerCase().startsWith("fr"))
    if (francaise) voix.voice = francaise
    synthese.speak(voix)
  }

  /** @param {"ouvrir"|"fermer"|"clic"|"interaction"|"portail"|"pop"|"decouverte"} type */
  ui(type) {
    if (!this.pret) return
    const t = this.ac.currentTime
    switch (type) {
      case "ouvrir":
        this.#note(t, NOTE(72), 0.12, 0.1, "triangle")
        this.#note(t + 0.06, NOTE(79), 0.16, 0.1, "triangle")
        break
      case "fermer":
        this.#note(t, NOTE(79), 0.12, 0.1, "triangle")
        this.#note(t + 0.06, NOTE(72), 0.16, 0.1, "triangle")
        break
      case "clic":
        this.#note(t, NOTE(84), 0.05, 0.08, "sine")
        break
      case "interaction":
        this.#note(t, NOTE(88), 0.25, 0.035, "sine")
        break
      case "decouverte":
        ;[72, 76, 79, 84].forEach((n, i) => this.#note(t + i * 0.07, NOTE(n), 0.35, 0.07, "triangle"))
        break
      case "pop":
        this.#glissando(t, 300, 1200, 0.14, 0.12)
        break
      case "portail":
        this.#souffle(t, 0.9)
        this.#glissando(t, 220, 880, 0.7, 0.06)
        break
    }
  }

  #note(t, f, duree, gain, type) {
    const ac = this.ac
    const osc = ac.createOscillator()
    osc.type = type
    osc.frequency.value = f
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.001, t + duree)
    osc.connect(g).connect(this.effets)
    osc.start(t)
    osc.stop(t + duree + 0.02)
  }

  #glissando(t, de, a, duree, gain) {
    const ac = this.ac
    const osc = ac.createOscillator()
    osc.type = "sine"
    osc.frequency.setValueAtTime(de, t)
    osc.frequency.exponentialRampToValueAtTime(a, t + duree)
    const g = ac.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + duree)
    osc.connect(g).connect(this.effets)
    osc.start(t)
    osc.stop(t + duree + 0.02)
  }

  #souffle(t, duree) {
    const ac = this.ac
    const source = ac.createBufferSource()
    source.buffer = this.bruit
    const filtre = ac.createBiquadFilter()
    filtre.type = "bandpass"
    filtre.Q.value = 1.2
    filtre.frequency.setValueAtTime(300, t)
    filtre.frequency.exponentialRampToValueAtTime(2400, t + duree)
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.25, t + duree * 0.4)
    g.gain.exponentialRampToValueAtTime(0.001, t + duree)
    source.connect(filtre).connect(g).connect(this.effets)
    source.start(t)
    source.stop(t + duree)
  }

  // ---------- Musique d'ambiance ----------

  /** Lance (ou change) la musique douce de la salle. */
  ambiance(id) {
    this.ambianceId = AMBIANCES[id] ? id : "musee"
    clearTimeout(this.minuteurAmbiance)
    this.minuteurAmbiance = 0
    if (!this.pret) return
    const style = AMBIANCES[this.ambianceId]
    let index = 0
    const jouerAccord = () => {
      if (!this.pret) {
        this.minuteurAmbiance = 0
        return
      }
      const t = this.ac.currentTime + 0.05
      const accord = style.accords[index % style.accords.length]
      index++
      for (const n of accord) this.#nappe(t, NOTE(n), style.duree)
      this.#nappe(t, NOTE(accord[0] - 12), style.duree, 0.05)
      // Quelques notes d'étoiles qui scintillent par-dessus
      const nombre = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < nombre; i++) {
        const note = style.gamme[Math.floor(Math.random() * style.gamme.length)]
        this.#etoile(t + Math.random() * style.duree * 0.8, NOTE(note))
      }
      this.minuteurAmbiance = setTimeout(jouerAccord, style.duree * 1000)
    }
    jouerAccord()
  }

  #nappe(t, f, duree, gain = 0.035) {
    const ac = this.ac
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + duree * 0.35)
    g.gain.setTargetAtTime(0, t + duree * 0.75, duree * 0.25)
    g.connect(this.musique)
    for (const desaccord of [-4, 4]) {
      const osc = ac.createOscillator()
      osc.type = "triangle"
      osc.frequency.value = f
      osc.detune.value = desaccord
      osc.connect(g)
      osc.start(t)
      osc.stop(t + duree * 1.6)
    }
  }

  #etoile(t, f) {
    const ac = this.ac
    const osc = ac.createOscillator()
    osc.type = "sine"
    osc.frequency.value = f
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.05, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.4)
    osc.connect(g).connect(this.musique)
    osc.start(t)
    osc.stop(t + 1.5)
  }
}
