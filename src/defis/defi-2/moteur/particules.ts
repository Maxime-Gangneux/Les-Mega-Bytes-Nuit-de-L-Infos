/** Effets purement visuels (étincelles, textes flottants, secousse). N'influencent jamais la simulation. */
import { CONFIG_JEU } from "../config";
import { salleDuNiveau } from "../donnees/salles-musee";
import type { Partie } from "./partie";
import { EVENEMENTS_MONDE, type IdEvenement } from "./monde";

interface Particule { x: number; y: number; vx: number; vy: number; vie: number; max: number; couleur: string; }
interface Texte { x: number; y: number; texte: string; couleur: string; vie: number; }

export class EffetsVisuels {
  particules: Particule[] = [];
  textes: Texte[] = [];
  secousse = 0;
  camera = { x: 0, y: 0, zoom: 0 };
  /** Cases déjà éclairées (mini-plan), remises à zéro à chaque labyrinthe. */
  vues = new Set<number>();
  labyConnu: object | null = null;
  titre = { texte: "", sous: "", vie: 0 };
  eclair: { couleur: string; force: number } = { couleur: "#fff", force: 0 };
  readonly calme = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  exploser(x: number, y: number, couleur: string, nombre: number, vitesse = 120): void {
    if (this.calme) return;
    for (let i = 0; i < nombre; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = vitesse * (0.3 + Math.random());
      const vie = 0.3 + Math.random() * 0.5;
      this.particules.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie, max: vie, couleur });
    }
  }

  ecrire(x: number, y: number, texte: string, couleur: string): void {
    this.textes.push({ x, y, texte, couleur, vie: 1 });
  }

  flash(couleur: string, force: number): void {
    this.eclair = { couleur, force: this.calme ? 0 : force };
  }

  /** S'abonne aux événements de la partie ; retourne le désabonnement. */
  brancher(partie: Partie): () => void {
    const t = CONFIG_JEU.tailleCase;
    const e = partie.evenements;
    const j = () => partie.joueur;
    const off = [
      e.on("ramasse", (r) => {
        this.exploser(r.x, r.y, r.couleur, r.texte.startsWith("+") ? 8 : 45);
        this.ecrire(r.x, r.y, r.texte, r.couleur);
        if (r.texte === "FRAGMENT !") this.flash("#fbbf24", 0.35);
      }),
      e.on("murDetruit", (m) => {
        const couleur = m.genre === "tresor" ? "#fde047" : m.genre === "piege" ? "#f43f5e" : m.genre === "fragile" ? "#fb923c" : "#7dd3fc";
        this.exploser((m.x + 0.5) * t, (m.y + 0.5) * t, couleur, m.genre === "tresor" ? 60 : 34, 170);
        this.secousse = Math.max(this.secousse, m.genre === "piege" ? 0.5 : 0.18);
      }),
      e.on("murIndestructible", () => { this.secousse = 0.3; this.flash("#94a3b8", 0.25); }),
      e.on("murTouche", (m) => this.exploser(m.x, m.y, "#e2e8f0", 7, 80)),
      e.on("explosion", (x) => {
        this.exploser(x.x, x.y, "#fb923c", 40, 200);
        this.secousse = Math.max(this.secousse, 0.3);
      }),
      e.on("alerteMonde", (a) => {
        this.titre = { texte: a.nom, sous: EVENEMENTS_MONDE[a.id as IdEvenement].sous, vie: 2.6 };
        this.flash("#f43f5e", 0.25);
      }),
      e.on("evenementMonde", () => { this.secousse = 0.8; }),
      e.on("botDetruit", (b) => this.exploser(b.x, b.y, "#f43f5e", 40, 170)),
      e.on("joueurTouche", () => { this.secousse = 0.45; this.flash("#f43f5e", 0.4); }),
      e.on("sortieAtteinte", (s) => {
        this.flash("#34d399", 0.5);
        const salle = salleDuNiveau(s.niveau + 1);
        this.titre = { texte: salle.nom, sous: salle.periode, vie: 2.5 };
      }),
      e.on("surchauffe", () => {
        this.flash("#f97316", 0.5);
        this.titre = { texte: "SURCHAUFFE", sous: "invincible !", vie: 1.4 };
        this.exploser(j().x, j().y, "#fbbf24", 60, 240);
      }),
      e.on("sequenceDeclenchee", (s) => {
        this.exploser(j().x, j().y, "#c084fc", 70, 220);
        this.ecrire(j().x, j().y - 20, s.nom.toUpperCase(), "#e9d5ff");
        this.flash("#a855f7", 0.4);
      }),
      e.on("scoreChange", (s) => {
        if (s.delta !== 0 && !["orbe", "fragment"].includes(s.source)) {
          this.ecrire(j().x, j().y - 8, `${s.delta > 0 ? "+" : ""}${s.delta}`, s.delta > 0 ? "#a3e635" : "#fb7185");
        }
      }),
    ];
    return () => off.forEach((f) => f());
  }

  avancer(delta: number): void {
    this.secousse = Math.max(0, this.secousse - delta);
    this.titre.vie = Math.max(0, this.titre.vie - delta);
    this.eclair.force = Math.max(0, this.eclair.force - delta);
    this.particules = this.particules.filter((p) => {
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vx *= 0.94;
      p.vy *= 0.94;
      return (p.vie -= delta) > 0;
    }).slice(-400);
    this.textes = this.textes.filter((x) => {
      x.y -= 28 * delta;
      return (x.vie -= delta) > 0;
    });
  }
}
