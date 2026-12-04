import * as THREE from "three"

import { capturerReflets, creerEtincelles, creerGuirlande, creerHalo, creerLumiereEcran, creerVitre } from "./effets-borne.js"

/**
 * Bornes de jeu du casino : chaque machine ouvre un jeu du défi 1 (page Next.js /casino/borne/<id>).
 * Les identifiants correspondent à src/theme/casino/bornes.ts.
 */
export const BORNES = {
  "trou-noir": {
    titre: "Black Hole Crash",
    accroche: "Encaisse avant l'effondrement",
    couleur: "#b26bff",
    couleur2: "#ff3fa4",
    picto: "trou-noir",
  },
  "course-agent": {
    titre: "Course de l'IA",
    accroche: "Devine le cheval vainqueur",
    couleur: "#3fd8ff",
    couleur2: "#ffd36e",
    picto: "drapeau",
  },
  roulette: {
    titre: "Roulette",
    accroche: "Jette tes jetons, lance la bille",
    couleur: "#2fe08a",
    couleur2: "#ffd36e",
    picto: "roulette",
  },
  "machine-a-sous": {
    titre: "Musée Jackpot",
    accroche: "Tire les rouleaux, tente le jackpot",
    couleur: "#ff3fa4",
    couleur2: "#ffd36e",
    picto: "machine",
  },
}

/**
 * Dalle d'affichage du modèle « Slot_Machine_02 » (props.glb), mesurée sur ses sommets, en coordonnées
 * de la machine posée (centrée par `poser`) : 0,584 × 0,373 m, bas en y = 1,701, haut en y = 2,069,
 * penchée vers l'avant de 9°. Le cadre de la machine en recouvre 7,75 % en haut et en bas (mesuré par
 * lancer de rayons depuis la position de jeu) : le jeu occupe exactement l'ouverture visible.
 */
const INCLINAISON = Math.atan2(0.137 - 0.079, 2.069 - 1.701)
const PART_VISIBLE = 0.845
export const ECRAN = {
  largeur: 0.584,
  hauteur: Math.hypot(0.137 - 0.079, 2.069 - 1.701) * PART_VISIBLE,
  centre: new THREE.Vector3(0, (1.701 + 2.069) / 2, (0.079 + 0.137) / 2 - 0.1887),
  inclinaison: INCLINAISON,
  /** Décollement au-dessus de la dalle du modèle, pour éviter le scintillement. */
  decollement: 0.004,
}

/** Le défi 1 est-il actif pour ce visiteur ? (même stockage que le panneau « Défis » du site) */
export function defi1Actif() {
  try {
    const choix = JSON.parse(localStorage.getItem("ndi:defis") ?? "{}")
    return choix["defi-1"] !== false
  } catch {
    return true
  }
}

