import * as THREE from "three"

import { assetUrl } from "../../AssetLoader.js"

/**
 * Galerie des remerciements : les 6 développeurs et les 4 professeurs du projet.
 *
 * À COMPLÉTER ENSEMBLE : chaque champ vide affiche « à compléter » dans le jeu.
 * - prenom, nom : affichés sur la plaque et dans la fiche ;
 * - role : rôle dans le projet (développeurs) ou matière / fonction (professeurs) ;
 * - parcours : formation, parcours ;
 * - contribution : ce qu'il ou elle a apporté au projet ;
 * - message : un mot, une citation (facultatif) ;
 * - photo : chemin dans public/theme/jeu/assets/ (ex. "remerciements/developpeur-1.jpg"),
 *   format portrait (environ 2 × 3). Tant qu'il est vide, un portrait provisoire est dessiné.
 */
export const PERSONNES = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    id: `developpeur-${n}`,
    groupe: "developpeurs",
    prenom: "",
    nom: "",
    role: "",
    parcours: "",
    contribution: "",
    message: "",
    photo: null,
  })),
  ...[1, 2, 3, 4].map((n) => ({
    id: `professeur-${n}`,
    groupe: "professeurs",
    prenom: "",
    nom: "",
    role: "",
    parcours: "",
    contribution: "",
    message: "",
    photo: null,
  })),
]

export const GROUPES = {
  developpeurs: { titre: "Nos développeurs", singulier: "Développeur", couleur: "#7be0ff", fond: ["#123a4a", "#0a1a26"] },
  professeurs: { titre: "Nos professeurs", singulier: "Professeur", couleur: "#ffd36e", fond: ["#4a2412", "#1f0f0a"] },
}

const A_COMPLETER = "À compléter."

/** Numéro de la personne dans son groupe (1 à 6, ou 1 à 4). */
const rang = (personne) => PERSONNES.filter((p) => p.groupe === personne.groupe).indexOf(personne) + 1

/** Nom affiché : prénom et nom, ou « Développeur 3 » tant qu'ils ne sont pas renseignés. */
export function nomAffiche(personne) {
  const nom = `${personne.prenom} ${personne.nom}`.trim()
  return nom || `${GROUPES[personne.groupe].singulier} ${rang(personne)}`
}

/**
 * Fiche présentée par Bip (et affichée dans le panneau « fiche » de l'interface).
 * @param {(typeof PERSONNES)[number]} personne
 * @param {string} image URL de la photo ou du portrait provisoire
 */
export function fichePersonne(personne, image) {
  const groupe = GROUPES[personne.groupe]
  const titre = nomAffiche(personne)
  const total = PERSONNES.filter((p) => p.groupe === personne.groupe).length
  const complete = Boolean(personne.role || personne.parcours || personne.contribution)
  const sections = [
    { titre: personne.groupe === "professeurs" ? "Matière, fonction" : "Rôle dans le projet", texte: personne.role || A_COMPLETER },
    { titre: "Parcours", texte: personne.parcours || A_COMPLETER },
    { titre: "Sa contribution", texte: personne.contribution || A_COMPLETER },
  ]
  const lignes = complete
    ? [
        `Voici ${titre}.`,
        ...[personne.role, personne.parcours, personne.contribution].filter(Boolean),
        ...(personne.message ? [`Son message : « ${personne.message} »`] : []),
        "Merci pour tout !",
      ]
    : [`Voici le portrait de « ${titre} ».`, "Sa fiche n'est pas encore rédigée : on la complètera très bientôt. Mais je peux déjà dire merci !"]
  return {
    id: personne.id,
    titre,
    article: "",
    categorie: `${groupe.singulier} ${rang(personne)} / ${total}`,
    remarque: personne.groupe === "professeurs" ? "Un de nos professeurs ! Approche, je te le présente." : "Un des développeurs du projet ! Approche, je te le présente.",
    texte: sections.map((s) => s.texte).join(" "),
    lignes,
    cartel: {
      type: "personne",
      entete: `Galerie des remerciements · ${groupe.titre}`,
      titre,
      sousTitre: personne.role || (personne.groupe === "professeurs" ? "Matière ou fonction à compléter" : "Rôle à compléter"),
      couleur: groupe.couleur,
      image,
      sections,
      message: personne.message,
    },
  }
}

