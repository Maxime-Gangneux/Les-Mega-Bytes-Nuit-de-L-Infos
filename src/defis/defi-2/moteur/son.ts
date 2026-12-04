/**
 * Bande son entièrement synthétisée avec Web Audio : aucune ressource externe, libre de droits.
 * Branchée sur les événements du moteur.
 */
import type { Emetteur } from "./evenements";

const CLE = "defi-2:son";

export class BandeSon {
  private ctx: AudioContext | null = null;
  private sortie: GainNode | null = null;
  private bruitBlanc: AudioBuffer | null = null;
  private minuteur = 0;
  private echo: DelayNode | null = null;
  private pan = 0;
  private pas = 0;
  private prochain = 0;
  /** 0 calme, 1 danger, 2 surchauffe : accélère la musique. */
  intensite = 0;
  muet = false;

  constructor() {
    try {
      this.muet = localStorage.getItem(CLE) === "non";
    } catch {
      // Stockage indisponible.
    }
  }

  /** À appeler depuis un geste de l'utilisateur. */
  activer(): void {
    if (typeof AudioContext === "undefined") return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.sortie = this.ctx.createGain();
      // Compresseur (gros son sans saturation) et écho de couloir.
      const compresseur = this.ctx.createDynamicsCompressor();
      compresseur.threshold.value = -18;
      compresseur.ratio.value = 6;
      this.sortie.connect(compresseur).connect(this.ctx.destination);
      this.echo = this.ctx.createDelay(1);
      this.echo.delayTime.value = 0.19;
      const retour = this.ctx.createGain();
      retour.gain.value = 0.32;
      const filtre = this.ctx.createBiquadFilter();
      filtre.type = "lowpass";
      filtre.frequency.value = 2200;
      this.echo.connect(filtre).connect(retour).connect(this.echo);
      filtre.connect(this.sortie);
      this.bruitBlanc = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.bruitBlanc.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    this.sortie!.gain.value = this.muet ? 0 : 0.5;
    void this.ctx.resume();
  }

  basculer(): boolean {
    this.muet = !this.muet;
    if (this.sortie) this.sortie.gain.value = this.muet ? 0 : 0.5;
    try {
      localStorage.setItem(CLE, this.muet ? "non" : "oui");
    } catch {
      // Stockage indisponible.
    }
    return this.muet;
  }

  /** Place le son à gauche ou à droite, avec de l'écho pour les bruitages. */
  private brancherSortie(source: AudioNode, avecEcho: boolean): void {
    if (!this.ctx || !this.sortie) return;
    const p = this.ctx.createStereoPanner();
    p.pan.value = this.pan;
    source.connect(p).connect(this.sortie);
    if (avecEcho && this.echo) p.connect(this.echo);
  }

  private placer(pan: number, jouer: () => void): void {
    this.pan = pan;
    jouer();
    this.pan = 0;
  }