/** Pictogramme vectoriel du jeu (les emojis ne s'affichent pas partout dans un canvas). */
function dessinerPicto(c, borne, x, y, r) {
  c.save()
  c.shadowColor = borne.couleur
  c.shadowBlur = 30
  if (borne.picto === "trou-noir") {
    // Disque d'accrétion incliné autour d'un trou noir
    c.lineWidth = r * 0.22
    const anneau = c.createLinearGradient(x - r * 1.8, 0, x + r * 1.8, 0)
    anneau.addColorStop(0, borne.couleur2)
    anneau.addColorStop(0.5, "#ffd36e")
    anneau.addColorStop(1, borne.couleur)
    c.strokeStyle = anneau
    c.beginPath()
    c.ellipse(x, y, r * 1.7, r * 0.5, -0.15, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = "#000"
    c.beginPath()
    c.arc(x, y, r * 0.75, 0, Math.PI * 2)
    c.fill()
    c.lineWidth = r * 0.08
    c.strokeStyle = "#ffd36e"
    c.stroke()
  } else if (borne.picto === "roulette") {
    // Roue de roulette vue de dessus : anneau doré, cases alternées, moyeu et bille
    const n = 24
    c.fillStyle = "#111"
    c.beginPath()
    c.arc(x, y, r * 1.35, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? "#b3121f" : "#15151a"
      c.beginPath()
      c.moveTo(x, y)
      c.arc(x, y, r * 1.2, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2)
      c.closePath()
      c.fill()
    }
    c.shadowBlur = 0
    c.lineWidth = r * 0.12
    c.strokeStyle = borne.couleur2
    c.beginPath()
    c.arc(x, y, r * 1.28, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = "#0d0526"
    c.beginPath()
    c.arc(x, y, r * 0.55, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = borne.couleur2
    c.beginPath()
    c.arc(x, y, r * 0.18, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = "#fff"
    c.beginPath()
    c.arc(x + r * 0.95, y - r * 0.4, r * 0.11, 0, Math.PI * 2)
    c.fill()
  } else if (borne.picto === "machine") {
    // Trois rouleaux de machine à sous : symboles 7, étoile et jeton
    const l = r * 0.95
    const h = r * 1.7
    const x0 = x - l * 1.6
    for (let i = 0; i < 3; i++) {
      const cx = x0 + i * l * 1.15
      c.fillStyle = "#fff"
      c.fillRect(cx, y - h / 2, l, h)
      c.shadowBlur = 0
      c.lineWidth = 4
      c.strokeStyle = borne.couleur2
      c.strokeRect(cx, y - h / 2, l, h)
      c.fillStyle = i === 1 ? borne.couleur : "#b3121f"
      c.font = `900 ${Math.round(r * 1.3)}px Nunito, "Segoe UI", system-ui, sans-serif`
      c.textAlign = "center"
      c.textBaseline = "middle"
      c.fillText(i === 1 ? "★" : "7", cx + l / 2, y + r * 0.05)
    }
    c.shadowBlur = 30
  } else {
    // Drapeau à damier d'arrivée
    const n = 5
    const cote = (r * 1.9) / n
    const x0 = x - (cote * n) / 2 + r * 0.25
    const y0 = y - cote * 1.5
    c.fillStyle = borne.couleur2
    c.fillRect(x0 - r * 0.22, y0 - r * 0.1, r * 0.12, r * 2.3)
    c.shadowBlur = 0
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 2 ? "#ffffff" : "#111"
        c.fillRect(x0 + i * cote, y0 + j * cote + Math.sin(i * 0.9) * r * 0.1, cote, cote)
      }
    }
    c.strokeStyle = borne.couleur
    c.lineWidth = 4
    c.strokeRect(x0, y0, cote * n, cote * 3)
  }
  c.restore()
}

/** Dessine l'écran de la borne selon son état : veille (attire le joueur), installation, en jeu, hors service. */
function dessinerEcran(canvas, borne, etat) {
  const c = canvas.getContext("2d")
  const { width: l, height: h } = canvas
  const fond = c.createRadialGradient(l / 2, h * 0.32, 10, l / 2, h * 0.4, l * 0.7)
  fond.addColorStop(0, "#3a1784")
  fond.addColorStop(1, "#0d0526")
  c.fillStyle = fond
  c.fillRect(0, 0, l, h)
  // Lignes de balayage
  c.fillStyle = "rgba(255,255,255,0.04)"
  for (let y = 0; y < h; y += 6) c.fillRect(0, y, l, 2)
  // Cadre néon
  c.lineWidth = 12
  c.strokeStyle = borne.couleur
  c.shadowColor = borne.couleur
  c.shadowBlur = 24
  c.strokeRect(14, 14, l - 28, h - 28)
  c.shadowBlur = 0

  dessinerPicto(c, borne, l / 2, h * 0.3, h * 0.17)
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.font = '900 64px Nunito, "Segoe UI", system-ui, sans-serif'
  c.fillStyle = "#ffffff"
  c.shadowColor = borne.couleur2
  c.shadowBlur = 18
  c.fillText(borne.titre.toUpperCase(), l / 2, h * 0.6, l - 60)
  c.shadowBlur = 0

  const bas = {
    veille: ["▶  JOUER", borne.couleur2],
    installation: ["INSERTION DU JOUEUR…", borne.couleur],
    chargement: ["DÉMARRAGE DU JEU…", borne.couleur],
    jeu: ["● EN JEU", "#7dffa8"],
    hors: ["HORS SERVICE", "#ff6b6b"],
  }[etat]
  c.font = '800 34px Nunito, "Segoe UI", system-ui, sans-serif'
  c.fillStyle = bas[1]
  c.fillText(bas[0], l / 2, h * 0.8)
  c.font = '600 26px Nunito, "Segoe UI", system-ui, sans-serif'
  c.fillStyle = "rgba(255,255,255,0.65)"
  if (etat === "veille") c.fillText(borne.accroche, l / 2, h * 0.9, l - 60)
}

/**
 * Habillage d'une borne posée dans la salle. Tout est en coordonnées locales de la machine (face avant = +Z) :
 * - l'écran (affiche, puis « fenêtre » sur le jeu) posé sur la dalle du modèle ;
 * - la vitre (reflets du casino et des lampes, ombre du cadre, trame, traces) et le halo émis sur le cadre ;
 * - la lumière réelle de l'écran, une guirlande d'ampoules, des étincelles de gain ;
 * - le halo au sol et une lumière d'ambiance colorée. Rien au-dessus de la machine : rendu sobre.
 * @param {keyof typeof BORNES} id
 */
export function creerHabillageBorne(id) {
  const borne = BORNES[id]
  const groupe = new THREE.Group()
  groupe.name = `Borne ${id}`

  // Repère de l'écran : centre, axes de la dalle inclinée
  const haut = new THREE.Vector3(0, Math.cos(ECRAN.inclinaison), Math.sin(ECRAN.inclinaison))
  const normale = new THREE.Vector3(0, -Math.sin(ECRAN.inclinaison), Math.cos(ECRAN.inclinaison))
  const surDalle = (decalage) => ECRAN.centre.clone().addScaledVector(normale, decalage)

  // Écran posé sur la dalle du modèle. Deux matériaux :
  // - l'affiche (texture dessinée, non éclairée pour briller sous le bloom) tant que le jeu n'est pas chargé ;
  // - la « fenêtre » : un trou transparent dans le rendu WebGL, derrière lequel la page du jeu est
  //   projetée en 3D (voir Borne.js). Le trou écrit la profondeur : ce qui passe devant le cache bien.
  const canvas = document.createElement("canvas")
  canvas.width = 800
  canvas.height = Math.round(800 * (ECRAN.hauteur / ECRAN.largeur))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const affiche = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  const fenetre = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, blending: THREE.NoBlending, toneMapped: false })
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(ECRAN.largeur, ECRAN.hauteur), affiche)
  ecran.rotation.x = ECRAN.inclinaison
  ecran.position.copy(surDalle(ECRAN.decollement))
  ecran.renderOrder = 1
  groupe.add(ecran)

  // Vitre et halo, dessinés par-dessus le jeu
  const vitre = creerVitre(ECRAN, borne.couleur)
  vitre.objet.rotation.x = ECRAN.inclinaison
  vitre.objet.position.copy(surDalle(ECRAN.decollement + 0.003))
  const lueur = creerHalo(ECRAN, borne.couleur)
  lueur.objet.rotation.x = ECRAN.inclinaison
  lueur.objet.position.copy(surDalle(0.036)) // devant le rebord du cadre (3 cm)
  groupe.add(vitre.objet, lueur.objet)

  // Lumière émise par l'écran (orientée lors de la préparation, une fois la borne dans la scène)
  const lumiereEcran = creerLumiereEcran(ECRAN, borne.couleur)
  lumiereEcran.position.copy(surDalle(0.01))
  groupe.add(lumiereEcran)

  const guirlande = creerGuirlande(64)
  const etincelles = creerEtincelles(borne.couleur2)
  groupe.add(guirlande, etincelles.objet)

  // Halo au sol, devant la machine (là où le joueur s'installe)
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 48),
    new THREE.MeshBasicMaterial({ color: borne.couleur, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  )
  halo.rotation.x = -Math.PI / 2
  halo.position.set(0, 0.03, 1.25)
  groupe.add(halo)

  const lumiere = new THREE.PointLight(borne.couleur, 2, 3.5, 1.6)
  lumiere.position.set(0, 1.7, 0.9)
  groupe.add(lumiere)

  let etat = null
  let intensiteCible = 1
  let intensite = 1
  let flash = 0
  let gainDore = false
  let reflets = null
  const changerEtat = (nouveau) => {
    if (nouveau === etat) return
    etat = nouveau
    dessinerEcran(canvas, borne, etat)
    texture.needsUpdate = true
    intensiteCible = etat === "hors" ? 0.45 : etat === "veille" ? 1 : 1.6
  }
  changerEtat(defi1Actif() ? "veille" : "hors")

  const couleurA = new THREE.Color(borne.couleur)
  const couleurB = new THREE.Color(borne.couleur2)
  const or = new THREE.Color("#ffd36e")
  const tmpCouleur = new THREE.Color()

  return {
    id,
    borne,
    objet: groupe,
    ecran,
    changerEtat,
    get etat() {
      return etat
    },
    /** true : le jeu (page projetée derrière le rendu) apparaît à travers l'écran. */
    afficherJeu(visible) {
      ecran.material = visible ? fenetre : affiche
    },
    /** Fin de partie : l'écran s'illumine ; un gain fait jaillir des étincelles. */
    flash(gagne) {
      flash = 1
      gainDore = gagne
      intensite = gagne ? 3.2 : 2
      lumiere.color.set(gagne ? "#ffd36e" : borne.couleur2)
      if (gagne) etincelles.jaillir(surDalle(0.05), normale, true)
    },

    /**
     * Une fois la borne dans la scène : ampoules posées sur la carrosserie (lancers de rayons),
     * lumière de l'écran orientée, lampes voisines pour les reflets, capture du décor pour la vitre.
     * @param {THREE.WebGLRenderer} renderer
     * @param {THREE.Scene} scene
     * @param {THREE.Object3D} machine modèle de la machine (même position que la borne)
     * @param {THREE.Object3D} salle racine de la salle (pour trouver les lampes)
     */
    preparer(renderer, scene, machine, salle) {
      scene.updateMatrixWorld(true)
      const versMonde = (v) => groupe.localToWorld(v.clone())
      const normaleMonde = normale.clone().transformDirection(groupe.matrixWorld)
      const rayon = new THREE.Raycaster()

      // Ampoules : un cadre autour de l'ouverture, posé sur le rebord de la machine
      const pas = 0.036
      const hx = ECRAN.largeur / 2 + 0.03
      const hy = ECRAN.hauteur / 2 + 0.03
      const points = []
      const perimetre = 4 * (hx + hy)
      for (let d = 0; d < perimetre && points.length < guirlande.instanceMatrix.count; d += pas) {
        let x, y
        if (d < 2 * hx) [x, y] = [-hx + d, hy]
        else if (d < 2 * hx + 2 * hy) [x, y] = [hx, hy - (d - 2 * hx)]
        else if (d < 4 * hx + 2 * hy) [x, y] = [hx - (d - 2 * hx - 2 * hy), -hy]
        else [x, y] = [-hx, -hy + (d - 4 * hx - 2 * hy)]
        const local = ECRAN.centre.clone().addScaledVector(new THREE.Vector3(1, 0, 0), x).addScaledVector(haut, y)
        rayon.set(versMonde(local.clone().addScaledVector(normale, 0.4)), normaleMonde.clone().negate())
        const touche = rayon.intersectObject(machine, true)[0]
        if (touche && touche.distance < 0.5) points.push(groupe.worldToLocal(touche.point.addScaledVector(normaleMonde, 0.008)))
      }
      const m = new THREE.Matrix4()
      points.forEach((p, i) => guirlande.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
      guirlande.count = points.length
      guirlande.instanceMatrix.needsUpdate = true

      // La lumière de l'écran éclaire vers l'avant
      lumiereEcran.lookAt(versMonde(surDalle(1)))

      // Lampes de la salle les plus proches : leurs reflets glissent sur la vitre
      const centre = versMonde(ECRAN.centre)
      const lampes = []
      salle.traverse((o) => {
        if (o.isPointLight && o !== lumiere && o.intensity > 0) lampes.push({ o, d: o.getWorldPosition(new THREE.Vector3()).distanceTo(centre) })
      })
      lampes.sort((a, b) => a.d - b.d)
      lampes.slice(0, 4).forEach(({ o }, i) => {
        o.getWorldPosition(vitre.uniforms.uLumPos.value[i])
        vitre.uniforms.uLumCouleur.value[i].copy(o.color).multiplyScalar(Math.min(2, o.intensity / 8))
      })

      // Reflets : le vrai casino vu depuis l'écran
      reflets = capturerReflets(renderer, scene, versMonde(surDalle(0.08)), [ecran, vitre.objet, lueur.objet, etincelles.objet])
      vitre.uniforms.tReflet.value = reflets.texture
      vitre.uniforms.uAvecReflet.value = 1
    },

    animer(dt, temps, proche) {
      const cible = intensiteCible * (etat === "veille" ? 0.9 + Math.sin(temps * 3) * 0.1 : 1)
      intensite += (cible - intensite) * (1 - Math.exp(-4 * dt))
      flash = Math.max(0, flash - dt * 0.8)
      if (Math.abs(intensite - intensiteCible) < 0.05) lumiere.color.set(borne.couleur)
      affiche.color.setScalar(intensite)
      lumiere.intensity = 1.6 * intensite + (proche ? 1 : 0)

      // L'écran « vit » : sa lumière varie doucement entre les deux couleurs du jeu, et dore les gains
      const melange = 0.5 + 0.5 * Math.sin(temps * 0.9 + (id === "trou-noir" ? 0 : 2))
      tmpCouleur.copy(couleurA).lerp(couleurB, melange * 0.6)
      if (flash > 0) tmpCouleur.lerp(gainDore ? or : couleurB, Math.min(1, flash * 1.5))
      lumiereEcran.color.copy(tmpCouleur)
      lumiereEcran.intensity = (etat === "hors" ? 0.8 : 3.2) + flash * 10
      lueur.uniforms.uCouleur.value.copy(tmpCouleur)
      lueur.uniforms.uIntensite.value = (etat === "hors" ? 0.25 : 0.85 + Math.sin(temps * 2.3) * 0.1) + flash * 2.5
      vitre.uniforms.uTeinte.value.copy(tmpCouleur)
      vitre.uniforms.uFlash.value = flash
      vitre.uniforms.uTemps.value = temps

      // Chenillard d'ampoules : plus rapide après une partie
      const vitesse = 9 + flash * 30
      for (let i = 0; i < guirlande.count; i++) {
        const phase = (((i - temps * vitesse) % 6) + 6) % 6
        if (etat === "hors") tmpCouleur.set("#3a2a40")
        else if (phase < 2) tmpCouleur.copy(flash > 0 && gainDore ? or : couleurB).multiplyScalar(3)
        else tmpCouleur.copy(couleurA).multiplyScalar(0.35)
        guirlande.setColorAt(i, tmpCouleur)
      }
      if (guirlande.instanceColor) guirlande.instanceColor.needsUpdate = true

      etincelles.animer(dt)
      halo.material.opacity = (proche ? 0.75 : 0.35) + Math.sin(temps * 4) * 0.12
      halo.scale.setScalar(1 + (proche ? 0.08 : 0) + Math.sin(temps * 2) * 0.03)
    },

    liberer() {
      reflets?.dispose()
      reflets = null
    },
  }
}
