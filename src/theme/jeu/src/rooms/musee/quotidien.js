import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

/**
 * « Objets du quotidien, futur en devenir » : 15 objets modélisés dans Blender
 * (src/theme/jeu/blender/objets-quotidien.blend), exposés dans le musée.
 * Chaque modèle repose sur y = 0, face avant vers +Z. Les écrans sont dessinés ici dans des canvas.
 */
const DOSSIER = "models/musee/quotidien"

export const QUOTIDIEN = {
  telephone: {
    titre: "Smartphone fissuré, 2026", article: "le ",
    categorie: "Quotidien 2006–2026",
    remarque: "Un smartphone de 2026 ! Regarde, son écran est tout fissuré.",
    texte:
      "En 2026, presque tout le monde en avait un dans la poche. On le consultait des dizaines de fois par jour, et on le changeait tous les deux ou trois ans… souvent pour une simple vitre cassée. Ses métaux rares venaient de l'autre bout du monde.",
  },
  gobelet: {
    titre: "Gobelet jetable", article: "le ",
    categorie: "Quotidien 2006–2026",
    remarque: "Un gobelet de café à emporter. Bu en dix minutes, jeté pour des siècles…",
    texte:
      "Un café à emporter, bu en dix minutes, et un gobelet jeté juste après. Doublé d'une fine couche de plastique, il était presque impossible à recycler. En 2046, on se demande encore pourquoi on ne prenait pas simplement une tasse.",
  },
  sac: {
    titre: "Sac plastique", article: "le ",
    categorie: "Quotidien 2006–2026",
    remarque: "Un sac plastique ! Il en traînait partout, même au fond des océans.",
    texte:
      "Utilisé une vingtaine de minutes en moyenne, il mettait des centaines d'années à disparaître. On en a retrouvé jusqu'au fond des océans. Il a été interdit petit à petit, pays après pays.",
  },
  carte: {
    titre: "Plan de ville en papier", article: "le ",
    categorie: "Quotidien 2006–2026",
    remarque: "Un plan en papier ! Les gens le dépliaient… et n'arrivaient jamais à le replier.",
    texte:
      "Avant le GPS dans la poche, on dépliait ce grand papier au coin des rues. Le replier correctement était un vrai défi. Certaines rues dessinées sur ce plan n'existent même plus.",
  },
  bitcoin: {
    titre: "Pièce de bitcoin", article: "la ",
    categorie: "Quotidien 2006–2026",
    remarque: "Ça brille ! Mais attention, cette pièce n'a jamais vraiment existé…",
    texte:
      "Le bitcoin était une monnaie qui n'existait que dans les ordinateurs. Cette pièce dorée n'est qu'un symbole : un vrai bitcoin n'a jamais eu de forme physique. Faire tourner ce réseau consommait autant d'électricité que certains pays.",
  },
  lunettes: {
    titre: "Lunettes connectées", article: "les ",
    categorie: "Objet connecté",
    remarque: "Des lunettes avec une caméra dedans. Pratique… ou un peu inquiétant ?",
    texte:
      "Elles affichaient des informations juste devant les yeux et pouvaient filmer tout ce qu'on regardait. Beaucoup trouvaient ça pratique. D'autres trouvaient ça inquiétant : qui regardait qui ?",
  },
  "casque-vr": {
    titre: "Casque de réalité virtuelle", article: "le ",
    categorie: "Objet connecté",
    remarque: "Un casque pour voyager sans bouger de son canapé !",
    texte:
      "On le posait sur son visage pour voyager sans bouger : concerts, jeux, et même visites de musées… virtuels. Il pesait un demi-kilo et donnait parfois le mal de mer.",
  },
  drone: {
    titre: "Drone de livraison", article: "le ",
    categorie: "Objet connecté",
    remarque: "Il vole encore ! Ce drone a livré des centaines de colis.",
    texte:
      "Ces petits engins volants filmaient les paysages, surveillaient les champs et livraient même des colis. Celui-ci a fait plus de mille vols avant de prendre sa retraite ici.",
  },
  gourde: {
    titre: "Gourde connectée", article: "la ",
    categorie: "Futur en devenir",
    remarque: "Une gourde qui te rappelle de boire ! Elle s'allume toute seule.",
    texte:
      "Elle s'allumait pour rappeler de boire et comptait chaque gorgée. Réutilisable, elle a remplacé des milliers de bouteilles en plastique. Un objet simple qui a changé beaucoup d'habitudes.",
  },
  "casque-neuronal": {
    titre: "Casque neuronal", article: "le ",
    categorie: "Futur en devenir",
    remarque: "Ce casque lit les pensées… enfin, presque.",
    texte:
      "Il captait l'activité du cerveau pour piloter des machines par la pensée. Il a d'abord aidé des personnes paralysées à écrire et à communiquer. Personne ne sait encore jusqu'où ira cette technologie.",
  },
  satellite: {
    titre: "Satellite d'observation", article: "le ",
    categorie: "Espace",
    remarque: "Lève les yeux ! Ce satellite a fait des milliers de tours de la Terre.",
    texte:
      "Des milliers de satellites tournaient autour de la Terre : GPS, météo, internet… Celui-ci surveillait le climat. Revenu en un seul morceau, c'est une chance : beaucoup d'autres sont devenus des débris spatiaux.",
  },
  "robot-reparateur": {
    titre: "Robot réparateur", article: "le ",
    categorie: "Futur en devenir",
    remarque: "C'est un peu mon cousin, en plus bricoleur !",
    texte:
      "Sa mission : réparer plutôt que jeter. Il démontait, soudait et remettait en marche les appareils en panne. C'est un peu mon cousin… en beaucoup plus bricoleur !",
  },
  serre: {
    titre: "Serre urbaine sous cloche", article: "la ",
    categorie: "Futur en devenir",
    remarque: "Une pousse et une ville entière en hologramme. Approche !",
    texte:
      "Une graine, un peu de terre et une ville en hologramme. Ce modèle imaginait des villes où chaque toit et chaque balcon faisait pousser ses propres légumes.",
  },
  "ecran-climat": {
    titre: "Écran du climat", article: "l'",
    categorie: "Futur en devenir",
    remarque: "+1,8 °C… C'est le chiffre qui a tout fait changer.",
    texte:
      "Cet écran affiche +1,8 °C : le réchauffement de la planète par rapport à l'époque d'avant les usines. Chaque dixième de degré comptait. C'est pour ça que tant d'objets de ce musée ont dû changer.",
  },
  caisse: {
    titre: "Caisse « Seconde vie »", article: "la ",
    categorie: "Futur en devenir",
    remarque: "Dans cette caisse, les objets cassés avaient droit à une seconde chance.",
    texte:
      "On y déposait les objets dont on ne voulait plus : téléphones, câbles, petits appareils. Ils étaient réparés, reconditionnés ou recyclés. Une idée simple : un objet n'a pas qu'une seule vie.",
  },
}