// ---------- Images dessinées ----------

/** Portrait provisoire : silhouette sur fond dégradé, en attendant la vraie photo. */
export function dessinerPortraitProvisoire(personne) {
  const groupe = GROUPES[personne.groupe]
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 740
  const c = canvas.getContext("2d")
  const { width: l, height: h } = canvas
  const fond = c.createRadialGradient(l / 2, h * 0.38, 20, l / 2, h * 0.45, h * 0.75)
  fond.addColorStop(0, groupe.fond[0])
  fond.addColorStop(1, groupe.fond[1])
  c.fillStyle = fond
  c.fillRect(0, 0, l, h)
  // Silhouette (tête et épaules)
  c.fillStyle = "rgba(255,255,255,0.16)"
  c.beginPath()
  c.arc(l / 2, h * 0.38, l * 0.17, 0, Math.PI * 2)
  c.fill()
  c.beginPath()
  c.ellipse(l / 2, h * 0.86, l * 0.38, h * 0.26, 0, Math.PI, 0)
  c.fill()
  // Mention « photo à venir »
  c.textAlign = "center"
  c.fillStyle = groupe.couleur
  c.font = '800 34px "Nunito", "Segoe UI", system-ui, sans-serif'
  c.fillText("PHOTO À VENIR", l / 2, h * 0.1)
  c.fillStyle = "rgba(255,255,255,0.75)"
  c.font = '700 30px "Nunito", "Segoe UI", system-ui, sans-serif'
  c.fillText(nomAffiche(personne), l / 2, h * 0.16)
  return canvas
}

/** Plaque nominative en laiton : nom gravé et rôle. */
export function texturePlaque(personne) {
  const groupe = GROUPES[personne.groupe]
  const canvas = document.createElement("canvas")
  canvas.width = 640
  canvas.height = 160
  const c = canvas.getContext("2d")
  const laiton = c.createLinearGradient(0, 0, 0, canvas.height)
  laiton.addColorStop(0, "#f3d58a")
  laiton.addColorStop(0.5, "#c9973f")
  laiton.addColorStop(1, "#8a6224")
  c.fillStyle = laiton
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.strokeStyle = "rgba(60,35,5,0.55)"
  c.lineWidth = 6
  c.strokeRect(10, 10, canvas.width - 20, canvas.height - 20)
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.fillStyle = "#3b2306"
  c.font = '900 52px "Nunito", "Segoe UI", system-ui, sans-serif'
  c.fillText(nomAffiche(personne), canvas.width / 2, 62, canvas.width - 60)
  c.font = '700 28px "Nunito", "Segoe UI", system-ui, sans-serif'
  c.fillStyle = "rgba(59,35,6,0.8)"
  c.fillText((personne.role || groupe.singulier).toUpperCase(), canvas.width / 2, 116, canvas.width - 60)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/**
 * Image du portrait : la photo si elle est fournie (chargée en arrière-plan), sinon le portrait provisoire.
 * @returns {{ texture: THREE.Texture, url: string }}
 */
export function imagePortrait(personne) {
  const provisoire = dessinerPortraitProvisoire(personne)
  const texture = new THREE.CanvasTexture(provisoire)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  if (!personne.photo) return { texture, url: provisoire.toDataURL("image/jpeg", 0.85) }
  const url = assetUrl(personne.photo)
  new THREE.TextureLoader().load(
    url,
    (photo) => {
      texture.image = photo.image
      texture.needsUpdate = true
    },
    undefined,
    () => console.warn(`Photo introuvable pour ${personne.id} : ${url}`),
  )
  return { texture, url }
}
