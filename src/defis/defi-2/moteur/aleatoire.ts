/**
 * Générateur pseudo-aléatoire déterministe mulberry32.
 * Une même seed produit toujours la même suite de nombres.
 */
export function creerAleatoire(seedInitiale: number): () => number {
  let seed = seedInitiale >>> 0;

  return () => {
    seed += 0x6d2b79f5;
    let valeur = seed;
    valeur = Math.imul(valeur ^ (valeur >>> 15), valeur | 1);
    valeur ^= valeur + Math.imul(valeur ^ (valeur >>> 7), valeur | 61);
    return ((valeur ^ (valeur >>> 14)) >>> 0) / 4294967296;
  };
}

/** Choisit un élément d'une liste non vide. */
export function choisir<T>(liste: readonly T[], alea: () => number): T {
  return liste[Math.floor(alea() * liste.length)];
}

/** Mélange une copie de la liste (Fisher-Yates). */
export function melanger<T>(liste: readonly T[], alea: () => number): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i -= 1) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