/** Taille d'affichage de chaque modèle (les modèles font 0,5 à 0,8 m). */
const ECHELLES = {
  gobelet: 1.15, carte: 1.25, drone: 1.45, satellite: 0.75, "robot-reparateur": 1.1, serre: 1.2, "ecran-climat": 1.25, caisse: 1.15,
}

export const MODELES_QUOTIDIEN = Object.keys(QUOTIDIEN).map((id) => `${DOSSIER}/${id}.glb`)

/** Chemin du modèle GLB d'un objet du quotidien (relatif à assets/). */
export const cheminQuotidien = (id) => `${DOSSIER}/${id}.glb`

/** Fiche d'un objet, disponible avant même le chargement de son modèle. */
export const ficheQuotidien = (id) => QUOTIDIEN[id]

/** Rayon approximatif (m) d'un objet exposé, pour les tests de visibilité avant son chargement. */
export const rayonQuotidien = (id) => (ECHELLES[id] ?? 1) * 0.8

/**
 * @param {string} id
 * @param {import("../../AssetLoader.js").AssetLoader} loader
 * @returns {{ objet: THREE.Object3D, animer: (dt: number, t: number) => void, fiche: object }}
 */
export function exposerQuotidien(id, loader) {
  const objet = loader.instance(`${DOSSIER}/${id}.glb`)
  objet.scale.setScalar(ECHELLES[id] ?? 1)
  fusionnerStatiques(id, objet)
  const materiaux = new Map()
  objet.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = true
    const nom = o.material?.name
    if (ECRANS[nom]) {
      // Un matériau d'écran par instance (texture dessinée dans un canvas)
      if (!materiaux.has(nom)) {
        const m = new THREE.MeshBasicMaterial({ map: textureCanvas(...ECRANS[nom]) })
        m.color.setScalar(1.35) // léger halo (bloom)
        m.name = nom
        materiaux.set(nom, m)
      }
      o.material = materiaux.get(nom)
      o.castShadow = false
    }
  })
  const trouver = (nom) => objet.getObjectByName(nom)
  const animation = ANIMATIONS[id]
  return { objet, animer: animation ? animation(objet, trouver) : () => {}, fiche: QUOTIDIEN[id] }
}

