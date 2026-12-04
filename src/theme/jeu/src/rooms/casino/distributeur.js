import * as THREE from "three"

import { creerSurface, dessinerDessusJeton, JETONS } from "./coffre.js"
import { CAPITAL_DEPART, NB_TRADES, PLAFOND } from "./trading.js"

/**
 * Habillage d'un distributeur (« ATM_01 », « ATM_03 ») : l'interface du Cours du Temps dessinée sur son écran
 * (courbe de trading, boutons), et les jetons qui flottent dans l'air une fois le retrait fait.
 *
 * La session (Distributeur.js) pousse l'état dans `habillage.ui` ; l'habillage dessine et ne décide de rien.
 * Les hoquets du casino ne font que trembler l'affichage (graphique seulement).
 */

const CYAN = "#7df3ff"
const OR = "#ffd36e"
const ROSE = "#ff3fa4"
const VERT = "#6dffa8"
const FOND = "#070318"

/**
 * Mesure l'écran du modèle posé, dans le repère du modèle : centre, taille, inclinaison.
 * La zone qui émet de la lumière (matériau « Emission ») est plus petite que la vitre de l'écran : l'interface doit
 * couvrir la vitre. On la trouve parmi les sommets du corps du distributeur dont la normale est celle de l'écran et
 * qui sont juste devant la zone lumineuse (entre 5 mm et 3 cm) : leur rectangle est la vitre. À défaut, on garde la
 * zone lumineuse.
 */
function mesurerEcran(modele) {
  modele.updateWorldMatrix(true, true)
  let ecran = null
  modele.traverse((o) => {
    if (o.isMesh && [].concat(o.material).some((m) => m.name === "Emission")) ecran = o
  })
  if (!ecran) throw new Error("Écran du distributeur introuvable (matériau Emission)")
  const inverse = new THREE.Matrix4().copy(modele.matrixWorld).invert()
  const versModele = new THREE.Matrix4().multiplyMatrices(inverse, ecran.matrixWorld)
  const positions = ecran.geometry.attributes.position
  const v = new THREE.Vector3()
  const boite = new THREE.Box3()
  for (let i = 0; i < positions.count; i++) boite.expandByPoint(v.fromBufferAttribute(positions, i).applyMatrix4(versModele))
  const dy = boite.max.y - boite.min.y
  const dz = boite.max.z - boite.min.z
  const inclinaison = Math.atan2(dz, dy)
  const centreLumiere = boite.getCenter(new THREE.Vector3())
  const normale = new THREE.Vector3(0, Math.sin(inclinaison), Math.cos(inclinaison))
  const haut = new THREE.Vector3(0, Math.cos(inclinaison), -Math.sin(inclinaison))
  const lateral = new THREE.Vector3(1, 0, 0)

  // Vitre : sommets du corps, normale parallèle à l'écran, légèrement en avant de la zone lumineuse
  let uMin = Infinity
  let uMax = -Infinity
  let vMin = Infinity
  let vMax = -Infinity
  let profondeur = 0
  let nb = 0
  const rel = new THREE.Vector3()
  const n = new THREE.Vector3()
  modele.traverse((o) => {
    if (!o.isMesh || o === ecran || !o.geometry.attributes.normal) return
    const m = new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld)
    const pos = o.geometry.attributes.position
    const nor = o.geometry.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      n.fromBufferAttribute(nor, i).transformDirection(m)
      if (n.dot(normale) < 0.97) continue
      rel.fromBufferAttribute(pos, i).applyMatrix4(m).sub(centreLumiere)
      const d = rel.dot(normale)
      if (d < 0.005 || d > 0.03) continue
      const lu = rel.dot(lateral)
      const lv = rel.dot(haut)
      if (Math.abs(lu) > 0.45 || Math.abs(lv) > 0.4) continue
      uMin = Math.min(uMin, lu)
      uMax = Math.max(uMax, lu)
      vMin = Math.min(vMin, lv)
      vMax = Math.max(vMax, lv)
      profondeur += d
      nb++
    }
  })
  if (nb >= 4 && uMax - uMin > 0.05 && vMax - vMin > 0.05) {
    // Pièces du modèle parallèles à l'écran mais EN SAILLIE devant la vitre (lecteur de carte, plaque…) : elles
    // cacheraient le bas de l'interface. L'interface se place juste devant la plus avancée.
    let saillie = profondeur / nb
    modele.traverse((o) => {
      if (!o.isMesh || o === ecran || !o.geometry.attributes.normal) return
      const m = new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld)
      const pos = o.geometry.attributes.position
      const nor = o.geometry.attributes.normal
      for (let i = 0; i < pos.count; i++) {
        n.fromBufferAttribute(nor, i).transformDirection(m)
        if (n.dot(normale) < 0.97) continue
        rel.fromBufferAttribute(pos, i).applyMatrix4(m).sub(centreLumiere)
        const d = rel.dot(normale)
        if (d <= 0.03 || d > 0.09) continue
        const lu = rel.dot(lateral)
        const lv = rel.dot(haut)
        if (lu >= uMin && lu <= uMax && lv >= vMin && lv <= vMax) saillie = Math.max(saillie, d + 0.002)
      }
    })
    const centre = centreLumiere
      .clone()
      .addScaledVector(normale, saillie)
      .addScaledVector(lateral, (uMin + uMax) / 2)
      .addScaledVector(haut, (vMin + vMax) / 2)
    return { centre, largeur: uMax - uMin, hauteur: vMax - vMin, inclinaison }
  }
  return { centre: centreLumiere, largeur: boite.max.x - boite.min.x, hauteur: Math.hypot(dy, dz), inclinaison }
}

