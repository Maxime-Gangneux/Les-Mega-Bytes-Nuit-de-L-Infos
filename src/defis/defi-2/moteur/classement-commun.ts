/** Format, validation et tri des scores : partagés entre le navigateur et la route API. */
import type { Mode } from "../donnees/types";

export interface Score {
  id: string;
  pseudo: string;
  score: number;
  portes: number;
  clics: number;
  sequences: number;
  murs: number;
  /** Temps jusqu'à la première sortie (s), null si jamais atteinte. */
  temps: number | null;
  mode: Mode;
  date: number;
}

export type Critere = "score" | "portes" | "clics" | "sprint" | "moinsClics" | "sequences" | "murs";
export const CRITERES: Critere[] = ["score", "portes", "moinsClics", "clics", "sprint", "sequences", "murs"];
export const TAILLE_TOP = 50;
const MODES: Mode[] = ["classique", "sprint", "chaos", "survie"];

/** Retourne le pseudo nettoyé, ou null s'il n'est pas acceptable. */
export function nettoyerPseudo(brut: string): string | null {
  const propre = brut.normalize("NFC").replace(/\s+/g, " ").trim();
  return /^[\p{L}\p{N} -]{3,12}$/u.test(propre) ? propre : null;
}

function entier(v: unknown, max: number): v is number {
  return Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
}

/** Valide une donnée inconnue (localStorage ou requête) ; plafonds plausibles. */
export function validerScore(v: unknown): Score | null {
  if (typeof v !== "object" || v === null) return null;
  const s = v as Record<string, unknown>;
  const pseudo = typeof s.pseudo === "string" ? nettoyerPseudo(s.pseudo) : null;
  const temps = s.temps === null ? null : typeof s.temps === "number" && s.temps >= 2 && s.temps <= 3600 ? s.temps : undefined;
  if (
    !pseudo || temps === undefined ||
    typeof s.id !== "string" || !/^[a-z0-9-]{1,40}$/i.test(s.id) ||
    !entier(s.score, 200000) || !entier(s.portes, 500) || !entier(s.clics, 20000) || !entier(s.sequences, 20) || !entier(s.murs ?? 0, 2000) ||
    !MODES.includes(s.mode as Mode) || !entier(s.date, 1e14)
  ) {
    return null;
  }
  return { id: s.id, pseudo, score: s.score, portes: s.portes, clics: s.clics, sequences: s.sequences, murs: (s.murs as number) ?? 0, temps, mode: s.mode as Mode, date: s.date };
}

export function efficacite(s: Score): number {
  return s.score / Math.max(1, s.clics);
}

export function classer(scores: Score[], critere: Critere): Score[] {
  // « Moins de clics » : seulement les parties où au moins une porte a été franchie.
  const liste = critere === "moinsClics" ? scores.filter((s) => s.portes > 0) : critere === "sprint" ? scores.filter((s) => s.temps !== null) : [...scores];
  const tris: Record<Critere, (a: Score, b: Score) => number> = {
    score: (a, b) => b.score - a.score,
    portes: (a, b) => b.portes - a.portes || b.score - a.score,
    moinsClics: (a, b) => a.clics - b.clics || b.score - a.score,
    clics: (a, b) => efficacite(b) - efficacite(a),
    sprint: (a, b) => a.temps! - b.temps!,
    sequences: (a, b) => b.sequences - a.sequences || b.score - a.score,
    murs: (a, b) => b.murs - a.murs || b.score - a.score,
  };
  return liste.sort(tris[critere]).slice(0, TAILLE_TOP);
}
