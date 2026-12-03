/** Formats d'affichage en français, sans dépendre de l'ICU du navigateur (pas d'écart d'hydratation). */

export function formaterMultiplicateur(m: number): string {
  return `×${m.toFixed(2).replace(".", ",")}`
}

export function formaterJetons(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
}

export function formaterVariation(n: number): string {
  return `${n >= 0 ? "+" : "−"}${formaterJetons(Math.abs(n))}`
}

export function formaterPourcentage(p: number): string {
  return `${(p * 100).toFixed(p < 0.1 ? 1 : 0).replace(".", ",")} %`
}