// ---------- Fusion des pièces fixes ----------

/** Pièces animées : elles restent séparées. */
const ANIMEES = /^(Piece|Helice|Drone_corps|RR_Bras|RR_Tete)/
/** Géométries fusionnées, calculées une seule fois par modèle et par matériau. */
const FUSIONS = new Map()

/** Copie une géométrie en Float32 (les modèles meshopt sont quantifiés) et lui applique une matrice. */
function versFloat(geometrie, matrice, attributs) {
  const g = new THREE.BufferGeometry()
  for (const nom of attributs) {
    const a = geometrie.getAttribute(nom)
    const lire = [a.getX, a.getY, a.getZ, a.getW].slice(0, a.itemSize)
    const tableau = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) tableau[i * a.itemSize + k] = lire[k].call(a, i)
    g.setAttribute(nom, new THREE.BufferAttribute(tableau, a.itemSize))
  }
  const n = geometrie.getAttribute("position").count
  g.setIndex(geometrie.index ? Array.from(geometrie.index.array) : [...Array(n).keys()])
  g.applyMatrix4(matrice)
  return g
}

/**
 * Regroupe les pièces fixes d'un modèle en un seul mesh par matériau :
 * ~200 appels de dessin en moins dans le musée (et autant pour les ombres).
 */
function fusionnerStatiques(id, objet) {
  objet.updateMatrixWorld(true)
  const inverse = objet.matrixWorld.clone().invert()
  const groupes = new Map()
  objet.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return
    for (let p = o; p && p !== objet; p = p.parent) if (ANIMEES.test(p.name)) return
    if (!groupes.has(o.material)) groupes.set(o.material, [])
    groupes.get(o.material).push(o)
  })
  if (!FUSIONS.has(id)) FUSIONS.set(id, new Map())
  const cache = FUSIONS.get(id)
  for (const [materiau, meshes] of groupes) {
    if (meshes.length < 2) continue
    let geometrie = cache.get(materiau.uuid)
    if (!geometrie) {
      const attributs = ["position", "normal", "uv"].filter((nom) => meshes.every((m) => m.geometry.getAttribute(nom)))
      geometrie = mergeGeometries(meshes.map((m) => versFloat(m.geometry, inverse.clone().multiply(m.matrixWorld), attributs)))
      if (!geometrie) continue
      cache.set(materiau.uuid, geometrie)
    }
    for (const m of meshes) m.removeFromParent()
    const fusion = new THREE.Mesh(geometrie, materiau)
    fusion.name = materiau.name
    fusion.castShadow = true
    fusion.userData.partage = true // géométrie gardée en cache pour les prochaines visites
    objet.add(fusion)
  }
}

// ---------- Animations ----------

