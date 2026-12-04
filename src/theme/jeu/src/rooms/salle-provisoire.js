import * as THREE from "three"

import { creerPanneau, creerPortail } from "./elements.js"

/**
 * Construit une salle « en construction » : île, sol coloré, panneau et portail de retour.
 * Utilisée par les salles qui ne sont pas encore développées (ex. la Salle bonus).
 * @param {import("./Room.js").Room} salle
 */
export function construireSalleProvisoire(salle, { couleur, sol, ciel, message, retour }) {
  salle.ajouterCiel(ciel)
  salle.ajouterEclairage({ taille: 12 })

  const plateau = new THREE.Mesh(
    new THREE.CylinderGeometry(9, 9, 0.4, 48),
    new THREE.MeshStandardMaterial({ color: sol, roughness: 0.8 }),
  )
  plateau.position.y = -0.2
  plateau.receiveShadow = true
  salle.ajouter(plateau)

  const rocher = new THREE.Mesh(
    new THREE.ConeGeometry(9, 8, 10, 1),
    new THREE.MeshStandardMaterial({ color: "#7a5f86", roughness: 1, flatShading: true }),
  )
  rocher.rotation.x = Math.PI
  rocher.position.y = -4.4
  salle.ajouter(rocher)

  // Bordure basse : collision circulaire approchée par des boîtes
  const bord = new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.6, roughness: 0.4 })
  const segments = 24
  // Un seul appel de dessin pour les 24 segments (géométrie et matériau libérés avec la salle)
  const murs = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.5, 0.4), bord, segments)
  murs.castShadow = true
  murs.receiveShadow = true
  const tmp = new THREE.Object3D()
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2
    tmp.position.set(Math.cos(a) * 8.7, 0.25, Math.sin(a) * 8.7)
    tmp.rotation.y = -a + Math.PI / 2
    tmp.updateMatrix()
    murs.setMatrixAt(i, tmp.matrix)
  }
  murs.computeBoundingSphere()
  salle.ajouter(murs)
  // Collision : les boîtes AABB des segments seraient alignées sur les axes, on utilise un anneau plus fiable
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2
    salle.ajouterObstacle(Math.cos(a) * 8.9, Math.sin(a) * 8.9, 1.2, 1.2)
  }

  const panneau = creerPanneau(message, { largeur: 5, couleurBord: couleur, texture: { largeur: 1024, hauteur: 160, taille: 64 } })
  panneau.position.set(0, 2.2, -1)
  salle.ajouter(panneau)

  const { objet, animer } = creerPortail({ texte: "Retour au Musée", couleur: "#ffd36e" })
  objet.position.set(0, 0, -6.5)
  salle.ajouter(objet)
  salle.animations.push(animer)
  salle.portails.push({ position: new THREE.Vector3(0, 0, -6), rayon: 1.1, vers: "musee", arrivee: retour })

  salle.apparitions.depart = { position: new THREE.Vector3(0, 0, 4.5), orientation: Math.PI }
}