// ---------- Mise en page de l'interface ----------

function mettreEnPage(W, H) {
  const large = W / H >= 1.6
  const m = Math.round(W * 0.03)
  if (large) {
    const entete = { x: m, y: m, w: W - 2 * m, h: H * 0.17 }
    const haut = entete.y + entete.h + m * 0.5
    const graphe = { x: m, y: haut, w: W * 0.6, h: H - haut - m }
    const panneau = { x: graphe.x + graphe.w + m, y: haut, w: W - (graphe.x + graphe.w + m) - m, h: graphe.h }
    return {
      large,
      m,
      entete,
      graphe,
      info: { x: panneau.x, y: panneau.y, w: panneau.w, h: panneau.h * 0.42 },
      boutons: { x: panneau.x, y: panneau.y + panneau.h * 0.46, w: panneau.w, h: panneau.h * 0.54, vertical: true },
    }
  }
  const entete = { x: m, y: m, w: W - 2 * m, h: H * 0.085 }
  const graphe = { x: m, y: entete.y + entete.h + m * 0.5, w: W - 2 * m, h: H * 0.46 }
  const info = { x: m, y: graphe.y + graphe.h + m * 0.4, w: W - 2 * m, h: H * 0.13 }
  const yb = info.y + info.h + m * 0.4
  return { large, m, entete, graphe, info, boutons: { x: m, y: yb, w: W - 2 * m, h: H - yb - m, vertical: false } }
}

function rectArrondi(c, r, rayon) {
  c.beginPath()
  c.roundRect(r.x, r.y, r.w, r.h, rayon)
}

/** Écrit un texte ; avec `largeurMax`, la police rétrécit pour qu'il tienne (jamais de texte qui déborde sur un autre). */
function ecrire(c, texte, x, y, taille, couleur, align = "left", poids = "bold", largeurMax = Infinity) {
  c.fillStyle = couleur
  c.textAlign = align
  c.textBaseline = "middle"
  let t = Math.round(taille)
  c.font = `${poids} ${t}px monospace`
  if (largeurMax !== Infinity) {
    const largeur = c.measureText(texte).width
    if (largeur > largeurMax && largeur > 0) {
      t = Math.max(8, Math.floor(t * (largeurMax / largeur)))
      c.font = `${poids} ${t}px monospace`
    }
  }
  c.fillText(texte, x, y)
}

