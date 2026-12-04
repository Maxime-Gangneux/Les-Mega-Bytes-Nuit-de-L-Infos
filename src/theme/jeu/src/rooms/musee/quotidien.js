import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

import { libererMateriau } from "../../AssetLoader.js"

/**
 * « Musée 2046 — Les archives de notre civilisation » : 15 objets modélisés dans Blender
 * (src/theme/jeu/blender/objets-quotidien.blend), répartis en trois collections.
 * Chaque modèle repose sur y = 0, face avant vers +Z. Les écrans sont dessinés ici dans des canvas.
 *
 * Les objets de 2026 sont inspirés d'objets réels, leurs récits sont fictifs. Les objets de 2046 sont
 * des concepts de science-fiction. Les témoignages (archives audio) sont fictifs.
 */
const DOSSIER = "models/musee/quotidien"

export const SLOGAN = "Hier était notre quotidien. Demain sera votre héritage."

/** Les trois collections du musée. */
export const COLLECTIONS = {
  reliques: { numero: "01", nom: "Les reliques de 2026", epoque: "2026", couleur: "#ffb45a", temoin: "un habitant de 2026" },
  inventions: { numero: "02", nom: "Les inventions imaginées de 2046", epoque: "2046", couleur: "#5ee6ff", temoin: "un habitant de 2046" },
  speciale: { numero: "03", nom: "Une pièce spéciale", epoque: "2026, conservé en 2046", couleur: "#c9a6ff", temoin: "un astronome de 2046" },
}

/**
 * Les 15 pièces (identifiant du modèle → contenu du cartel).
 * `titre` sans article (« le », « la »…) : l'article est ajouté à l'affichage.
 */
