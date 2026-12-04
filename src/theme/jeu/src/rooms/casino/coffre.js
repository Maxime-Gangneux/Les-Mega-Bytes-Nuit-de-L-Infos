import * as THREE from "three"

import { creerEtincelles } from "./effets-borne.js"
import { DUREE, formaterHeure, NB_VERROUS, SECONDES_PAR_TOUR, SENS } from "./code-coffre.js"

/**
 * Habillage du coffre du casino (« SafeBox_01 ») : un cadran-horloge, un anneau de temps, un afficheur et trois
 * voyants de verrous, posés sur la porte (qui s'ouvre sur sa charnière). Tout est dessiné par le code.
 *
 * La session de jeu (Coffre.js) pousse son état dans `habillage.etat` ; l'habillage ne décide de rien.
 * Les hoquets du casino (TempsFige) y sont rendus de façon purement graphique : aucun effet sur le jeu.
 */

/**
 * Centre du cadran intégré au modèle, dans le repère de la porte (son origine est la charnière), mesuré sur ses
 * sommets : x = 0,39 (pile au milieu du coffre) et y = 0,146 (au-dessus du centre de la porte). Le cadran du jeu s'y
 * superpose, juste devant son relief (qui s'arrête à z = 0,197).
 */
const CENTRE_PORTE = { x: 0.39, y: 0.146, z: 0.2 }
const ANGLE_OUVERTURE = -1.95
const CYAN = "#7df3ff"
const OR = "#ffd36e"
const VERT = "#6dffa8"
const ROSE = "#ff3fa4"

/**
 * Jetons de casino du site : mêmes valeurs (10, 50, 100, 500), mêmes couleurs et même dessus numéroté que les jetons
 * 3D de la roulette (jeu4_roulette/components/scene/jetons-3d.tsx) et que `components/jeton.tsx`.
 * Le code du site (React) n'est pas importable dans cette scène : seul le dessin est repris ici.
 */
export const JETONS = [
  { valeur: 10, fond: "#1d4ed8", bord: "#ffffff", poids: 4 },
  { valeur: 50, fond: "#dc2626", bord: "#ffffff", poids: 3 },
  { valeur: 100, fond: "#15803d", bord: "#fde68a", poids: 2 },
  { valeur: 500, fond: "#18181b", bord: "#fbbf24", poids: 1 },
]

/** Dessus d'un jeton : fond coloré, liseré en pointillés, valeur au centre. */
export function dessinerDessusJeton(valeur, fond, bord) {
  const { canvas, c, texture } = creerSurface(128, 128)
  c.fillStyle = fond
  c.fillRect(0, 0, 128, 128)
  c.strokeStyle = bord
  c.lineWidth = 8
  c.setLineDash([14, 10])
  c.beginPath()
  c.arc(64, 64, 52, 0, Math.PI * 2)
  c.stroke()
  c.setLineDash([])
  c.fillStyle = "#ffffff"
  c.font = "bold 44px sans-serif"
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.fillText(String(valeur), 64, 66)
  return { canvas, texture }
}

/**
 * Pluie de jetons : des jetons instanciés (un maillage par valeur) qui jaillissent du coffre, retombent, rebondissent
 * sur le sol puis s'effacent. Pas de librairie de physique : gravité et rebonds simples. Les positions sont dans le
 * repère du coffre (sol à y = 0) ; seule la rotation autour de Y est appliquée au groupe, la gravité reste verticale.
 */
