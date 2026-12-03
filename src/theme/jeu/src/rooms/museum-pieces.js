import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

/**
 * ⚠️ OBJETS PROVISOIRES du musée, en attendant les modèles GLB (Blender / Poly Pizza).
 * Chaque fonction retourne { objet, animer } ; l'objet repose sur y = 0 (dessus du socle).
 */
export function exposerProvisoire(id) {
  const fabrique = FABRIQUES[id]
  return fabrique ? fabrique() : { objet: new THREE.Group(), animer: () => {} }
}

const FABRIQUES = {
  statue() {
    const objet = new THREE.Group()
    const noeud = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.32, 0.1, 128, 16, 2, 3),
      new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.25, clearcoat: 1 }),
    )
    noeud.position.y = 0.75
    noeud.castShadow = true
    const pied = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.12, 0.3, 12),
      new THREE.MeshStandardMaterial({ color: "#ffd36e", metalness: 0.9, roughness: 0.3 }),
    )
    pied.position.y = 0.15
    objet.add(noeud, pied)
    return {
      objet,
      animer: (dt, t) => {
        noeud.rotation.y += dt * 0.5
        noeud.position.y = 0.75 + Math.sin(t * 1.2) * 0.04
      },
    }
  },

  planete() {
    const objet = new THREE.Group()
    const canvas = document.createElement("canvas")
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext("2d")
    const bandes = ["#7fd6c8", "#a5e3b0", "#f5d98b", "#7fc4e6", "#9fdcc9", "#f0b8a0"]
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = bandes[i % bandes.length]
      ctx.fillRect(0, i * 8, 256, 8 + Math.sin(i) * 3)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const planete = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 24), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 }))
    planete.position.y = 0.9
    planete.castShadow = true
    const anneau = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.78, 64),
      new THREE.MeshStandardMaterial({ color: "#ffd9a8", roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    )
    anneau.rotation.x = Math.PI / 2.4
    anneau.position.y = 0.9
    const lune = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshStandardMaterial({ color: "#e8e4ff", roughness: 0.8 }))
    objet.add(planete, anneau, lune)
    return {
      objet,
      animer: (dt, t) => {
        planete.rotation.y += dt * 0.4
        const a = (t / 8) * Math.PI * 2
        lune.position.set(Math.cos(a) * 0.95, 0.9 + Math.sin(a * 2) * 0.1, Math.sin(a) * 0.95)
      },
    }
  },

  "vieux-robot"() {
    const objet = new THREE.Group()
    const rouille = new THREE.MeshStandardMaterial({ color: "#b07a4f", roughness: 0.8, metalness: 0.5, flatShading: true })
    const metal = new THREE.MeshStandardMaterial({ color: "#7d8796", roughness: 0.5, metalness: 0.8 })
    const corps = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.55, 0.36, 2, 0.04), rouille)
    corps.position.y = 0.55
    const tete = new THREE.Group()
    tete.position.y = 0.98
    const crane = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.3, 0.32, 2, 0.04), metal)
    tete.add(crane)
    for (const cote of [-1, 1]) {
      const oeil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: "#222", emissive: "#ffb347", emissiveIntensity: 1.5 }),
      )
      oeil.rotation.x = Math.PI / 2
      oeil.position.set(cote * 0.09, 0.02, 0.17)
      tete.add(oeil)
      const jambe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 10), metal)
      jambe.position.set(cote * 0.13, 0.15, 0)
      const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.4, 10), metal)
      bras.position.set(cote * 0.32, 0.55, 0)
      bras.rotation.z = cote * 0.2
      objet.add(jambe, bras)
    }
    const antenne = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6), metal)
    antenne.position.y = 0.25
    tete.add(antenne)
    objet.add(corps, tete)
    objet.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    return {
      objet,
      animer: (dt, t) => {
        tete.rotation.y = Math.sin(t * 0.7) * 0.6
      },
    }
  },

  cristal() {
    const objet = new THREE.Group()
    const mat = new THREE.MeshPhysicalMaterial({
      color: "#ffc2ec",
      emissive: "#c06bff",
      emissiveIntensity: 0.9,
      roughness: 0.1,
      clearcoat: 1,
      flatShading: true,
    })
    const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat)
    cristal.scale.set(1, 1.7, 1)
    cristal.position.y = 0.9
    cristal.castShadow = true
    const eclats = []
    for (let i = 0; i < 3; i++) {
      const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mat)
      objet.add(e)
      eclats.push(e)
    }
    objet.add(cristal)
    const couleur = new THREE.Color()
    return {
      objet,
      animer: (dt, t) => {
        cristal.rotation.y += dt * 0.8
        cristal.position.y = 0.9 + Math.sin(t * 1.6) * 0.08
        couleur.setHSL(0.78 + Math.sin(t * 0.4) * 0.12, 0.8, 0.55)
        mat.emissive.copy(couleur)
        eclats.forEach((e, i) => {
          const a = t * 1.2 + (i * Math.PI * 2) / 3
          e.position.set(Math.cos(a) * 0.5, 0.9 + Math.sin(t * 2 + i) * 0.15, Math.sin(a) * 0.5)
          e.rotation.y += dt * 2
        })
      },
    }
  },

  fusee() {
    const objet = new THREE.Group()
    const fusee = new THREE.Group()
    const profil = [
      [0, 0],
      [0.16, 0.02],
      [0.2, 0.2],
      [0.2, 0.6],
      [0.15, 0.85],
      [0.06, 1.0],
      [0, 1.05],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const coque = new THREE.Mesh(
      new THREE.LatheGeometry(profil, 32),
      new THREE.MeshPhysicalMaterial({ color: "#fff8f0", roughness: 0.3, clearcoat: 1 }),
    )
    const rouge = new THREE.MeshPhysicalMaterial({ color: "#ff6b5a", roughness: 0.35, clearcoat: 0.8 })
    for (let i = 0; i < 3; i++) {
      const aileron = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.28, 0.2, 2, 0.012), rouge)
      const a = (i * Math.PI * 2) / 3
      aileron.position.set(Math.cos(a) * 0.22, 0.14, Math.sin(a) * 0.22)
      aileron.rotation.y = -a
      fusee.add(aileron)
    }
    const hublot = new THREE.Mesh(
      new THREE.CircleGeometry(0.07, 24),
      new THREE.MeshStandardMaterial({ color: "#1d2a4a", emissive: "#59d6ff", emissiveIntensity: 1.2 }),
    )
    hublot.position.set(0, 0.62, 0.201)
    const flamme = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.3, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb347").multiplyScalar(2.5), transparent: true, opacity: 0.9 }),
    )
    flamme.rotation.x = Math.PI
    flamme.position.y = -0.14
    fusee.add(coque, hublot, flamme)
    fusee.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    flamme.castShadow = false
    objet.add(fusee)
    return {
      objet,
      animer: (dt, t) => {
        fusee.position.y = 0.3 + Math.sin(t * 2) * 0.06
        fusee.rotation.y += dt * 0.3
        flamme.scale.set(1, 0.8 + Math.random() * 0.5, 1)
      },
    }
  },

  tableau() {
    const objet = new THREE.Group()
    const canvas = document.createElement("canvas")
    canvas.width = 256
    canvas.height = 320
    const ctx = canvas.getContext("2d")
    const fond = ctx.createLinearGradient(0, 0, 0, 320)
    fond.addColorStop(0, "#1b2a6b")
    fond.addColorStop(1, "#3a5ab0")
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, 256, 320)
    ctx.lineWidth = 6
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = i % 3 ? "rgba(140,190,255,0.5)" : "rgba(255,230,140,0.6)"
      ctx.beginPath()
      const cx = (i * 53) % 256
      const cy = 40 + ((i * 37) % 160)
      ctx.arc(cx, cy, 10 + (i % 5) * 8, i, i + 2.5)
      ctx.stroke()
    }
    ctx.fillStyle = "#ffe48a"
    for (const [x, y, r] of [
      [190, 60, 22],
      [60, 90, 9],
      [120, 40, 7],
      [220, 150, 8],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = "#13183a"
    ctx.beginPath()
    ctx.moveTo(0, 320)
    ctx.lineTo(0, 250)
    ctx.quadraticCurveTo(80, 210, 140, 240)
    ctx.quadraticCurveTo(200, 270, 256, 230)
    ctx.lineTo(256, 320)
    ctx.fill()
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace

    const cadre = new THREE.Mesh(
      new RoundedBoxGeometry(0.86, 1.06, 0.08, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: "#ffd36e", metalness: 0.85, roughness: 0.3 }),
    )
    cadre.position.y = 0.75
    cadre.castShadow = true
    const toile = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 }))
    toile.position.set(0, 0.75, 0.042)
    const chevalet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: "#7a4a2b", roughness: 0.6 }),
    )
    chevalet.position.y = 0.15
    objet.add(cadre, toile, chevalet)
    return {
      objet,
      animer: (dt, t) => {
        objet.rotation.y = Math.sin(t * 0.4) * 0.25
      },
    }
  },
}
