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