function creerPluieJetons(max = 280) {
  const groupe = new THREE.Group()
  groupe.visible = false
  const geometrie = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 28)
  const textures = []
  const types = JETONS.map((def) => {
    const dessus = dessinerDessusJeton(def.valeur, def.fond, def.bord)
    textures.push(dessus.texture)
    const flanc = new THREE.MeshStandardMaterial({ color: def.fond, roughness: 0.45 })
    const face = new THREE.MeshStandardMaterial({ map: dessus.texture, roughness: 0.45 })
    // Même assemblage que le jeton 3D du site : flanc coloré, dessus et dessous numérotés
    const maillage = new THREE.InstancedMesh(geometrie, [flanc, face, face], max)
    maillage.frustumCulled = false
    maillage.count = 0
    groupe.add(maillage)
    return { maillage, materiaux: [flanc, face], jetons: [] }
  })
  const creerJeton = () => ({
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    rx: 0,
    rz: 0,
    wx: 0,
    wz: 0,
    age: 0,
    delai: 0,
    vie: 0,
    actif: false,
  })
  const matrice = new THREE.Matrix4()
  const quaternion = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const echelle = new THREE.Vector3()
  const totalPoids = JETONS.reduce((a, d) => a + d.poids, 0)
  let actifs = false

  const choisirType = () => {
    let r = Math.random() * totalPoids
    for (let i = 0; i < JETONS.length; i++) {
      r -= JETONS[i].poids
      if (r < 0) return i
    }
    return 0
  }

  return {
    objet: groupe,
    /** @param {number} n nombre de jetons @param {THREE.Vector3} origine bouche du coffre @param {boolean} calme */
    lancer(n, origine, calme = false) {
      for (const t of types) t.jetons.length = 0
      for (let i = 0; i < Math.min(max, n); i++) {
        const j = creerJeton()
        const r = () => Math.random()
        j.p.set(origine.x + (r() - 0.5) * 0.35, origine.y + (r() - 0.5) * 0.25, origine.z)
        // Gerbe vers l'avant (+Z) et vers le haut, avec un peu d'écart sur les côtés
        j.v.set((r() - 0.5) * 2.6, 2.4 + r() * 2.4, 0.5 + r() * 1.3)
        j.rx = r() * Math.PI * 2
        j.rz = r() * Math.PI * 2
        j.wx = calme ? 0 : (r() - 0.5) * 26
        j.wz = calme ? 0 : (r() - 0.5) * 26
        j.delai = 0.35 + r() * 1.6 // la porte s'ouvre, puis ils jaillissent en continu
        j.vie = 5 + r() * 1.5
        j.actif = true
        types[choisirType()].jetons.push(j)
      }
      for (const t of types) t.maillage.count = t.jetons.length
      groupe.visible = true
      actifs = true
    },
    animer(dt) {
      if (!actifs) return
      let vivants = 0
      for (const type of types) {
        for (let i = 0; i < type.jetons.length; i++) {
          const j = type.jetons[i]
          let taille = 0
          if (j.actif) {
            j.age += dt
            const t = j.age - j.delai
            if (t >= j.vie) j.actif = false
            else if (t >= 0) {
              j.v.y -= 9.8 * dt
              j.p.addScaledVector(j.v, dt)
              let repos = false
              if (j.p.y < 0.006) {
                j.p.y = 0.006
                if (Math.abs(j.v.y) > 0.7) {
                  // Rebond sur le sol, de plus en plus mou
                  j.v.y *= -0.42
                  j.v.x *= 0.72
                  j.v.z *= 0.72
                  j.wx *= 0.6
                  j.wz *= 0.6
                } else {
                  j.v.set(0, 0, 0)
                  repos = true
                }
              }
              j.rx += j.wx * dt
              j.rz += j.wz * dt
              if (repos) {
                // À plat sur le sol
                j.rx -= Math.round(j.rx / (Math.PI * 2)) * Math.PI * 2
                j.rz -= Math.round(j.rz / (Math.PI * 2)) * Math.PI * 2
                j.rx *= Math.max(0, 1 - 12 * dt)
                j.rz *= Math.max(0, 1 - 12 * dt)
              }
              taille = Math.min(1, Math.max(0, (j.vie - t) / 0.8)) // s'efface à la fin
              vivants++
            } else {
              vivants++
            }
          }
          euler.set(j.rx, 0, j.rz)
          quaternion.setFromEuler(euler)
          echelle.setScalar(taille)
          matrice.compose(j.p, quaternion, echelle)
          type.maillage.setMatrixAt(i, matrice)
        }
        type.maillage.instanceMatrix.needsUpdate = true
      }
      if (vivants === 0) {
        actifs = false
        groupe.visible = false
      }
    },
    liberer() {
      geometrie.dispose()
      for (const t of textures) t.dispose()
      for (const t of types) {
        for (const m of t.materiaux) m.dispose()
        t.maillage.dispose()
      }
    },
  }
}