/** Matériaux (partagés par le modèle) dont on fait pulser l'émission. */
function pulsation(objet, nomMateriau, base, amplitude, vitesse) {
  const materiaux = new Set()
  objet.traverse((o) => {
    if (o.isMesh && o.material?.name === nomMateriau) {
      o.material = o.material.clone() // ne pas modifier le cache partagé
      materiaux.add(o.material)
    }
  })
  return (t) => {
    for (const m of materiaux) m.emissiveIntensity = base + Math.sin(t * vitesse) * amplitude
  }
}

const balancer = (amplitude, vitesse) => (objet) => {
  const r0 = objet.rotation.y
  return (dt, t) => {
    objet.rotation.y = r0 + Math.sin(t * vitesse) * amplitude
  }
}

const ANIMATIONS = {
  telephone: balancer(0.25, 0.5),
  gobelet: balancer(0.4, 0.4),
  "casque-vr": balancer(0.45, 0.45),
  "casque-neuronal": balancer(0.45, 0.5),
  lunettes: balancer(0.35, 0.55),

  sac: (objet) => {
    const r0 = objet.rotation.y
    return (dt, t) => {
      // Comme agité par un courant d'air
      objet.rotation.y = r0 + Math.sin(t * 0.7) * 0.2
      objet.rotation.z = Math.sin(t * 1.3) * 0.04
    }
  },

  bitcoin: (objet, trouver) => {
    const piece = trouver("Piece")
    return (dt) => {
      if (piece) piece.rotation.y += dt * 1.1
    }
  },

  drone: (objet, trouver) => {
    const corps = trouver("Drone_corps")
    const helices = [0, 1, 2, 3].map((i) => trouver(`Helice${i}`)).filter(Boolean)
    const y0 = corps?.position.y ?? 0
    return (dt, t) => {
      for (const [i, h] of helices.entries()) h.rotation.y += dt * (i % 2 ? 38 : -38)
      if (corps) {
        corps.position.y = y0 + Math.sin(t * 1.8) * 0.04
        corps.rotation.z = Math.sin(t * 1.1) * 0.05
      }
    }
  },

  gourde: (objet) => {
    const lueur = pulsation(objet, "LueurCyan", 4, 2.5, 2.2)
    return (dt, t) => lueur(t)
  },

  satellite: (objet) => {
    let y0 = null // la salle place l'objet après sa création
    return (dt, t) => {
      y0 ??= objet.position.y
      objet.rotation.y += dt * 0.15
      objet.rotation.z = Math.sin(t * 0.3) * 0.12
      objet.position.y = y0 + Math.sin(t * 0.8) * 0.12
    }
  },

  "robot-reparateur": (objet, trouver) => {
    const bras = trouver("RR_Bras")
    const tete = trouver("RR_Tete")
    return (dt, t) => {
      if (bras) bras.rotation.z = Math.sin(t * 3) * 0.25 // il agite sa clé à molette
      if (tete) tete.rotation.y = Math.sin(t * 0.6) * 0.4
    }
  },

  serre: (objet) => {
    const holo = pulsation(objet, "Hologramme", 3, 1.5, 1.6)
    return (dt, t) => holo(t)
  },

  caisse: (objet) => {
    const lueur = pulsation(objet, "LueurOrange", 5, 3, 3)
    return (dt, t) => lueur(t)
  },
}

// ---------- Écrans dessinés ----------

/** @returns {THREE.CanvasTexture} */
function textureCanvas(largeur, hauteur, dessiner) {
  const canvas = document.createElement("canvas")
  canvas.width = largeur
  canvas.height = hauteur
  dessiner(canvas.getContext("2d"), largeur, hauteur)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.flipY = false // UV glTF
  texture.anisotropy = 4
  return texture
}

const POLICE = '"Noto Sans", "Segoe UI", system-ui, sans-serif'

function degrade(ctx, l, h, haut, bas) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, haut)
  g.addColorStop(1, bas)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, l, h)
}