const PIECES = {
  telephone: {
    numero: 1, collection: "reliques", article: "le ", titre: "smartphone fissuré",
    theme: "La dépendance numérique.",
    description: "Un téléphone intelligent aux écrans fissurés, devenu le prolongement de la main humaine. Il servait à communiquer, travailler, photographier et se divertir.",
    histoire: "En 2026, presque personne ne pouvait imaginer passer une journée sans son smartphone. On l'emmenait partout, même dans les endroits où l'on n'avait aucune raison de l'utiliser. En 2046, les téléphones physiques sont devenus rares. Celui-ci a été retrouvé dans un ancien appartement, encore chargé de milliers de souvenirs numériques.",
    temoignage: "Je le regardais avant même d'ouvrir les yeux, le matin. Quand l'écran s'est fissuré, je m'en suis servi comme ça pendant deux ans.",
    remarque: "Un smartphone de 2026 ! Regarde, son écran est tout fissuré.",
  },
  gobelet: {
    numero: 2, collection: "reliques", article: "le ", titre: "gobelet de café jetable",
    theme: "La société pressée.",
    description: "Un gobelet en carton à usage unique, parfois accompagné d'un couvercle en plastique. Il représentait les habitudes de consommation rapides du quotidien.",
    histoire: "Chaque matin, des millions de personnes achetaient leur café dans un gobelet qu'elles jetaient quelques minutes plus tard. En 2046, cet objet témoigne d'une époque où la rapidité était souvent privilégiée face à la durabilité. Celui-ci a été retrouvé près d'une ancienne gare.",
    temoignage: "Je buvais mon café en marchant vers le train. Le gobelet était à la poubelle avant même que j'arrive au bureau.",
    remarque: "Un gobelet de café à emporter. Bu en dix minutes, jeté aussitôt…",
  },
  sac: {
    numero: 3, collection: "reliques", article: "le ", titre: "sac plastique",
    theme: "La consommation jetable.",
    description: "Un simple sac plastique transparent, léger et facilement transportable, autrefois utilisé pour transporter les courses et les achats.",
    histoire: "Pendant des décennies, ces sacs ont été distribués par millions. Certains ne servaient que quelques minutes avant de finir à la poubelle. En 2046, les sacs jetables ont presque disparu des commerces. Cet exemplaire est conservé pour rappeler qu'un objet insignifiant peut avoir des conséquences considérables.",
    temoignage: "Je me souviens qu'on en avait toujours un dans un tiroir de la cuisine. On ne se demandait même pas si on en avait vraiment besoin.",
    remarque: "Un sac plastique ! Il ne servait que quelques minutes…",
  },
  carte: {
    numero: 4, collection: "reliques", article: "le ", titre: "plan de ville papier",
    theme: "La navigation avant les assistants numériques.",
    description: "Une carte imprimée, pliée et usée, qui permettait de trouver son chemin dans une ville sans connexion Internet.",
    histoire: "Avant que les lunettes connectées et les assistants numériques ne guident les voyageurs, il fallait déplier cette carte, chercher une rue et parfois demander son chemin à un inconnu. En 2046, elle est devenue un symbole de l'exploration humaine et des rencontres imprévues.",
    temoignage: "Je me suis perdue avec ce plan dans une ville inconnue. Une vieille dame m'a raccompagnée jusqu'à mon hôtel : c'est mon meilleur souvenir du voyage.",
    remarque: "Un plan en papier ! On le dépliait… et on n'arrivait jamais à le replier.",
  },
  bitcoin: {
    numero: 5, collection: "reliques", article: "la ", titre: "pièce Bitcoin",
    theme: "La révolution numérique financière.",
    description: "Une pièce dorée portant le symbole du Bitcoin. Elle représente l'époque où les monnaies numériques ont bouleversé notre manière de penser la valeur et les échanges.",
    histoire: "En 2026, le Bitcoin était connu dans le monde entier. Certains y voyaient une révolution, d'autres un investissement risqué. Cette pièce physique n'était pas une véritable monnaie : elle servait de souvenir à une révolution qui, elle, était numérique. En 2046, elle est exposée comme le symbole d'un changement majeur dans l'histoire économique.",
    temoignage: "Mon oncle ne parlait que de ça aux repas de famille. Personne ne comprenait vraiment, mais tout le monde avait un avis.",
    remarque: "Ça brille ! Mais cette pièce n'a jamais été une vraie monnaie…",
  },
  "casque-vr": {
    numero: 6, collection: "reliques", article: "le ", titre: "casque de réalité virtuelle",
    theme: "Les premiers pas vers les mondes numériques.",
    description: "Un casque immersif permettant de découvrir des environnements virtuels, de jouer et de communiquer dans des espaces numériques.",
    histoire: "En 2026, la réalité virtuelle faisait rêver des millions de personnes. On imaginait déjà pouvoir travailler, apprendre et voyager sans quitter sa maison. Mais les premiers casques étaient encombrants et parfois inconfortables. En 2046, les technologies immersives sont devenues beaucoup plus légères. Ce casque représente les premiers pas vers cette transformation.",
    temoignage: "La première fois, j'ai fait le tour de la Lune depuis mon salon. Au bout de vingt minutes j'avais mal à la tête… mais quel voyage !",
    remarque: "Un casque pour voyager sans bouger de son canapé !",
  },
  drone: {
    numero: 7, collection: "reliques", article: "le ", titre: "drone caméra",
    theme: "La photographie aérienne accessible à tous.",
    description: "Un petit appareil volant équipé d'une caméra permettant de photographier et filmer le monde depuis le ciel.",
    histoire: "Autrefois réservées aux professionnels et aux grandes productions, les prises de vues aériennes sont devenues accessibles au grand public. En 2026, ces petits drones permettaient de découvrir les paysages sous un nouvel angle. En 2046, ils sont exposés comme les premiers appareils ayant démocratisé la photographie aérienne.",
    temoignage: "Avec lui, j'ai vu le toit de ma maison pour la première fois. Mon village paraissait minuscule, vu du ciel.",
    remarque: "Il vole encore ! Ce petit drone filmait le monde d'en haut.",
  },
  gourde: {
    numero: 8, collection: "inventions", article: "la ", titre: "bouteille intelligente",
    theme: "L'eau sous surveillance intelligente.",
    description: "Une bouteille connectée capable d'analyser la qualité de l'eau, de suivre la consommation quotidienne et d'indiquer sa provenance.",
    histoire: "Après plusieurs décennies de sensibilisation à la préservation de l'eau, les bouteilles intelligentes sont devenues des objets courants. Elles permettent de surveiller la qualité de l'eau et d'éviter le gaspillage. Cet exemplaire est l'un des premiers modèles distribués dans les écoles en 2041.",
    temoignage: "À l'école, elle clignotait quand j'oubliais de boire. Toute la classe imitait le petit son qu'elle faisait.",
    remarque: "Une bouteille qui analyse l'eau ! Elle s'allume toute seule.",
  },
  caisse: {
    numero: 9, collection: "inventions", article: "la ", titre: "batterie seconde vie",
    theme: "L'économie circulaire.",
    description: "Un module de stockage énergétique conçu pour réutiliser des composants récupérés sur d'anciennes batteries.",
    histoire: "En 2038, un programme international imaginaire a lancé une nouvelle génération de batteries réparables. Au lieu de jeter les batteries usagées, leurs composants étaient récupérés et réutilisés. Ce modèle est devenu l'un des symboles de l'économie circulaire.",
    temoignage: "Notre immeuble a passé tout un hiver avec des batteries récupérées. Avant, on les aurait simplement jetées.",
    remarque: "Une batterie faite de morceaux d'anciennes batteries. Rien ne se perd !",
  },
  "robot-reparateur": {
    numero: 10, collection: "inventions", article: "le ", titre: "robot réparateur",
    theme: "Réparer plutôt que remplacer.",
    description: "Un petit robot autonome équipé de bras mécaniques et d'outils interchangeables. Il peut diagnostiquer et réparer les petits appareils électroniques.",
    histoire: "En 2042, les premières stations de réparation robotisées ont été installées dans les quartiers. Les habitants pouvaient y déposer un appareil cassé et récupérer un objet réparé plutôt que d'en acheter un neuf. Ce robot est devenu le compagnon des réparateurs humains.",
    temoignage: "J'ai déposé ma vieille radio un matin. Le soir, elle marchait de nouveau, et le robot m'avait même expliqué la panne.",
    remarque: "C'est un peu mon cousin, en plus bricoleur !",
  },
  serre: {
    numero: 11, collection: "inventions", article: "la ", titre: "graine de ville",
    theme: "La végétalisation urbaine.",
    description: "Une capsule écologique contenant des graines, des micro-capteurs et un système de culture miniature destiné à végétaliser les espaces urbains.",
    histoire: "Face aux fortes chaleurs et au manque de végétation dans les grandes villes, des architectes ont imaginé des quartiers capables de se végétaliser progressivement. En 2046, cette capsule symbolise le mouvement des villes vertes. Une seule graine pouvait être le début d'un jardin collectif.",
    temoignage: "On a planté la première capsule au pied de notre immeuble. Trois étés plus tard, toute la rue était à l'ombre.",
    remarque: "Une pousse et une ville entière en hologramme. Approche !",
  },
  lunettes: {
    numero: 12, collection: "inventions", article: "les ", titre: "lunettes connectées",
    theme: "Le monde augmenté.",
    description: "Des lunettes intelligentes capables d'afficher des informations directement dans le champ de vision : traduction, navigation, identification d'objets et communication.",
    histoire: "Dans ce scénario fictif, en 2040, les lunettes connectées sont devenues suffisamment légères pour être utilisées au quotidien. Les voyageurs pouvaient visiter une ville étrangère et voir les traductions apparaître directement devant leurs yeux. Elles ont progressivement remplacé une partie des usages des smartphones.",
    temoignage: "En voyage, je lisais les menus dans ma langue sans sortir mon téléphone. D'ailleurs, je ne l'ai presque plus jamais sorti.",
    remarque: "Des lunettes qui traduisent tout ce que tu regardes !",
  },
  "ecran-climat": {
    numero: 13, collection: "inventions", article: "la ", titre: "carte météo vivante",
    theme: "Prévoir pour mieux protéger.",
    description: "Un écran holographique représentant la planète et ses conditions climatiques. Il permet de visualiser les risques météorologiques et les évolutions environnementales.",
    histoire: "Dans ce futur imaginé, en 2043, plusieurs villes ont adopté des systèmes de simulation climatique permettant de mieux anticiper les fortes chaleurs, les inondations et les sécheresses. Cette carte est devenue un outil essentiel pour les urbanistes et les habitants.",
    temoignage: "Quand la carte est passée au rouge, toute la ville a ouvert ses îlots de fraîcheur. Personne n'a été pris par surprise.",
    remarque: "+1,8 °C… Cette carte aidait les villes à se préparer.",
  },
  "casque-neuronal": {
    numero: 14, collection: "inventions", article: "le ", titre: "casque mémoire",
    theme: "La mémoire numérique de l'humanité.",
    description: "Un casque immersif permettant de consulter des archives numériques reconstituées : anciens quartiers, événements historiques, témoignages et expériences culturelles.",
    histoire: "En 2045, le musée a lancé un programme de conservation des souvenirs numériques. Grâce à ce casque, les visiteurs peuvent découvrir une reconstitution d'une journée ordinaire en 2026. Ils peuvent entendre les sons des rues, observer les anciennes villes et écouter les témoignages de personnes ayant vécu cette époque.",
    temoignage: "J'ai entendu les klaxons et les terrasses bondées de 2026. C'était bruyant, pressé… et étrangement vivant.",
    remarque: "Ce casque te fait revivre une journée de 2026 !",
  },
  satellite: {
    numero: 15, collection: "speciale", article: "le ", titre: "satellite de première génération",
    theme: "L'exploration et la responsabilité spatiale.",
    description: "Un satellite artificiel équipé de panneaux solaires, d'antennes et de capteurs. Il symbolise notre capacité à observer la Terre, communiquer et explorer l'espace.",
    histoire: "En 2026, les satellites étaient déjà indispensables aux télécommunications, à la navigation et à l'observation de notre planète. Mais leur multiplication a posé de nouveaux défis concernant les débris spatiaux. En 2046, ce modèle est conservé dans le musée pour rappeler les débuts d'une nouvelle responsabilité humaine : protéger aussi l'environnement spatial.",
    temoignage: "Mon grand-père suivait ces satellites la nuit, depuis son jardin. Il disait qu'un jour, il faudrait aussi nettoyer le ciel.",
    remarque: "Lève les yeux ! Ce satellite a fait des milliers de tours de la Terre.",
  },
}

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1)