/** Boutons selon l'étape (identifiant, libellé, couleur). */
function boutonsPour(ui) {
  switch (ui.phase) {
    case "intro":
      return [{ id: "ouvrir", libelle: "OUVRIR LA POSITION", couleur: CYAN }]
    case "trade":
      return [{ id: "prendre", libelle: "PRENDRE", couleur: OR }]
    case "choix":
      return [
        { id: "retirer", libelle: "RETIRER", couleur: VERT },
        { id: "remiser", libelle: `REMISER  (trade ${ui.k + 1}/${NB_TRADES})`, couleur: ROSE, actif: ui.peutRemiser },
      ]
    case "retrait":
      return ui.restants > 0 ? [{ id: "toutPrendre", libelle: "TOUT PRENDRE", couleur: OR }] : []
    default:
      return []
  }
}

export function creerHabillageDistributeur(modele, { nom }) {
  const mesure = mesurerEcran(modele)
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const normaleLocale = new THREE.Vector3(0, Math.sin(mesure.inclinaison), Math.cos(mesure.inclinaison))
  const hautLocal = new THREE.Vector3(0, Math.cos(mesure.inclinaison), -Math.sin(mesure.inclinaison))
  const lateralLocal = new THREE.Vector3(1, 0, 0)

  // Écran superposé à celui du modèle, juste devant
  const W = 1024
  const H = Math.round(W * (mesure.hauteur / mesure.largeur))
  const surface = creerSurface(W, H)
  const plan = new THREE.Mesh(
    new THREE.PlaneGeometry(mesure.largeur * 0.96, mesure.hauteur * 0.96),
    new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false })
  )
  plan.rotation.x = -mesure.inclinaison
  plan.position.copy(mesure.centre).addScaledVector(normaleLocale, 0.004)
  modele.add(plan)
  const mise = mettreEnPage(W, H)

  const lumiere = new THREE.PointLight(CYAN, 0.35, 1.6, 1.8)
  lumiere.position.copy(mesure.centre).addScaledVector(normaleLocale, 0.25)
  modele.add(lumiere)

  // ---------- Jetons qui flottent ----------
  const groupeJetons = new THREE.Group()
  modele.add(groupeJetons)
  const textures = []
  const geometrie = new THREE.CylinderGeometry(1, 1, 0.22, 28) // rayon 1 : la taille vient de l'échelle
  const types = JETONS.map((def) => {
    const dessus = dessinerDessusJeton(def.valeur, def.fond, def.bord)
    textures.push(dessus.texture)
    const flanc = new THREE.MeshStandardMaterial({ color: def.fond, roughness: 0.4, emissive: def.fond, emissiveIntensity: 0.25 })
    const face = new THREE.MeshStandardMaterial({ map: dessus.texture, roughness: 0.4, emissive: "#ffffff", emissiveMap: dessus.texture, emissiveIntensity: 0.3 })
    const maillage = new THREE.InstancedMesh(geometrie, [flanc, face, face], 48)
    maillage.frustumCulled = false
    maillage.count = 0
    groupeJetons.add(maillage)
    return { valeur: def.valeur, maillage, materiaux: [flanc, face], jetons: [] }
  })
  /** @type {{ valeur: number, type: object, base: THREE.Vector3, p: THREE.Vector3, phase: number, etat: string, t: number, depart: THREE.Vector3, cible: THREE.Vector3, echelle: number }[]} */
  let jetons = []
  let rayonJeton = 0.03
  let survolJeton = -1
  const q1 = new THREE.Quaternion()
  const q2 = new THREE.Quaternion()
  const matrice = new THREE.Matrix4()
  const echelleV = new THREE.Vector3()
  const alignement = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normaleLocale)

  const habillage = {
    ui: {
      phase: "intro",
      k: 1,
      capital: CAPITAL_DEPART,
      t: 0,
      m: 1,
      valeur: CAPITAL_DEPART,
      valeurPrise: 0,
      duree: 20,
      barriere: 0.3,
      tendance: 0,
      krach: false,
      cloture: false,
      peutRemiser: false,
      gain: 0,
      restants: 0,
      points: [],
      graine: 0,
      survol: null,
    },
    plan,
    prochainDessin: 0,
    /** Boutons actuels, avec leur rectangle (pixels du canvas). */
    boutons: [],
  }

  /** Centre, normale et haut de l'écran dans le monde, et sa taille (cadrage de la caméra). */
  habillage.repereMonde = (centre, normale, haut) => {
    modele.updateWorldMatrix(true, false)
    centre.copy(mesure.centre).applyMatrix4(modele.matrixWorld)
    normale.copy(normaleLocale).transformDirection(modele.matrixWorld)
    haut.copy(hautLocal).transformDirection(modele.matrixWorld)
    return { largeur: mesure.largeur, hauteur: mesure.hauteur }
  }

  /** Bouton sous le pointeur (lancer de rayon sur l'écran superposé), ou null. */
  habillage.boutonSous = (raycaster) => {
    const touche = raycaster.intersectObject(plan, false)[0]
    if (!touche?.uv) return null
    const x = touche.uv.x * W
    const y = (1 - touche.uv.y) * H
    return habillage.boutons.find((b) => b.actif !== false && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null
  }

  // ---------- Jetons flottants ----------

  /** @param {number[]} valeurs jetons à faire flotter @param {number} distance distance de la caméra à l'écran */
  habillage.faireFlotter = (valeurs, distance) => {
    rayonJeton = Math.max(0.018, 0.034 * (distance / 0.9))
    const avance = distance * 0.4
    const pas = distance * 0.115
    jetons = valeurs.slice(0, 40).map((valeur, i) => {
      // Spirale autour du centre de l'écran, dans un plan devant lui
      const a = i * 2.399963
      const r = pas * Math.sqrt(i + 0.6)
      const base = mesure.centre
        .clone()
        .addScaledVector(normaleLocale, avance)
        .addScaledVector(lateralLocal, Math.cos(a) * r * 1.15)
        .addScaledVector(hautLocal, Math.sin(a) * r * 0.85)
      const type = types.find((t) => t.valeur === valeur) ?? types[0]
      return { valeur, type, base, p: base.clone(), phase: Math.random() * 6.28, etat: "flotte", t: 0, depart: base.clone(), cible: base.clone(), echelle: 0 }
    })
    for (const t of types) t.jetons = jetons.filter((j) => j.type === t)
    for (const t of types) t.maillage.count = t.jetons.length
    habillage.ui.restants = jetons.length
  }

  /** Jeton le plus proche du pointeur (en pixels), ou null. */
  habillage.trouverJeton = (camera, x, y, largeurPx, hauteurPx) => {
    let meilleur = null
    let dmin = Infinity
    const v = new THREE.Vector3()
    for (const j of jetons) {
      if (j.etat !== "flotte") continue
      v.copy(j.p)
      modele.localToWorld(v).project(camera)
      if (v.z > 1) continue
      const px = (v.x * 0.5 + 0.5) * largeurPx
      const py = (-v.y * 0.5 + 0.5) * hauteurPx
      const d = Math.hypot(px - x, py - y)
      if (d < dmin) {
        dmin = d
        meilleur = j
      }
    }
    // Rayon de saisie : la taille du jeton à l'écran, avec de la marge
    return meilleur && dmin < Math.max(34, hauteurPx * 0.05) ? meilleur : null
  }

  habillage.survolerJeton = (j) => {
    survolJeton = j ? jetons.indexOf(j) : -1
  }

  /** Fait voler un jeton vers la caméra ; l'appelant crédite sa valeur. */
  habillage.prendreJeton = (j, cibleMonde) => {
    if (j.etat !== "flotte") return false
    j.etat = "vole"
    j.t = 0
    j.depart.copy(j.p)
    j.cible.copy(cibleMonde)
    modele.worldToLocal(j.cible)
    return true
  }

  habillage.jetonsRestants = () => jetons.filter((j) => j.etat === "flotte")

  habillage.viderJetons = () => {
    jetons = []
    for (const t of types) {
      t.jetons = []
      t.maillage.count = 0
    }
    habillage.ui.restants = 0
  }

  // ---------- Dessin de l'interface ----------

  function dessinerGraphe(c, g, ui, glitch) {
    c.save()
    rectArrondi(c, g, 14)
    c.fillStyle = "rgba(10,6,34,0.9)"
    c.fill()
    c.strokeStyle = "rgba(125,243,255,0.35)"
    c.lineWidth = 2
    c.stroke()
    c.clip()

    // Axe du temps : toute la durée du trade ; axe du prix : s'adapte au marché, et montre le seuil de liquidation
    const pts = ui.points
    const pHaut = Math.max(1.5, ...pts.map((p) => p.p)) * 1.1
    const pBas = Math.min(ui.barriere * 0.85, ...pts.map((p) => p.p) , 0.95) * 0.95
    const X = (t) => g.x + 16 + (t / ui.duree) * (g.w - 32)
    const Y = (p) => g.y + g.h - 16 - ((p - pBas) / (pHaut - pBas)) * (g.h - 32)

    // Grille
    c.strokeStyle = "rgba(125,243,255,0.1)"
    c.lineWidth = 1
    for (let i = 0; i <= 6; i++) {
      const y = g.y + 16 + (i / 6) * (g.h - 32)
      c.beginPath()
      c.moveTo(g.x + 8, y)
      c.lineTo(g.x + g.w - 8, y)
      c.stroke()
    }
    for (let i = 0; i <= 8; i++) {
      const x = g.x + 16 + (i / 8) * (g.w - 32)
      c.beginPath()
      c.moveTo(x, g.y + 8)
      c.lineTo(x, g.y + g.h - 8)
      c.stroke()
    }
    // Prix de départ (×1,00) et seuil de liquidation
    c.setLineDash([8, 8])
    c.lineWidth = 2
    c.strokeStyle = "rgba(255,255,255,0.3)"
    c.beginPath()
    c.moveTo(g.x + 8, Y(1))
    c.lineTo(g.x + g.w - 8, Y(1))
    c.stroke()
    c.strokeStyle = "rgba(255,63,164,0.6)"
    c.beginPath()
    c.moveTo(g.x + 8, Y(ui.barriere))
    c.lineTo(g.x + g.w - 8, Y(ui.barriere))
    c.stroke()
    c.setLineDash([])
    ecrire(c, "LIQUIDATION", g.x + 14, Y(ui.barriere) - g.h * 0.035, g.h * 0.045, "rgba(255,63,164,0.85)", "left", "normal")

    if (pts.length > 1) {
      const dernier = pts[pts.length - 1]
      const hausse = dernier.p >= 1
      const couleur = ui.krach ? ROSE : hausse ? VERT : ROSE
      const trembler = glitch > 0.05 && !reduit ? glitch * 4 : 0
      const trace = (dx, couleurTrace, largeur) => {
        c.beginPath()
        pts.forEach((pt, i) => {
          const x = X(pt.t) + dx
          const y = Y(pt.p) + (trembler ? (Math.random() - 0.5) * trembler : 0)
          if (i === 0) c.moveTo(x, y)
          else c.lineTo(x, y)
        })
        c.strokeStyle = couleurTrace
        c.lineWidth = largeur
        c.lineJoin = "round"
        c.stroke()
      }
      // Aire entre la courbe et le prix de départ
      c.beginPath()
      pts.forEach((pt, i) => (i === 0 ? c.moveTo(X(pt.t), Y(pt.p)) : c.lineTo(X(pt.t), Y(pt.p))))
      c.lineTo(X(dernier.t), Y(1))
      c.lineTo(X(pts[0].t), Y(1))
      c.closePath()
      c.fillStyle = hausse && !ui.krach ? "rgba(109,255,168,0.16)" : "rgba(255,63,164,0.16)"
      c.fill()
      // Aberration chromatique pendant un hoquet du casino (graphique seulement)
      if (trembler > 1) {
        trace(-3, "rgba(255,63,164,0.7)", 4)
        trace(3, "rgba(125,243,255,0.7)", 4)
      }
      c.shadowColor = couleur
      c.shadowBlur = 16
      trace(0, couleur, 5)
      c.shadowBlur = 0
      // Pointe de la courbe et étiquette du prix
      if (ui.phase === "trade" && !ui.krach) {
        c.fillStyle = "#fff"
        c.beginPath()
        c.arc(X(dernier.t), Y(dernier.p), 8, 0, Math.PI * 2)
        c.fill()
        ecrire(c, `×${dernier.p.toFixed(2)}`.replace(".", ","), Math.min(X(dernier.t) + 14, g.x + g.w - 110), Math.max(Math.min(Y(dernier.p) - 26, g.y + g.h - 30), g.y + 70), g.h * 0.09, "#fff")
      }
    }
    // Chrono du trade : en haut à gauche du graphique, avec sa barre (le gain, lui, est dans le bandeau d'information)
    if (ui.phase === "trade" && !ui.krach) {
      const reste = Math.max(0, ui.duree - ui.t)
      const taille = g.h * 0.06
      ecrire(c, `CLÔTURE  ${Math.ceil(reste)} s`, g.x + 16, g.y + 16 + taille * 0.6, taille, reste < 5 ? ROSE : "rgba(255,255,255,0.8)", "left")
      const barre = { x: g.x + 16, y: g.y + 16 + taille * 1.5, w: Math.min(g.w * 0.35, 260), h: Math.max(5, taille * 0.18) }
      c.fillStyle = "rgba(255,255,255,0.15)"
      c.fillRect(barre.x, barre.y, barre.w, barre.h)
      c.fillStyle = reste < 5 ? ROSE : CYAN
      c.fillRect(barre.x, barre.y, barre.w * (reste / ui.duree), barre.h)
    }
    if (ui.krach) {
      c.fillStyle = "rgba(255,63,164,0.14)"
      c.fillRect(g.x, g.y, g.w, g.h)
      ecrire(c, "LIQUIDATION", g.x + g.w / 2, g.y + g.h / 2, g.h * 0.12, ROSE, "center")
    }
    if (ui.phase === "intro") {
      ecrire(c, "MARCHÉ INSTABLE", g.x + g.w / 2, g.y + g.h * 0.32, g.h * 0.085, CYAN, "center")
      ecrire(c, `${CAPITAL_DEPART} jetons`, g.x + g.w / 2, g.y + g.h * 0.5, g.h * 0.14, OR, "center")
      ecrire(c, "Prends au bon moment", g.x + g.w / 2, g.y + g.h * 0.7, g.h * 0.06, "rgba(255,255,255,0.7)", "center", "normal")
    }
    c.restore()
  }

  function dessinerInfo(c, r, ui) {
    const ligne = (i, etiquette, valeur, couleur = "#fff") => {
      const taille = Math.min(r.h * (mise.large ? 0.14 : 0.3), 34)
      const y = r.y + (i + 0.6) * (r.h / (mise.large ? 4 : 2.1))
      // L'étiquette prend au plus 42 % de la largeur, la valeur le reste : jamais de texte sur un autre
      ecrire(c, etiquette, r.x + 4, y, taille * 0.72, "rgba(255,255,255,0.6)", "left", "normal", r.w * 0.42)
      ecrire(c, valeur, r.x + r.w - 4, y, taille, couleur, "right", "bold", r.w * 0.54)
    }
    const pas = 1
    const fleche = ui.tendance > 0.03 ? "▲" : ui.tendance < -0.03 ? "▼" : "▬"
    if (ui.phase === "intro") {
      ligne(0, "TRADES", `${NB_TRADES} max`)
      if (!mise.large) return
      ligne(1, "PLAFOND", `${PLAFOND}`, OR)
      ligne(2, "RÈGLE", "PRENDRE avant la liquidation", CYAN)
    } else if (ui.phase === "trade") {
      ligne(0, `TRADE ${ui.k}/${NB_TRADES}`, `${fleche} ×${ui.m.toFixed(2)}`.replace(".", ","), ui.m >= 1 ? VERT : ROSE)
      ligne(pas, "POSITION", `${ui.valeur} jetons`, CYAN)
      if (mise.large) {
        ligne(2, "MISE", `${ui.capital}`)
        ligne(3, "LIQUIDÉ SOUS", `×${ui.barriere.toFixed(2)}`.replace(".", ","), ROSE)
      }
    } else if (ui.phase === "choix") {
      ligne(0, ui.cloture ? "CLÔTURE AUTO" : "ENCAISSÉ", `${ui.valeurPrise}`, VERT)
      ligne(pas, "À RETIRER", `${ui.valeurPrise >= PLAFOND ? PLAFOND : ui.valeurPrise}`, OR)
    } else if (ui.phase === "retrait") {
      ligne(0, ui.krach ? "LIQUIDÉ" : "RETRAIT", `${ui.gain} jetons`, ui.krach ? ROSE : VERT)
      ligne(pas, "À RAMASSER", `${ui.restants}`, OR)
    } else if (ui.phase === "termine") {
      ligne(0, "TOTAL", `${ui.gain} jetons`, VERT)
    }
  }

  function dessinerBoutons(c, zone, boutons, ui) {
    habillage.boutons = []
    if (!boutons.length) return
    const n = boutons.length
    const gap = mise.m * 0.5
    boutons.forEach((b, i) => {
      const r = zone.vertical
        ? { x: zone.x, y: zone.y + i * (zone.h / n), w: zone.w, h: zone.h / n - gap }
        : { x: zone.x + i * (zone.w / n), y: zone.y, w: zone.w / n - gap, h: zone.h }
      const actif = b.actif !== false
      const survol = actif && ui.survol === b.id
      habillage.boutons.push({ id: b.id, actif, ...r })
      rectArrondi(c, r, 18)
      c.fillStyle = !actif ? "rgba(255,255,255,0.05)" : survol ? b.couleur : "rgba(10,6,34,0.92)"
      c.fill()
      c.lineWidth = 4
      c.strokeStyle = actif ? b.couleur : "rgba(255,255,255,0.25)"
      c.shadowColor = b.couleur
      c.shadowBlur = survol ? 22 : actif ? 10 : 0
      c.stroke()
      c.shadowBlur = 0
      const taille = Math.min(r.h * 0.34, r.w / (b.libelle.length * 0.62), 40)
      ecrire(c, b.libelle, r.x + r.w / 2, r.y + r.h / 2, taille, !actif ? "rgba(255,255,255,0.35)" : survol ? FOND : b.couleur, "center", "bold", r.w - 24)
    })
  }

  /** Bouton « Quitter » en haut à droite, comme sur les machines à sous : toujours là, sur tous les écrans. */
  function dessinerQuitter(c, ui) {
    const e = mise.entete
    const w = Math.min(e.w * 0.3, 300)
    const h = e.h * 0.86
    const r = { x: e.x + e.w - w, y: e.y + (e.h - h) / 2, w, h }
    const survol = ui.survol === "quitter"
    habillage.boutons.push({ id: "quitter", actif: true, ...r })
    rectArrondi(c, r, 14)
    c.fillStyle = survol ? OR : "rgba(10,6,34,0.92)"
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = OR
    c.shadowColor = OR
    c.shadowBlur = survol ? 18 : 6
    c.stroke()
    c.shadowBlur = 0
    ecrire(c, "✕  QUITTER", r.x + r.w / 2, r.y + r.h / 2, Math.min(r.h * 0.42, r.w / 7.5), survol ? FOND : OR, "center", "bold", r.w - 20)
  }

  function dessiner(glitch) {
    const { c } = surface
    const ui = habillage.ui
    const fond = c.createLinearGradient(0, 0, 0, H)
    fond.addColorStop(0, "#1a0b3c")
    fond.addColorStop(1, FOND)
    c.fillStyle = fond
    c.fillRect(0, 0, W, H)
    // Lignes de balayage
    c.fillStyle = "rgba(255,255,255,0.035)"
    for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2)

    // En-tête : nom du distributeur (le bouton Quitter est dessiné à droite, voir dessinerQuitter)
    const e = mise.entete
    ecrire(c, `CHRONOS BANK · ${nom}`, e.x + 6, e.y + e.h * 0.5, e.h * 0.4, CYAN, "left", "bold", e.w - Math.min(e.w * 0.3, 300) - 24)

    dessinerGraphe(c, mise.graphe, ui, glitch)
    dessinerInfo(c, mise.info, ui)
    dessinerBoutons(c, mise.boutons, boutonsPour(ui), ui)
    dessinerQuitter(c, ui)

    // Hoquet du casino : léger décalage de la courbe et balayage clair, DANS le graphique seulement
    // (jamais sur les textes d'information ni les boutons, pour qu'aucun texte ne se superpose à un autre)
    if (glitch > 0.05 && !reduit) {
      const g = mise.graphe
      const hauteurBande = 16
      const bande = g.y + 4 + Math.floor(Math.random() * Math.max(1, g.h - hauteurBande - 8))
      const decalage = (Math.random() - 0.5) * 12 * glitch
      c.drawImage(surface.canvas, g.x + 6, bande, g.w - 12, hauteurBande, g.x + 6 + decalage, bande, g.w - 12, hauteurBande)
      c.fillStyle = `rgba(125,243,255,${0.06 * glitch})`
      c.fillRect(g.x + 6, bande, g.w - 12, 8)
    }
    surface.texture.needsUpdate = true
  }

  /**
   * Appelée à chaque image par la salle.
   * @param {number} dt
   * @param {number} temps temps de la salle
   * @param {{ intensite: number } | undefined} tf hoquets du casino
   * @param {boolean} actif la session est en cours (dessin à 30 images par seconde)
   */
  habillage.animer = (dt, temps, tf, actif) => {
    const glitch = tf?.intensite ?? 0
    habillage.prochainDessin -= dt
    if (habillage.prochainDessin <= 0 && !habillage.casse) {
      habillage.prochainDessin = actif || glitch > 0.02 ? 1 / 30 : 1 / 8
      try {
        dessiner(glitch)
      } catch (erreur) {
        // Une erreur de dessin ne doit jamais arrêter la boucle de la scène : l'écran garde sa dernière image
        habillage.casse = true
        console.warn("Interface du distributeur désactivée :", erreur)
      }
    }
    lumiere.intensity = 0.3 + 0.2 * Math.sin(temps * 1.4)

    // Jetons : flottement, vol vers la caméra, taille de survol
    for (const type of types) {
      for (let i = 0; i < type.jetons.length; i++) {
        const j = type.jetons[i]
        let echelle = 0
        if (j.etat === "flotte") {
          j.t += dt
          j.echelle = Math.min(1, j.echelle + dt * 3) // apparition en grossissant
          j.p.copy(j.base)
          j.p.addScaledVector(hautLocal, Math.sin(temps * 1.5 + j.phase) * rayonJeton * 0.5)
          j.p.addScaledVector(lateralLocal, Math.cos(temps * 1.1 + j.phase) * rayonJeton * 0.3)
          const survole = jetons[survolJeton] === j
          echelle = rayonJeton * j.echelle * (survole ? 1.25 : 1)
        } else if (j.etat === "vole") {
          j.t += dt
          const k = Math.min(1, j.t / 0.45)
          j.p.lerpVectors(j.depart, j.cible, k * k)
          echelle = rayonJeton * (1 - 0.85 * k)
          if (k >= 1) j.etat = "fini"
        }
        // Le jeton présente sa face numérotée au joueur, et tourne lentement sur lui-même
        q1.setFromAxisAngle(normaleLocale, temps * 1.2 + j.phase)
        q2.copy(q1).multiply(alignement)
        echelleV.setScalar(echelle)
        matrice.compose(j.p, q2, echelleV)
        type.maillage.setMatrixAt(i, matrice)
      }
      type.maillage.instanceMatrix.needsUpdate = true
    }
  }

  habillage.liberer = () => {
    surface.texture.dispose()
    plan.geometry.dispose()
    plan.material.dispose()
    geometrie.dispose()
    for (const t of textures) t.dispose()
    for (const t of types) {
      for (const m of t.materiaux) m.dispose()
      t.maillage.dispose()
    }
  }

  dessiner(0)
  return habillage
}

