/** Machine à états : seules les transitions listées sont possibles. */
export type Etat = "ACCUEIL" | "DECOMPTE" | "EN_JEU" | "POPUP_PORTE" | "FIN" | "SCORES";

const TRANSITIONS: Record<Etat, Etat[]> = {
  ACCUEIL: ["DECOMPTE", "SCORES"],
  DECOMPTE: ["EN_JEU", "ACCUEIL"],
  EN_JEU: ["POPUP_PORTE", "FIN", "ACCUEIL"],
  POPUP_PORTE: ["EN_JEU", "FIN", "ACCUEIL"],
  FIN: ["SCORES", "ACCUEIL"],
  SCORES: ["ACCUEIL"],
};

export function peutPasser(de: Etat, vers: Etat): boolean {
  return TRANSITIONS[de].includes(vers);
}