/** Fiche affichée et racontée par Bip : le cartel du musée. */
function creerFiche(id, piece) {
  const collection = COLLECTIONS[piece.collection]
  const numero = `N° ${String(piece.numero).padStart(3, "0")}`
  const titreComplet = majuscule(`${piece.article}${piece.titre}`)
  return {
    id,
    titre: majuscule(piece.titre),
    article: piece.article,
    categorie: `${numero} · ${collection.epoque}`,
    remarque: piece.remarque,
    texte: `${piece.description} ${piece.histoire}`,
    cartel: {
      numero,
      titre: titreComplet,
      collection: `Collection ${collection.numero} · ${collection.nom}`,
      couleur: collection.couleur,
      epoque: collection.epoque,
      theme: piece.theme,
      description: piece.description,
      histoire: piece.histoire,
      temoignage: piece.temoignage,
      source: `Témoignage fictif d'${collection.temoin}.`,
    },
  }
}

export const QUOTIDIEN = Object.fromEntries(Object.entries(PIECES).map(([id, piece]) => [id, creerFiche(id, piece)]))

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
        ECRANS_CREES.add(m)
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
/** Géométries fusionnées, calculées une seule fois par modèle et par matériau (pendant une visite du musée). */
const FUSIONS = new Map()
/** Matériaux d'écran (texture canvas propre à chaque objet) et copies de matériaux animés. */
const ECRANS_CREES = new Set()
const COPIES_MATERIAUX = new Set()

/**
 * Libère tout ce que les objets du quotidien ont créé (le musée est quitté). Les objets sont des copies
 * « partagées » du modèle, ignorées par la libération automatique : sans cela, chaque visite laissait
 * en mémoire GPU ses géométries fusionnées et ses textures d'écran.
 */
export function libererQuotidien() {
  for (const parId of FUSIONS.values()) for (const geometrie of parId.values()) geometrie.dispose()
  FUSIONS.clear()
  for (const m of ECRANS_CREES) libererMateriau(m)
  ECRANS_CREES.clear()
  // Copies : leurs textures appartiennent au modèle d'origine (libérées avec lui)
  for (const m of COPIES_MATERIAUX) m.dispose()
  COPIES_MATERIAUX.clear()
}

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
      COPIES_MATERIAUX.add(o.material)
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