/** Nom du matériau Blender → [largeur, hauteur, dessin]. */
const ECRANS = {
  EcranTelephone: [
    256,
    512,
    (ctx, l, h) => {
      degrade(ctx, l, h, "#14213f", "#0a1024")
      ctx.fillStyle = "#e9eeff"
      ctx.font = `700 64px ${POLICE}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("2026", l / 2, h * 0.47)
      // Fissures qui partent d'un point d'impact
      ctx.strokeStyle = "rgba(235, 242, 255, 0.85)"
      ctx.lineWidth = 1.6
      const ix = l * 0.68
      const iy = h * 0.3
      let graine = 7
      const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < 11; i++) {
        let x = ix
        let y = iy
        let a = (i / 11) * Math.PI * 2 + hasard() * 0.4
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let k = 0; k < 7; k++) {
          a += (hasard() - 0.5) * 0.8
          x += Math.cos(a) * (25 + hasard() * 45)
          y += Math.sin(a) * (25 + hasard() * 45)
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(ix, iy, 9, 0, Math.PI * 2)
      ctx.stroke()
    },
  ],

  CarteDessus: [
    512,
    384,
    (ctx, l, h) => {
      ctx.fillStyle = "#efe2c3"
      ctx.fillRect(0, 0, l, h)
      // Parcs, rivière, quartiers
      ctx.fillStyle = "#b9d39a"
      for (const [x, y, w, hh] of [[60, 230, 90, 70], [330, 90, 70, 60], [400, 260, 80, 70]]) ctx.fillRect(x, y, w, hh)
      ctx.strokeStyle = "#7fb6d9"
      ctx.lineWidth = 18
      ctx.beginPath()
      ctx.moveTo(-10, 140)
      ctx.bezierCurveTo(140, 90, 220, 260, 520, 200)
      ctx.stroke()
      ctx.strokeStyle = "#ffffff"
      ctx.lineWidth = 5
      for (let x = 30; x < l; x += 52) {
        ctx.beginPath()
        ctx.moveTo(x, 60)
        ctx.lineTo(x + 18, h)
        ctx.stroke()
      }
      for (let y = 80; y < h; y += 46) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(l, y + 10)
        ctx.stroke()
      }
      ctx.strokeStyle = "#e7a35a"
      ctx.lineWidth = 9
      ctx.beginPath()
      ctx.moveTo(0, 330)
      ctx.lineTo(l, 110)
      ctx.stroke()
      ctx.fillStyle = "#d9433b"
      ctx.beginPath()
      ctx.arc(250, 205, 10, 0, Math.PI * 2)
      ctx.fill()
      // Titre
      ctx.fillStyle = "rgba(239, 226, 195, 0.92)"
      ctx.fillRect(14, 10, 240, 50)
      ctx.fillStyle = "#2f6b3f"
      ctx.font = `800 34px ${POLICE}`
      ctx.textBaseline = "middle"
      ctx.fillText("Plan de ville", 26, 36)
      // Pliures et usure
      ctx.fillStyle = "rgba(120, 90, 40, 0.12)"
      for (let x = l / 4; x < l; x += l / 4) ctx.fillRect(x - 2, 0, 4, h)
    },
  ],

  EcranGourde: [
    128,
    208,
    (ctx, l, h) => {
      degrade(ctx, l, h, "#0b2230", "#06121c")
      ctx.fillStyle = "#4fe3ff"
      ctx.beginPath()
      ctx.moveTo(l / 2, 34)
      ctx.bezierCurveTo(l / 2 + 34, 80, l / 2 + 28, 110, l / 2, 112)
      ctx.bezierCurveTo(l / 2 - 28, 110, l / 2 - 34, 80, l / 2, 34)
      ctx.fill()
      ctx.fillStyle = "#e7fbff"
      ctx.textAlign = "center"
      ctx.font = `600 15px ${POLICE}`
      ctx.fillText("Hydratation", l / 2, 145)
      ctx.font = `800 30px ${POLICE}`
      ctx.fillText("85 %", l / 2, 180)
    },
  ],

  EcranCaisse: [
    512,
    290,
    (ctx, l, h) => {
      degrade(ctx, l, h, "#0a2a2c", "#051516")
      ctx.fillStyle = "#59f0e0"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.shadowColor = "#59f0e0"
      ctx.shadowBlur = 18
      ctx.font = `150px ${POLICE}`
      ctx.fillText("♻", l / 2, h * 0.42)
      ctx.font = `700 46px ${POLICE}`
      ctx.fillText("Seconde vie", l / 2, h * 0.84)
    },
  ],

  EcranClimat: [
    512,
    330,
    (ctx, l, h) => {
      degrade(ctx, l, h, "#0d2550", "#06122a")
      // Globe
      const cx = 175
      const cy = 150
      const r = 112
      const g = ctx.createRadialGradient(cx - 30, cy - 30, 20, cx, cy, r)
      g.addColorStop(0, "#5fb8ff")
      g.addColorStop(1, "#123d8a")
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.fillStyle = "#4caf6a"
      for (const [x, y, rx, ry] of [[140, 110, 45, 30], [210, 170, 40, 55], [120, 200, 30, 20], [230, 90, 25, 18]]) {
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, 0.4, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = "rgba(255,255,255,0.7)"
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(190, 150, 34, 0.5, 4.5)
      ctx.stroke()
      ctx.restore()
      ctx.strokeStyle = "rgba(120, 200, 255, 0.6)"
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2)
      ctx.stroke()
      // Panneau météo
      ctx.fillStyle = "rgba(255,255,255,0.08)"
      ctx.fillRect(338, 18, 150, 220)
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.font = `42px ${POLICE}`
      const icones = [["☀", "#ffc94a"], ["☁", "#cfe3ff"], ["⚡", "#ffd84a"], ["❄", "#bfe8ff"]]
      icones.forEach(([c, couleur], i) => {
        ctx.fillStyle = couleur
        ctx.fillText(c, 413, 50 + i * 52)
      })
      // Température
      ctx.fillStyle = "#ffffff"
      ctx.textAlign = "right"
      ctx.font = `800 52px ${POLICE}`
      ctx.fillText("+1,8 °C", 400, 292)
      ctx.fillStyle = "#4fe3ff"
      for (let i = 0; i < 4; i++) ctx.fillRect(420 + i * 16, 305 - i * 10 - 10, 10, i * 10 + 10)
    },
  ],

  EcranNeuronal: [
    512,
    210,
    (ctx, l, h) => {
      degrade(ctx, l, h, "#0a1d3e", "#050c1f")
      ctx.strokeStyle = "#5ec8ff"
      ctx.shadowColor = "#5ec8ff"
      ctx.shadowBlur = 12
      ctx.lineWidth = 4
      // Onde cérébrale
      ctx.beginPath()
      for (let x = 20; x < 200; x += 4) {
        const y = h / 2 + Math.sin(x * 0.12) * 14 + (x > 90 && x < 120 ? Math.sin(x * 0.9) * 30 : 0)
        if (x === 20) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      // Cerveau stylisé
      const cx = 340
      const cy = h / 2
      ctx.beginPath()
      ctx.ellipse(cx - 34, cy, 56, 70, 0, Math.PI * 0.5, Math.PI * 1.5)
      ctx.ellipse(cx + 34, cy, 56, 70, 0, Math.PI * 1.5, Math.PI * 0.5)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx, cy - 66)
      ctx.lineTo(cx, cy + 66)
      ctx.stroke()
      for (const [x, y, rr, a] of [[cx - 40, cy - 25, 22, 0], [cx - 30, cy + 25, 20, 2], [cx + 38, cy - 20, 20, 3], [cx + 32, cy + 28, 22, 1]]) {
        ctx.beginPath()
        ctx.arc(x, y, rr, a, a + 3.6)
        ctx.stroke()
      }
    },
  ],
}
