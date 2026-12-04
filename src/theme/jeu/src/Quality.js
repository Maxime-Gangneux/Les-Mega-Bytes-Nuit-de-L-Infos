/**
 * Niveaux de qualité graphique et détection automatique selon l'appareil.
 */
export const NIVEAUX = {
  basse: { nom: "Basse", pixelRatioMax: 1, ombres: false, tailleOmbre: 512, bloom: false, spotsReels: false },
  moyenne: { nom: "Moyenne", pixelRatioMax: 1.5, ombres: true, tailleOmbre: 1024, bloom: true, spotsReels: false },
  haute: { nom: "Haute", pixelRatioMax: 2, ombres: true, tailleOmbre: 2048, bloom: true, spotsReels: true },
}

export function estMobile() {
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches
}

export function detecterQualite() {
  const coeurs = navigator.hardwareConcurrency ?? 4
  const memoire = navigator.deviceMemory ?? 4
  if (estMobile()) return coeurs <= 4 || memoire < 4 ? "basse" : "moyenne"
  return coeurs <= 2 ? "moyenne" : "haute"
}
