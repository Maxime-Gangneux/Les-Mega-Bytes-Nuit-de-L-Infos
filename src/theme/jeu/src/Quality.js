/**
 * Niveaux de qualité graphique et détection automatique selon l'appareil.
 * `msaa` : échantillons d'anticrénelage du rendu avec bloom (coûteux sur les GPU intégrés).
 */
export const NIVEAUX = {
  basse: { nom: "Basse", pixelRatioMax: 1, ombres: false, tailleOmbre: 512, bloom: false, spotsReels: false, msaa: 0 },
  moyenne: { nom: "Moyenne", pixelRatioMax: 1.5, ombres: true, tailleOmbre: 1024, bloom: true, spotsReels: false, msaa: 0 },
  haute: { nom: "Haute", pixelRatioMax: 2, ombres: true, tailleOmbre: 2048, bloom: true, spotsReels: true, msaa: 4 },
}

/** Du plus beau au plus léger : ordre suivi par l'adaptation automatique. */
export const ORDRE_QUALITE = ["haute", "moyenne", "basse"]

export function estMobile() {
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches
}

let gpuConnu
/** Nom du GPU (via WebGL), ou "" s'il n'est pas disponible. */
export function nomGpu() {
  if (gpuConnu !== undefined) return gpuConnu
  gpuConnu = ""
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    const info = gl?.getExtension("WEBGL_debug_renderer_info")
    gpuConnu = (info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER)) ?? ""
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {
    /* pas de WebGL : la qualité se décide sur le processeur seul */
  }
  return gpuConnu
}

/** Rendu logiciel (sans carte graphique) : seule la qualité basse est jouable. */
const GPU_LOGICIEL = /llvmpipe|swiftshader|software|softpipe/i
/** GPU intégrés au processeur (Intel, Radeon intégrés…) : le bloom en pleine qualité les sature. */
const GPU_INTEGRE = /intel|iris|uhd graphics|mesa|radeon\(tm\) graphics|radeon graphics|vega \d+ graphics/i

export function detecterQualite() {
  const coeurs = navigator.hardwareConcurrency ?? 4
  const memoire = navigator.deviceMemory ?? 4
  const gpu = nomGpu()
  if (GPU_LOGICIEL.test(gpu)) return "basse"
  if (estMobile()) return coeurs <= 4 || memoire < 4 ? "basse" : "moyenne"
  if (coeurs <= 2 || GPU_INTEGRE.test(gpu)) return "moyenne"
  return "haute"
}