  private note(freq: number, duree: number, type: OscillatorType = "square", volume = 0.15, vers = freq, dans = 0): void {
    if (!this.ctx || !this.sortie) return;
    const t = this.ctx.currentTime + dans;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, vers), t + duree);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g);
    this.brancherSortie(g, volume > 0.09);
    o.start(t);
    o.stop(t + duree + 0.02);
  }

  private bruit(duree: number, volume: number, coupure: number, dans = 0): void {
    if (!this.ctx || !this.sortie || !this.bruitBlanc) return;
    const t = this.ctx.currentTime + dans;
    const s = this.ctx.createBufferSource();
    s.buffer = this.bruitBlanc;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = coupure;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    s.connect(f).connect(g);
    this.brancherSortie(g, volume > 0.15);
    s.start(t, 0, duree + 0.02);
  }

  private arpege(notes: number[], ecart: number, type: OscillatorType = "triangle", volume = 0.2): void {
    notes.forEach((n, i) => this.note(n, ecart * 2.5, type, volume, n, i * ecart));
  }

  private surprise(): void {
    const sons = [
      () => [0, 0.14, 0.28].forEach((d) => this.note(520, 0.12, "sawtooth", 0.2, 260, d)), // canard
      () => this.note(200, 0.9, "sine", 0.25, 1800), // sifflet à coulisse
      () => this.arpege([700, 660, 620, 580, 540, 500, 300], 0.09, "square", 0.12), // rire
      () => { this.note(90, 0.7, "sawtooth", 0.35, 40); this.bruit(0.5, 0.2, 300); }, // corne
    ];
    sons[Math.floor(Math.random() * sons.length)]();
  }

  /** Musique : boucle « synthwave » programmée un peu à l'avance. */
  demarrerMusique(): void {
    this.arreterMusique();
    if (!this.ctx) return;
    this.prochain = this.ctx.currentTime;
    const basses = [55, 55, 43.65, 49];
    const gamme = [220, 261.6, 329.6, 392, 440, 523.3, 392, 329.6];
    this.minuteur = window.setInterval(() => {
      if (!this.ctx) return;
      const duree = [0.16, 0.13, 0.105][this.intensite];
      if (this.prochain < this.ctx.currentTime) this.prochain = this.ctx.currentTime;
      while (this.prochain < this.ctx.currentTime + 0.2) {
        const dans = this.prochain - this.ctx.currentTime;
        const basse = basses[Math.floor(this.pas / 16) % 4];
        if (this.pas % 4 === 0) this.note(130, 0.14, "sine", 0.35, 35, dans);
        if (this.pas % 4 === 2) this.bruit(0.05, 0.06, 8000, dans);
        if (this.pas % 2 === 0) this.note(basse * 2, duree * 1.6, "sawtooth", 0.06, basse * 2, dans);
        const n = gamme[(this.pas * 3) % gamme.length] * (basse / 55) * (this.intensite === 2 ? 2 : 1);
        this.note(n, duree * 0.9, "triangle", 0.05, n, dans);
        if (this.intensite === 1 && this.pas % 8 === 0) this.note(880, 0.2, "square", 0.04, 440, dans);
        this.pas += 1;
        this.prochain += duree;
      }
    }, 50);
  }

  arreterMusique(): void {
    window.clearInterval(this.minuteur);
  }

  brancher(e: Emetteur): () => void {
    let orbes = 0;
    let dernier = 0;
    const off = [
      e.on("tir", (t) => {
        const lourd = t.type === "large" || t.type === "lourd";
        this.note(lourd ? 700 : 1900, lourd ? 0.28 : 0.14, "sawtooth", 0.13, lourd ? 60 : 220);
        this.note(lourd ? 120 : 240, 0.12, "square", 0.12, 50);
        this.bruit(0.07, 0.16, 9000);
        if (t.type === "rafale") [0.06, 0.12].forEach((d) => this.note(1600, 0.08, "sawtooth", 0.1, 300, d));
        if (t.type === "rebond") this.note(500, 0.25, "sine", 0.14, 1500, 0.05);
      }),
      e.on("murIndestructible", () => { this.note(110, 0.45, "square", 0.3, 70); this.note(1760, 0.3, "triangle", 0.2, 1700); }),
      e.on("murTouche", () => { this.bruit(0.09, 0.2, 3500); this.note(320 + Math.random() * 80, 0.08, "square", 0.1, 150); }),
      e.on("murDetruit", (m) => {
        this.note(95, 0.5, "sine", 0.5, 28);
        this.bruit(0.55, 0.45, m.genre === "fragile" ? 2000 : 800);
        [0.08, 0.15, 0.24, 0.33].forEach((d) => this.bruit(0.06, 0.18, 1500 + Math.random() * 3000, d + Math.random() * 0.04));
        if (m.genre === "tresor") this.arpege([988, 1319, 1760, 2093, 2637], 0.055, "square", 0.1);
        if (m.genre === "piege") { this.note(70, 0.9, "sawtooth", 0.5, 25); this.bruit(0.8, 0.5, 5000); }
        if (m.genre === "bordure") this.note(300, 1.2, "sawtooth", 0.2, 40, 0.1);
        this.note(1200, 0.05, "square", 0.08, 1200, 0.12); // tic du temps perdu
      }),
      e.on("explosion", () => { this.note(70, 0.6, "sine", 0.5, 25); this.bruit(0.6, 0.45, 1200); }),
      e.on("botAlerte", (b) => this.placer(b.pan, () => { this.note(740, 0.09, "square", 0.14, 740); this.note(1110, 0.14, "square", 0.14, 1110, 0.1); })),
      e.on("ennemiProche", (x) => this.placer(x.pan, () => {
        // Battement de cœur : plus fort quand le danger approche.
        const v = 0.15 + x.proximite * 0.4;
        this.note(x.ombre ? 55 : 90, 0.16, "sine", v, 35);
        this.note(x.ombre ? 50 : 80, 0.18, "sine", v * 0.8, 30, 0.15);
        this.note(x.ombre ? 180 : 1250 + x.proximite * 600, 0.07, x.ombre ? "sawtooth" : "square", 0.04 + x.proximite * 0.1);
      })),
      e.on("ennemiEnVue", (x) => this.placer(x.pan, () => {
        if (x.ombre) { this.note(330, 0.9, "sawtooth", 0.25, 60); this.note(349, 0.9, "sawtooth", 0.2, 63); this.bruit(0.7, 0.2, 900); }
        else { this.note(300, 0.12, "sawtooth", 0.22, 900); this.note(900, 0.22, "square", 0.16, 880, 0.11); }
      })),
      e.on("botTir", (b) => this.placer(b.pan, () => { this.note(900, 0.22, "sawtooth", 0.22 * b.volume, 90); this.bruit(0.1, 0.2 * b.volume, 4000); })),
      e.on("alerteMonde", () => { [0, 0.5, 1, 1.5].forEach((d) => this.note(420, 0.4, "sawtooth", 0.18, 880, d)); this.bruit(1.8, 0.12, 250); }),
      e.on("evenementMonde", () => { this.note(60, 1.4, "sine", 0.6, 22); this.bruit(1.4, 0.4, 600); }),
      e.on("ramasse", (r) => {
        if (!r.texte.startsWith("+")) { this.arpege([523, 659, 784, 1047, 1319], 0.07); return; }
        const maintenant = performance.now();
        orbes = maintenant - dernier < 3000 ? Math.min(orbes + 1, 18) : 0;
        dernier = maintenant;
        this.note(520 * 2 ** (orbes / 12), 0.09, "triangle", 0.18);
      }),
      e.on("porteOuverte", (p) => this.arpege(p.points >= 0 ? [330, 440, 554, 660] : [330, 277, 220, 165], 0.08)),
      e.on("effetApplique", (x) => {
        if (x.type === "son-surprise") this.surprise();
        if (x.type === "teleportation") this.note(200, 0.4, "sine", 0.25, 2400);
        if (x.type === "labyrinthe-melange") this.bruit(1.1, 0.3, 500);
        if (x.type === "pilote-fou") this.arpege([600, 300, 700, 250, 800], 0.07, "square", 0.1);
      }),
      e.on("sequenceDeclenchee", () => this.arpege([392, 523, 659, 784, 1047, 1568], 0.09, "square", 0.14)),
      e.on("surchauffe", () => { this.note(150, 0.8, "sawtooth", 0.25, 1200); this.arpege([523, 784, 1047, 1568], 0.1); }),
      e.on("botDetruit", () => { this.bruit(0.45, 0.4, 3000); this.note(700, 0.4, "square", 0.2, 40); this.arpege([1047, 1568, 2093], 0.06, "square", 0.12); }),
      e.on("joueurTouche", () => { this.note(220, 0.4, "sawtooth", 0.3, 55); this.bruit(0.2, 0.25, 700); }),
      e.on("sortieAtteinte", () => this.arpege([523, 659, 784, 1047, 784, 1047, 1319], 0.1)),
      e.on("finDePartie", () => { this.arreterMusique(); this.arpege([440, 349, 262, 220], 0.18); }),
    ];
    return () => off.forEach((f) => f());
  }
}
