import * as THREE from "three"

/**
 * Télé jouable : même contrat que les bornes du casino (voir Borne.js), appliqué à un écran plat.
 * La page /casino/borne/laser-game (jeu du défi 2) reste sur l'écran, le décor visible autour.
 */

/** Le défi 2 est-il actif pour ce visiteur ? (même stockage que le panneau « Défis ») */
export function defi2Actif() {
  try {
    return JSON.parse(localStorage.getItem("ndi:defis") ?? "{}")["defi-2"] !== false
  } catch {
    return true
  }
}

/** @param {THREE.Mesh} dalle maillage de l'écran du modèle de TV (face vers +Z) */
export function creerTeleJeu(dalle) {
  dalle.updateWorldMatrix(true, false)
  const boite = new THREE.Box3().setFromObject(dalle)
  const taille = boite.getSize(new THREE.Vector3())
  const centre = boite.getCenter(new THREE.Vector3())
  // Trou transparent dans le rendu : la page du jeu est projetée derrière.
  const fenetre = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, blending: THREE.NoBlending, toneMapped: false })
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(taille.x, taille.y), fenetre)
  ecran.position.set(centre.x, centre.y, boite.max.z + 0.004)
  ecran.renderOrder = 1
  ecran.visible = false
  let etat = "veille"
  return {
    id: "laser-game",
    borne: { titre: "Laser Game", pleinEcran: false },
    ecran,
    dimensions: { largeur: taille.x, hauteur: taille.y },
    actif: defi2Actif,
    get etat() {
      return etat
    },
    changerEtat(nouveau) {
      etat = nouveau
    },
    afficherJeu(visible) {
      ecran.visible = visible
    },
    flash() {},
  }
}
