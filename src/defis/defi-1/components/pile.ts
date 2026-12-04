/** Valeurs des jetons de casino et décomposition d'un montant en jetons (partagé entre les jeux). */
export const VALEURS_JETONS = [10, 50, 100, 500] as const

/** Plus petit nombre de jetons dont la somme vaut `montant` (arrondi aux 10 inférieurs), du plus petit au plus grand. */
export function composerPile(montant: number): number[] {
  const pile: number[] = []
  let reste = Math.floor(montant / 10) * 10
  for (const valeur of [...VALEURS_JETONS].reverse()) {
    while (reste >= valeur && pile.length < 60) {
      pile.push(valeur)
      reste -= valeur
    }
  }
  return pile.reverse()
}
