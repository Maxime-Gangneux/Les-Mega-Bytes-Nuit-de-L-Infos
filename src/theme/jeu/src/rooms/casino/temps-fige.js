import * as THREE from "three"

/**
 * Effets « temps figé » du Casino Chronos : le temps est arrêté, mais il a des hoquets.
 * Pendant un hoquet, le temps avance un court instant puis revient en arrière (boucle temporelle).
 * Tous les effets lisent `temps.decalage` (secondes de temps « réel » écoulées dans la boucle)
 * et `temps.intensite` (0 → 1, force du hoquet).
 */
export class TempsFige {
  constructor({ periode = 7, duree = 1.6, amplitude = 0.7 } = {}) {
    this.periode = periode
    this.duree = duree
    this.amplitude = amplitude
    this.debut = -Infinity
    this.prochain = 2.5
    this.decalage = 0
    this.intensite = 0
    this.surHoquet = new Set()
  }

  /** Force un hoquet temporel immédiat (ex. quand on joue à une machine). */
  declencher() {
    this.forcer = true
  }

  update(temps) {
    if (this.forcer || temps >= this.prochain) {
      this.forcer = false
      if (temps - this.debut > this.duree) {
        this.debut = temps
        for (const fn of this.surHoquet) fn()
      }
      this.prochain = temps + this.periode * (0.7 + Math.random() * 0.6)
    }
    const p = (temps - this.debut) / this.duree
    if (p >= 0 && p < 1) {
      // Avance puis rembobine : sin(πp) monte à 1 et redescend à 0
      this.intensite = Math.sin(Math.PI * p)
      this.decalage = this.intensite * this.amplitude
    } else {
      this.intensite = 0
      this.decalage = 0
    }
    this.phase = p >= 0 && p < 1 ? p : -1
  }
}

/** Sol lumineux : grille néon + ondes concentriques figées. À poser juste au-dessus du sol. */
export function creerSolTemporel(rayon) {
  const materiau = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTemps: { value: 0 },
      uIntensite: { value: 0 },
      uRayon: { value: rayon },
      uGrille: { value: new THREE.Color("#3fd8ff") },
      uOnde: { value: new THREE.Color("#ff3fa4") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTemps, uIntensite, uRayon;
      uniform vec3 uGrille, uOnde;
      varying vec2 vPos;
      float ligne(float x, float epaisseur) {
        float d = abs(fract(x - 0.5) - 0.5) / fwidth(x);
        return 1.0 - min(d / epaisseur, 1.0);
      }
      void main() {
        float r = length(vPos);
        float bord = smoothstep(uRayon, uRayon * 0.55, r);
        float g = max(ligne(vPos.x / 1.5, 1.0), ligne(vPos.y / 1.5, 1.0));
        // Ondes figées : elles ne bougent que pendant un hoquet
        float onde = pow(0.5 + 0.5 * sin(r * 2.2 - uIntensite * 6.0), 18.0);
        float scintille = 0.75 + 0.25 * sin(uTemps * 1.3 + r);
        vec3 c = uGrille * g * 0.35 * scintille + uOnde * onde * (0.25 + uIntensite * 1.2);
        float a = bord * (g * 0.35 + onde * 0.4);
        gl_FragColor = vec4(c * bord, a);
      }
    `,
  })
  const sol = new THREE.Mesh(new THREE.CircleGeometry(rayon, 96), materiau)
  sol.rotation.x = -Math.PI / 2
  sol.renderOrder = 1
  const animer = (temps, tf) => {
    materiau.uniforms.uTemps.value = temps
    materiau.uniforms.uIntensite.value = tf.intensite
  }
  return { objet: sol, animer }
}

/** Texture du cadran de l'horloge holographique, bloquée sur 23:59:59. */
function textureCadran() {
  const taille = 512
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = taille
  const ctx = canvas.getContext("2d")
  const c = taille / 2
  ctx.translate(c, c)
  ctx.strokeStyle = "#7be8ff"
  ctx.fillStyle = "#7be8ff"
  ctx.shadowColor = "#3fd8ff"
  ctx.shadowBlur = 14
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(0, 0, c - 12, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, c - 34, 0, Math.PI * 2)
  ctx.stroke()
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const long = i % 5 === 0
    ctx.lineWidth = long ? 6 : 2
    ctx.beginPath()
    ctx.moveTo(Math.sin(a) * (c - 40), -Math.cos(a) * (c - 40))
    ctx.lineTo(Math.sin(a) * (c - (long ? 72 : 54)), -Math.cos(a) * (c - (long ? 72 : 54)))
    ctx.stroke()
  }
  const chiffres = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
  ctx.font = `800 40px Nunito, "Segoe UI", system-ui, sans-serif`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  chiffres.forEach((t, i) => {
    const a = (i / 12) * Math.PI * 2
    ctx.fillText(t, Math.sin(a) * (c - 108), -Math.cos(a) * (c - 108))
  })
  ctx.fillStyle = "#ff7ac8"
  ctx.shadowColor = "#ff3fa4"
  ctx.font = `800 34px ui-monospace, Menlo, monospace`
  ctx.fillText("23:59:59", 0, 88)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/**
 * Horloge holographique géante : toujours tournée vers la caméra (axe vertical),
 * aiguilles bloquées à 23:59:59 qui tressaillent pendant les hoquets.
 */
export function creerHorloge({ rayon = 2.2 } = {}) {
  const groupe = new THREE.Group()
  const cadran = new THREE.Mesh(
    new THREE.CircleGeometry(rayon, 64),
    new THREE.MeshBasicMaterial({
      map: textureCadran(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  )
  groupe.add(cadran)

  const neon = (couleur, force) =>
    new THREE.MeshStandardMaterial({ color: "#000000", emissive: couleur, emissiveIntensity: force, roughness: 1 })
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(rayon * 1.04, 0.06, 10, 96), neon("#3fd8ff", 3.2))
  groupe.add(anneau)
  const anneau2 = new THREE.Mesh(new THREE.TorusGeometry(rayon * 1.18, 0.025, 6, 96), neon("#ff3fa4", 3))
  groupe.add(anneau2)

  const aiguille = (longueur, largeur, couleur) => {
    const geo = new THREE.BoxGeometry(largeur, longueur, 0.04)
    geo.translate(0, longueur / 2 - 0.12, 0.03)
    return new THREE.Mesh(geo, neon(couleur, 3.5))
  }
  const heures = aiguille(rayon * 0.5, 0.12, "#7be8ff")
  const minutes = aiguille(rayon * 0.75, 0.08, "#7be8ff")
  const secondes = aiguille(rayon * 0.85, 0.03, "#ff7ac8")
  groupe.add(heures, minutes, secondes)

  const cible = new THREE.Vector3()
  const animer = (temps, tf, camera) => {
    // Bloquée à 23:59:59 ; la trotteuse avance puis recule pendant un hoquet
    const s = 59 + tf.decalage * 3 + Math.sin(temps * 40) * 0.15 * tf.intensite
    secondes.rotation.z = -(s / 60) * Math.PI * 2
    minutes.rotation.z = -((59 + s / 60) / 60) * Math.PI * 2
    heures.rotation.z = -((11 + 59 / 60) / 12) * Math.PI * 2
    anneau.rotation.z = temps * 0.05 + tf.decalage
    anneau2.rotation.z = -temps * 0.03
    anneau2.scale.setScalar(1 + tf.intensite * 0.08)
    cadran.material.opacity = 0.75 + Math.sin(temps * 2.1) * 0.08 + (Math.random() < tf.intensite * 0.3 ? -0.5 : 0)
    // Panneau tourné vers la caméra autour de l'axe vertical
    groupe.getWorldPosition(cible)
    groupe.rotation.y = Math.atan2(camera.position.x - cible.x, camera.position.z - cible.z)
  }
  return { objet: groupe, animer }
}

/** Onde temporelle : coquille lumineuse qui s'étend depuis l'horloge pendant un hoquet. */
export function creerOndeTemporelle(couleur = "#7be8ff") {
  const materiau = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uCouleur: { value: new THREE.Color(couleur) }, uOpacite: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vNormale; varying vec3 vVue;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormale = normalize(normalMatrix * normal);
        vVue = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCouleur; uniform float uOpacite;
      varying vec3 vNormale; varying vec3 vVue;
      void main() {
        // clamp : une base négative (arrondis) donnerait NaN, que le bloom étalerait sur tout l'écran
        float f = pow(clamp(1.0 - abs(dot(vNormale, vVue)), 0.0, 1.0), 2.5);
        gl_FragColor = vec4(uCouleur * f * uOpacite * 1.6, f * uOpacite);
      }
    `,
  })
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), materiau)
  sphere.visible = false
  const animer = (tf) => {
    if (tf.phase < 0) {
      sphere.visible = false
      return
    }
    sphere.visible = true
    sphere.scale.setScalar(0.5 + tf.phase * 22)
    materiau.uniforms.uOpacite.value = (1 - tf.phase) * 0.9
  }
  return { objet: sphere, animer }
}

