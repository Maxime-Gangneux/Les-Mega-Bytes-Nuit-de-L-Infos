/** Tirage des 3 portes d'une salle et choix de la variante. */
import { PORTES } from "../donnees/portes";
import type { Apparence, Porte, Theme, VarianteEffet } from "../donnees/types";
import { melanger } from "./aleatoire";

export interface Proposition {
  porte: Porte;
  apparence: Apparence;
  variante: VarianteEffet;
}

export interface Contexte {
  portesFranchies: number;
  secondes: number;
  sequences: string[];
}

export function choisirVariante(porte: Porte, c: Contexte): VarianteEffet {
  const trouvee = porte.variantes.find((v) => {
    const k = v.condition;
    if (!k) return true;
    if (k.apresPortes !== undefined && c.portesFranchies < k.apresPortes) return false;
    if (k.apresSecondes !== undefined && c.secondes < k.apresSecondes) return false;
    if (k.apresSequence !== undefined && !c.sequences.includes(k.apresSequence)) return false;
    return true;
  });
  return trouvee ?? porte.variantes[porte.variantes.length - 1];
}

/** Une porte sûre, une risquée, une « joker », dans un ordre mélangé. */
export function tirerPortes(
  alea: () => number,
  contexte: Contexte,
  forcee: Apparence | null,
  theme?: Theme,
): Proposition[] {
  const toutes = melanger(PORTES, alea);
  const sure = toutes.find((p) => p.risque === "faible")!;
  const risquee = toutes.find((p) => p.risque !== "faible" && p !== sure)!;
  // La troisième porte reflète le thème de la salle.
  const autres = toutes.filter((p) => p !== sure && p !== risquee);
  const joker = autres.find((p) => p.theme === theme) ?? autres[0];
  return melanger([sure, risquee, joker], alea).map((porte) => ({
    porte,
    apparence: forcee ?? porte.apparence,
    variante: choisirVariante(porte, contexte),
  }));
}
