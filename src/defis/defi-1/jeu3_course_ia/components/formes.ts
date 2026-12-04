export const pourcent = (p: number) => p.toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 0 })

export const decimal = (n: number) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const rangTexte = (r: number) => (r === 0 ? "1er" : `${r + 1}e`)