/** Poussière d'étoiles suspendue dans l'air ; elle ne bouge que pendant les hoquets. */
export function creerPoussiere({ nombre = 450, rayon = 13, hauteur = 6 } = {}) {
  const positions = new Float32Array(nombre * 3)
  const vitesses = new Float32Array(nombre * 3)
  const graines = new Float32Array(nombre)
  for (let i = 0; i < nombre; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.sqrt(Math.random()) * rayon
    positions.set([Math.sin(a) * r, 0.2 + Math.random() * hauteur, Math.cos(a) * r], i * 3)
    const v = new THREE.Vector3().randomDirection().multiplyScalar(0.4 + Math.random() * 0.8)
    vitesses.set([v.x, v.y, v.z], i * 3)
    graines[i] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geo.setAttribute("aVitesse", new THREE.BufferAttribute(vitesses, 3))
  geo.setAttribute("aGraine", new THREE.BufferAttribute(graines, 1))
  const materiau = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTemps: { value: 0 }, uDecalage: { value: 0 }, uPixel: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: /* glsl */ `
      attribute vec3 aVitesse; attribute float aGraine;
      uniform float uTemps, uDecalage, uPixel;
      varying float vEclat; varying float vTeinte;
      void main() {
        vec3 p = position + aVitesse * uDecalage;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vEclat = 0.5 + 0.5 * sin(uTemps * (0.6 + aGraine) + aGraine * 50.0);
        vTeinte = aGraine;
        gl_PointSize = (2.0 + aGraine * 3.0) * uPixel * (8.0 / max(-mv.z, 0.5));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vEclat; varying float vTeinte;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vEclat;
        vec3 c = mix(vec3(0.5, 0.9, 1.0), vec3(1.0, 0.5, 0.85), step(0.6, vTeinte));
        gl_FragColor = vec4(c * a * 1.4, a);
      }
    `,
  })
  const points = new THREE.Points(geo, materiau)
  points.frustumCulled = false
  const animer = (temps, tf) => {
    materiau.uniforms.uTemps.value = temps
    materiau.uniforms.uDecalage.value = tf.decalage
  }
  return { objet: points, animer }
}
