/** Classement local (localStorage) et client du classement serveur, avec repli silencieux. */
import { classer, validerScore, type Critere, type Score } from "./classement-commun";

const CLE = "defi-2:scores:v1";
const URL_API = "/api/defi-2/classement";

export function lireLocal(): Score[] {
  try {
    const brut: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]");
    return Array.isArray(brut) ? brut.map(validerScore).filter((s): s is Score => s !== null) : [];
  } catch {
    return [];
  }
}

export function viderLocal(): void {
  try {
    localStorage.removeItem(CLE);
  } catch {
    // Stockage indisponible : rien à vider.
  }
}

export async function enregistrer(score: Score): Promise<void> {
  try {
    localStorage.setItem(CLE, JSON.stringify([score, ...lireLocal()].slice(0, 200)));
  } catch {
    // Le jeu continue même si le stockage échoue.
  }
  try {
    await fetch(URL_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(score),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Serveur injoignable : le score reste en local.
  }
}

/** Classement du serveur ; null si injoignable. */
export async function lireServeur(critere: Critere): Promise<Score[] | null> {
  try {
    const reponse = await fetch(`${URL_API}?critere=${critere}`, { signal: AbortSignal.timeout(3000), cache: "no-store" });
    if (!reponse.ok) return null;
    const corps: unknown = await reponse.json();
    if (!Array.isArray(corps)) return null;
    return classer(corps.map(validerScore).filter((s): s is Score => s !== null), critere);
  } catch {
    return null;
  }
}