/** Un canvas et sa texture, redessinés à la demande. */
export function creerSurface(largeur, hauteur) {
  const canvas = document.createElement("canvas")
  canvas.width = largeur
  canvas.height = hauteur
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return { canvas, c: canvas.getContext("2d"), texture }
}

const materiauLumineux = (texture) =>
  new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })

/** Face du bouton : un tour = 12 s, une graduation tous les 0,2 s et un chiffre par seconde. */
function dessinerFaceBouton() {
  const { canvas, c, texture } = creerSurface(512, 512)
  const centre = 256
  const fond = c.createRadialGradient(centre, centre, 20, centre, centre, 256)
  fond.addColorStop(0, "#f5d58a")
  fond.addColorStop(1, "#b88a2e")
  c.fillStyle = fond
  c.beginPath()
  c.arc(centre, centre, 256, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = "#3a2608"
  c.fillStyle = "#3a2608"
  c.textAlign = "center"
  c.textBaseline = "middle"
  for (let i = 0; i < SECONDES_PAR_TOUR * 5; i++) {
    const a = -Math.PI / 2 + (i / (SECONDES_PAR_TOUR * 5)) * Math.PI * 2
    const grand = i % 5 === 0
    c.lineWidth = grand ? 7 : 3
    c.beginPath()
    c.moveTo(centre + Math.cos(a) * (grand ? 188 : 208), centre + Math.sin(a) * (grand ? 188 : 208))
    c.lineTo(centre + Math.cos(a) * 236, centre + Math.sin(a) * 236)
    c.stroke()
    if (grand) {
      c.font = "bold 38px sans-serif"
      c.fillText(String(i / 5), centre + Math.cos(a) * 150, centre + Math.sin(a) * 150)
    }
  }
  c.font = "bold 30px sans-serif"
  c.fillText("CHRONOS", centre, centre - 36)
  c.font = "22px sans-serif"
  c.fillText("23:59:00 → 00:00:00", centre, centre + 6)
  c.font = "bold 26px sans-serif"
  c.fillText("↻ avance · ↺ recule", centre, centre + 44)
  return { canvas, texture }
}

/** Flèche circulaire : ↻ (sens = 1, l'heure avance) ou ↺ (sens = −1). */
function fleche(c, x, y, rayon, sens, couleur) {
  c.save()
  c.strokeStyle = couleur
  c.fillStyle = couleur
  c.lineWidth = 3.2
  c.lineCap = "round"
  const debut = -Math.PI * 0.35
  const fin = Math.PI * 1.15
  c.beginPath()
  if (sens === 1) c.arc(x, y, rayon, debut, fin)
  else c.arc(x, y, rayon, Math.PI - debut, Math.PI - fin, true)
  c.stroke()
  const a = sens === 1 ? fin : Math.PI - fin
  const bx = x + Math.cos(a) * rayon
  const by = y + Math.sin(a) * rayon
  const t = a + (sens === 1 ? Math.PI / 2 : -Math.PI / 2)
  c.beginPath()
  c.moveTo(bx + Math.cos(t) * 6, by + Math.sin(t) * 6)
  c.lineTo(bx + Math.cos(t + 2.4) * 6, by + Math.sin(t + 2.4) * 6)
  c.lineTo(bx + Math.cos(t - 2.4) * 6, by + Math.sin(t - 2.4) * 6)
  c.closePath()
  c.fill()
  c.restore()
}

/**
 * @param {THREE.Object3D} modele coffre posé (groupe renvoyé par `Casino.poser`)
 * @param {{ ouvert: boolean }} options
 */
export function creerHabillageCoffre(modele, { ouvert = false } = {}) {
  const porte = modele.getObjectByName("SafeBox_Door_01")
  if (!porte) throw new Error("Porte du coffre introuvable (SafeBox_Door_01)")
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const cadran = new THREE.Group()
  cadran.name = "Cadran du coffre"
  cadran.position.set(CENTRE_PORTE.x, CENTRE_PORTE.y, CENTRE_PORTE.z)
  porte.add(cadran)

  // Socle fixe et bouton tournant (laiton)
  const metalSombre = new THREE.MeshStandardMaterial({ color: "#1b1235", metalness: 0.8, roughness: 0.35 })
  const laiton = new THREE.MeshStandardMaterial({ color: "#d4a24c", metalness: 1, roughness: 0.28, emissive: "#3a2608", emissiveIntensity: 0.3 })
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.014, 48), metalSombre)
  socle.rotation.x = Math.PI / 2
  socle.position.z = 0.007
  cadran.add(socle)

  const bouton = new THREE.Group()
  bouton.position.z = 0.04
  cadran.add(bouton)
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 64), laiton)
  corps.rotation.x = Math.PI / 2
  bouton.add(corps)
  const cannelure = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 8, 64), laiton)
  cannelure.position.z = 0.012
  bouton.add(cannelure)
  const face = dessinerFaceBouton()
  const plan = new THREE.Mesh(new THREE.CircleGeometry(0.148, 64), new THREE.MeshStandardMaterial({ map: face.texture, roughness: 0.4, metalness: 0.6 }))
  plan.position.z = 0.0256
  bouton.add(plan)
  const poignee = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 16), laiton)
  poignee.rotation.x = Math.PI / 2
  poignee.position.set(0, 0.108, 0.04)
  bouton.add(poignee)

  // Repère fixe : pointe vers la graduation lue
  const repere = new THREE.Mesh(
    new THREE.ConeGeometry(0.014, 0.034, 3),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(CYAN).multiplyScalar(2), toneMapped: false })
  )
  repere.position.set(0, 0.178, 0.03)
  repere.rotation.z = Math.PI
  cadran.add(repere)

  // Anneau de temps (derrière le bouton) et afficheur (au-dessus)
  const anneau = creerSurface(512, 512)
  const plAnneau = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54), materiauLumineux(anneau.texture))
  plAnneau.position.z = 0.006
  plAnneau.renderOrder = 2
  cadran.add(plAnneau)
  const afficheur = creerSurface(512, 160)
  const plAfficheur = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.125), materiauLumineux(afficheur.texture))
  // L'afficheur est sous le cadran : au-dessus, il dépasserait du haut de la porte
  plAfficheur.position.set(0, -0.316, 0.01)
  plAfficheur.renderOrder = 2
  cadran.add(plAfficheur)

  const lumiere = new THREE.PointLight(CYAN, 0.5, 1.6, 1.8)
  lumiere.position.set(0, 0, 0.5)
  cadran.add(lumiere)

  // Intérieur : lumière dorée et gerbe de jetons à l'ouverture
  const interieur = new THREE.PointLight("#ffcc55", 0, 2.6, 1.6)
  interieur.position.set(0, 0.6, 0.1)
  modele.add(interieur)
  const etincelles = creerEtincelles(OR)
  modele.add(etincelles.objet)
  const pluie = creerPluieJetons()
  modele.add(pluie.objet)

  const habillage = {
    porte,
    cadran,
    /** État poussé par la session : tout est facultatif. */
    etat: { temps: 0, cible: null, verrous: 0, proximite: 0, maintien: 0, enPrise: false, actif: false, ouvert },
    angleDePorte: ouvert ? ANGLE_OUVERTURE : 0,
    versAngle: ouvert ? ANGLE_OUVERTURE : 0,
    phaseCoeur: 0,
    prochainDessin: 0,
  }
  porte.rotation.y = habillage.angleDePorte
  if (ouvert) interieur.intensity = 1.2

  /** Position et normale de la face du cadran, dans le monde (cadrage de la caméra). */
  habillage.repereMonde = (position, normale, haut) => {
    cadran.updateWorldMatrix(true, false)
    cadran.getWorldPosition(position)
    normale.set(0, 0, 1).transformDirection(cadran.matrixWorld)
    haut.set(0, 1, 0).transformDirection(cadran.matrixWorld)
  }

  habillage.ouvrirPorte = (immediat = false) => {
    habillage.etat.ouvert = true
    habillage.versAngle = ANGLE_OUVERTURE
    if (immediat) {
      habillage.angleDePorte = ANGLE_OUVERTURE
      porte.rotation.y = ANGLE_OUVERTURE
      interieur.intensity = 1.2
    }
  }

  /** @param {number} gain jetons gagnés : plus il est gros, plus la pluie de jetons est fournie */
  habillage.jaillir = (gain = 150) => {
    etincelles.jaillir(new THREE.Vector3(0, 0.55, 0.2), new THREE.Vector3(0, 0.2, 1), true)
    const n = Math.round(Math.min(280, Math.max(110, gain * 0.55)))
    pluie.lancer(reduit ? Math.round(n / 3) : n, new THREE.Vector3(0, 0.6, 0.15), reduit)
  }

  // ---------- Dessin ----------

  function dessinerAnneau(e, glitch) {
    const { c } = anneau
    c.clearRect(0, 0, 512, 512)
    const centre = 256
    const couleur = e.ouvert ? VERT : CYAN
    const decalages = glitch > 0.05 && !reduit ? [[-4 * glitch, 0, ROSE], [4 * glitch, 0, couleur]] : [[0, 0, couleur]]
    for (const [dx, dy, teinte] of decalages) {
      c.save()
      c.translate(dx, dy)
      c.lineCap = "round"
      c.strokeStyle = "rgba(125,243,255,0.18)"
      c.lineWidth = 16
      c.beginPath()
      c.arc(centre, centre, 210, 0, Math.PI * 2)
      c.stroke()
      const fraction = e.ouvert ? 1 : e.temps / DUREE
      c.strokeStyle = teinte
      c.shadowColor = teinte
      c.shadowBlur = 14
      c.lineWidth = 12
      c.beginPath()
      c.arc(centre, centre, 210, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fraction)
      c.stroke()
      c.restore()
    }
    // 60 graduations : elles s'allument autour du prochain instant quand on est à moins de 3 s
    const ecart = e.cible === null ? Infinity : Math.abs(e.temps - e.cible)
    for (let i = 0; i < DUREE; i++) {
      const a = -Math.PI / 2 + (i / DUREE) * Math.PI * 2
      const lueur = ecart <= 3 ? Math.max(0, 1 - Math.abs(i - e.cible) / 3) * (0.25 + 0.75 * (1 - ecart / 3)) : 0
      const grand = i % 5 === 0
      c.strokeStyle = lueur > 0.02 ? `rgba(255,211,110,${0.35 + 0.65 * lueur})` : `rgba(255,255,255,${grand ? 0.5 : 0.25})`
      c.lineWidth = grand ? 5 : 3
      c.beginPath()
      c.moveTo(centre + Math.cos(a) * 226, centre + Math.sin(a) * 226)
      c.lineTo(centre + Math.cos(a) * (grand ? 247 : 240), centre + Math.sin(a) * (grand ? 247 : 240))
      c.stroke()
    }
    // Aiguille (et son écho qui rembobine pendant un hoquet)
    const aiguille = (temps, alpha, largeur) => {
      const a = -Math.PI / 2 + (temps / DUREE) * Math.PI * 2
      c.strokeStyle = `rgba(255,255,255,${alpha})`
      c.lineWidth = largeur
      c.beginPath()
      c.moveTo(centre + Math.cos(a) * 190, centre + Math.sin(a) * 190)
      c.lineTo(centre + Math.cos(a) * 250, centre + Math.sin(a) * 250)
      c.stroke()
    }
    aiguille(e.ouvert ? DUREE : e.temps, 0.95, 5)
    if (glitch > 0.05 && !reduit) aiguille(Math.max(0, e.temps - 4 * glitch), 0.4 * glitch, 4)
    anneau.texture.needsUpdate = true
  }

  function dessinerAfficheur(e, glitch) {
    const { c } = afficheur
    c.clearRect(0, 0, 512, 160)
    c.fillStyle = "rgba(8,4,24,0.88)"
    c.strokeStyle = e.ouvert ? VERT : CYAN
    c.lineWidth = 4
    c.beginPath()
    c.roundRect(6, 6, 500, 148, 22)
    c.fill()
    c.stroke()

    // Heure du coffre (les hoquets ne font que trembler l'affichage)
    const { heure, dixieme } = formaterHeure(e.temps)
    const tremble = glitch > 0.05 && !reduit ? glitch * 7 : 0
    const dessiner = (dx, couleur) => {
      c.fillStyle = couleur
      c.textBaseline = "middle"
      c.textAlign = "left"
      c.font = "bold 66px monospace"
      c.fillText(e.ouvert ? "OUVERT" : heure, 28 + dx, 58)
      if (!e.ouvert) {
        c.font = "bold 38px monospace"
        c.fillText(`.${dixieme}`, 28 + dx + 66 * 0.6 * 8, 70)
      }
    }
    if (tremble) {
      dessiner(-tremble, "rgba(255,63,164,0.85)")
      dessiner(tremble, "rgba(125,243,255,0.85)")
    } else {
      dessiner(0, e.ouvert ? VERT : CYAN)
    }
    if (tremble) {
      c.fillStyle = "rgba(125,243,255,0.1)"
      for (let y = 10; y < 150; y += 8) c.fillRect(10, y, 492, 2)
    }

    // Cœur : bat plus vite à l'approche du prochain instant (jamais plus de 3 fois par seconde)
    const battement = 0.5 + 0.5 * Math.sin(habillage.phaseCoeur * Math.PI * 2)
    c.fillStyle = e.ouvert ? "rgba(109,255,168,0.9)" : `rgba(255,63,164,${0.35 + 0.65 * battement})`
    c.beginPath()
    c.arc(468, 54, 8 + 7 * battement, 0, Math.PI * 2)
    c.fill()

    // Trois verrous : sens d'arrivée (↻ l'heure avance, ↺ elle recule), fait / en cours / à venir
    for (let i = 0; i < NB_VERROUS; i++) {
      const x = 120 + i * 136
      const y = 118
      const fait = i < e.verrous
      const encours = i === e.verrous && !e.ouvert
      c.lineWidth = 4
      c.strokeStyle = fait ? VERT : encours ? OR : "rgba(255,255,255,0.35)"
      c.fillStyle = fait ? "rgba(109,255,168,0.25)" : "rgba(255,255,255,0.05)"
      c.beginPath()
      c.arc(x, y, 18, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      if (encours && e.maintien > 0) {
        c.strokeStyle = e.enPrise ? VERT : OR
        c.lineWidth = 6
        c.beginPath()
        c.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, e.maintien))
        c.stroke()
      }
      fleche(c, x, y, 9, SENS[i], fait ? VERT : encours ? OR : "rgba(255,255,255,0.5)")
    }
    afficheur.texture.needsUpdate = true
  }

  /**
   * Appelée à chaque image par la salle (comme les autres effets).
   * @param {number} dt
   * @param {number} temps temps de la salle
   * @param {{ intensite: number }} tf hoquets du casino
   */
  habillage.animer = (dt, temps, tf) => {
    const e = habillage.etat
    // La porte pivote sur sa charnière
    if (Math.abs(habillage.angleDePorte - habillage.versAngle) > 1e-3) {
      habillage.angleDePorte += (habillage.versAngle - habillage.angleDePorte) * (1 - Math.exp(-3.2 * dt))
      porte.rotation.y = habillage.angleDePorte
      interieur.intensity = Math.min(1.2, interieur.intensity + dt * 1.2)
    }
    etincelles.animer(dt)
    pluie.animer(dt)

    // Le bouton suit l'heure : un tour = 12 s, dans le sens des aiguilles d'une montre quand l'heure avance
    bouton.rotation.z = -(e.temps / SECONDES_PAR_TOUR) * Math.PI * 2

    // Cœur : plus vite près du prochain instant (0,8 → 2,8 battements par seconde)
    const frequence = e.actif && !e.ouvert ? 0.8 + 2 * e.proximite : 0.8
    habillage.phaseCoeur += dt * frequence
    lumiere.color.set(e.ouvert ? VERT : e.proximite > 0.6 ? OR : CYAN)

    // Les canvas ne sont redessinés que 10 fois par seconde au repos, 30 fois pendant le jeu ou un hoquet
    const glitch = tf?.intensite ?? 0
    const cadence = e.actif || glitch > 0.02 ? 1 / 30 : 1 / 10
    habillage.prochainDessin -= dt
    if (habillage.prochainDessin <= 0) {
      habillage.prochainDessin = cadence
      dessinerAnneau(e, glitch)
      dessinerAfficheur(e, glitch)
    }
  }

  habillage.liberer = () => {
    for (const t of [face.texture, anneau.texture, afficheur.texture]) t.dispose()
    pluie.liberer()
  }

  // Premier dessin
  dessinerAnneau(habillage.etat, 0)
  dessinerAfficheur(habillage.etat, 0)
  return habillage
}

