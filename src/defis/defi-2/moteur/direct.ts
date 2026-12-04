/** Vue visiteur : instantané léger d'une partie, partagé entre le jeu et la route API. */
import { nettoyerPseudo } from "./classement-commun";
import type { Partie } from "./partie";

export type Point = [number, number];

export interface Instantane {
  code: string;
  pseudo: string;
  niveau: number;
  score: number;
  temps: number;
  portes: number;
  fini: boolean;
  message: string;
  largeur: number;
  hauteur: number;
  grille: string;
  /** Positions en cases (décimales). */
  joueur: Point;
  angle: number;
  sortie: Point;
  salles: Point[];
  fragments: Point[];
  bots: Point[];
  ombre: Point | null;
}

const URL_API = "/api/defi-2/direct";
const arrondi = (v: number) => Math.round(v * 100) / 100;

export function photographierDirect(p: Partie, code: string, pseudo: string): Instantane {
  const enCases = (q: { x: number; y: number }): Point => [arrondi(q.x / 28), arrondi(q.y / 28)];
  const centre = (c: { x: number; y: number }): Point => [c.x + 0.5, c.y + 0.5];
  const ici = enCases(p.joueur);
  return {
    code, pseudo, niveau: p.niveau, score: p.score, temps: Math.max(0, Math.round(p.tempsRestant)), portes: p.stats.portes,
    fini: p.etat === "FIN" || p.etat === "SCORES", message: p.message.slice(0, 120),
    largeur: p.laby.largeur, hauteur: p.laby.hauteur, grille: p.laby.grille.map((l) => l.join("")).join(""),
    joueur: ici, angle: arrondi(p.joueur.angle), sortie: centre(p.laby.sortie),
    salles: p.laby.salles.filter((s) => !s.utilisee).map(centre), fragments: p.fragments.map(centre),
    bots: p.bots.map(enCases), ombre: p.ombre ? enCases(p.ombre) : null,
  };
}

const nombre = (v: unknown, min: number, max: number): v is number => typeof v === "number" && v >= min && v <= max;
const point = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every((n) => nombre(n, 0, 60));
const points = (v: unknown): v is Point[] => Array.isArray(v) && v.length <= 40 && v.every(point);

export function validerInstantane(v: unknown): Instantane | null {
  if (typeof v !== "object" || v === null) return null;
  const s = v as Record<string, unknown>;
  const pseudo = typeof s.pseudo === "string" ? nettoyerPseudo(s.pseudo) : null;
  if (
    !pseudo || typeof s.code !== "string" || !/^[A-Z0-9]{5}$/.test(s.code) ||
    !nombre(s.niveau, 1, 999) || !nombre(s.score, 0, 200000) || !nombre(s.temps, 0, 3600) || !nombre(s.portes, 0, 500) ||
    typeof s.fini !== "boolean" || typeof s.message !== "string" || s.message.length > 120 ||
    !nombre(s.largeur, 5, 51) || !nombre(s.hauteur, 5, 51) ||
    typeof s.grille !== "string" || s.grille.length !== s.largeur * s.hauteur || !/^[0-4]+$/.test(s.grille) ||
    !point(s.joueur) || !nombre(s.angle, -10, 10) || !point(s.sortie) ||
    !points(s.salles) || !points(s.fragments) || !points(s.bots) || (s.ombre !== null && !point(s.ombre))
  ) {
    return null;
  }
  return {
    code: s.code, pseudo, niveau: s.niveau, score: s.score, temps: s.temps, portes: s.portes, fini: s.fini, message: s.message,
    largeur: s.largeur, hauteur: s.hauteur, grille: s.grille, joueur: s.joueur, angle: s.angle, sortie: s.sortie,
    salles: s.salles, fragments: s.fragments, bots: s.bots, ombre: s.ombre as Point | null,
  };
}

export async function diffuser(i: Instantane): Promise<void> {
  try {
    await fetch(URL_API, { method: "POST", body: JSON.stringify(i), signal: AbortSignal.timeout(2000) });
  } catch {
    // La diffusion ne bloque jamais la partie.
  }
}

export async function lireDirect(code: string): Promise<Instantane | null> {
  try {
    const r = await fetch(`${URL_API}?code=${encodeURIComponent(code)}`, { cache: "no-store", signal: AbortSignal.timeout(2000) });
    return r.ok ? validerInstantane(await r.json()) : null;
  } catch {
    return null;
  }
}

export async function listerDirects(): Promise<{ code: string; pseudo: string; score: number; niveau: number }[]> {
  try {
    const r = await fetch(URL_API, { cache: "no-store", signal: AbortSignal.timeout(2000) });
    const v: unknown = await r.json();
    return r.ok && Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Dessine un plan vu de dessus (vue visiteur). */
export function dessinerPlan(c: CanvasRenderingContext2D, i: Instantane, t: number): void {
  c.fillStyle = "#020617";
  c.fillRect(0, 0, i.largeur * t, i.hauteur * t);
  for (let k = 0; k < i.grille.length; k += 1) {
    if (i.grille[k] === "0") continue;
    c.fillStyle = i.grille[k] === "1" ? "#1e3a5f" : i.grille[k] === "4" ? "#ca8a04" : "#7c2d12";
    c.fillRect((k % i.largeur) * t, Math.floor(k / i.largeur) * t, t, t);
  }
  const rond = (p: Point, r: number, couleur: string) => {
    c.fillStyle = couleur;
    c.beginPath();
    c.arc(p[0] * t, p[1] * t, r * t, 0, Math.PI * 2);
    c.fill();
  };
  rond(i.sortie, 0.45, "#34d399");
  i.salles.forEach((p) => rond(p, 0.35, "#a855f7"));
  i.fragments.forEach((p) => rond(p, 0.35, "#fbbf24"));
  i.bots.forEach((p) => rond(p, 0.35, "#f43f5e"));
  if (i.ombre) rond(i.ombre, 0.55, "#d946ef");
  c.fillStyle = "rgba(56,189,248,0.25)";
  c.beginPath();
  c.moveTo(i.joueur[0] * t, i.joueur[1] * t);
  c.arc(i.joueur[0] * t, i.joueur[1] * t, 5 * t, i.angle - 0.5, i.angle + 0.5);
  c.fill();
  rond(i.joueur, 0.4, "#38bdf8");
}
