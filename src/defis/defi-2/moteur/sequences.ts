/** Détection des séquences cachées sur la fin de l'historique. */
import { SEQUENCES } from "../donnees/sequences";
import type { Apparence, Sequence, Theme } from "../donnees/types";

export interface EntreeHistorique {
  id: string;
  theme: Theme;
  apparence: Apparence;
  annee?: number;
  points: number;
}

function correspond(element: string, e: EntreeHistorique): boolean {
  if (element.startsWith("theme:")) return e.theme === element.slice(6);
  if (element.startsWith("apparence:")) return e.apparence === element.slice(10);
  if (element === "points:negatif") return e.points < 0;
  return e.id === element;
}

function finCorrespond(sequence: Sequence, historique: EntreeHistorique[]): boolean {
  const [premier] = sequence.motif;
  if (premier === "@konami") return false;
  if (premier === "@echo") {
    const [a, b, c] = historique.slice(-3);
    return Boolean(c) && a.id === c.id && a.id !== b.id;
  }
  if (premier === "@annees-croissantes") {
    const [a, b, c] = historique.slice(-3);
    return Boolean(c?.annee && a.annee && b.annee) && a.annee! < b.annee! && b.annee! < c.annee!;
  }
  const fin = historique.slice(-sequence.motif.length);
  return fin.length === sequence.motif.length && sequence.motif.every((m, i) => correspond(m, fin[i]));
}

export function detecterSequences(historique: EntreeHistorique[]): Sequence[] {
  return SEQUENCES.filter((s) => finCorrespond(s, historique));
}
