import * as THREE from "three"

/**
 * Éléments réutilisables par toutes les salles : portails, panneaux, sols, cônes de lumière.
 * (Primitives autorisées : architecture, effets et interface.)
 */

/** Texture de texte (panneaux, enseignes). */
export function textureTexte(texte, { largeur = 512, hauteur = 128, fond = "#1c1440", couleur = "#ffffff", bord = "#7be0ff", taille = 56 } = {}) {
  const canvas = document.createElement("canvas")
  canvas.width = largeur
  canvas.height = hauteur
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = fond
  ctx.beginPath()
  ctx.roundRect(4, 4, largeur - 8, hauteur - 8, hauteur * 0.3)
  ctx.fill()
  ctx.lineWidth = 6
  ctx.strokeStyle = bord
  ctx.stroke()
  ctx.font = `800 ${taille}px Nunito, "Segoe UI", system-ui, sans-serif`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillStyle = couleur
  ctx.shadowColor = bord
  ctx.shadowBlur = 12
  ctx.fillText(texte, largeur / 2, hauteur / 2 + 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** Panneau texte lumineux. */
export function creerPanneau(texte, options = {}) {
  const { largeur = 2.4, couleurBord = "#7be0ff" } = options
  const texture = textureTexte(texte, { bord: couleurBord, ...options.texture })
  const panneau = new THREE.Mesh(
    new THREE.PlaneGeometry(largeur, largeur / 4),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }),
  )
  panneau.material.color.setScalar(0.95)
  return panneau
}

/** Sol en parquet généré dans un canvas. */
export function textureParquet({ claire = "#d9a46c", foncee = "#a8703f" } = {}) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext("2d")
  const lames = 8
  const h = 512 / lames
  const a = new THREE.Color(claire)
  const b = new THREE.Color(foncee)
  for (let i = 0; i < lames; i++) {
    let x = -((i * 173) % 256)
    while (x < 512) {
      const longueur = 160 + ((i * 31 + x) % 5) * 40
      const c = a.clone().lerp(b, 0.25 + 0.5 * Math.abs(Math.sin(i * 12.9 + x * 0.07)))
      ctx.fillStyle = `#${c.getHexString()}`
      ctx.fillRect(x, i * h, longueur, h)
      // veines du bois
      ctx.strokeStyle = "rgba(80,40,10,0.08)"
      ctx.lineWidth = 2
      for (let v = 0; v < 4; v++) {
        ctx.beginPath()
        const y = i * h + 8 + v * (h / 4)
        ctx.moveTo(x, y)
        ctx.bezierCurveTo(x + longueur * 0.3, y + 4, x + longueur * 0.6, y - 4, x + longueur, y)
        ctx.stroke()
      }
      ctx.fillStyle = "rgba(40,20,5,0.35)"
      ctx.fillRect(x, i * h, 2, h)
      x += longueur
    }
    ctx.fillStyle = "rgba(40,20,5,0.4)"
    ctx.fillRect(0, i * h, 512, 2)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

/** Matériau d'un disque de portail tourbillonnant. */
function materiauPortail(couleur) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTemps: { value: 0 }, uCouleur: { value: new THREE.Color(couleur) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTemps; uniform vec3 uCouleur; varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float a = atan(p.y, p.x);
        float spirale = sin(a * 3.0 + r * 10.0 - uTemps * 3.0) * 0.5 + 0.5;
        float coeur = smoothstep(1.0, 0.0, r);
        vec3 c = mix(uCouleur * 0.6, vec3(1.0), pow(coeur, 3.0) * 0.6) * (0.6 + spirale * 0.8);
        float alpha = smoothstep(1.0, 0.85, r) * (0.55 + 0.35 * spirale);
        gl_FragColor = vec4(c * 1.6, alpha);
      }
    `,
  })
}

/**
 * Portail lumineux avec panneau. Retourne l'objet 3D et sa fonction d'animation.
 * Le portail regarde vers +Z local.
 */
export function creerPortail({ texte, couleur = "#7be0ff", lumiere = true, panneau: avecPanneau = true }) {
  const groupe = new THREE.Group()
  const anneauMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: couleur,
    emissiveIntensity: 2.4,
    roughness: 0.3,
  })
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 16, 64), anneauMat)
  anneau.position.y = 1.55
  groupe.add(anneau)

  const disque = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), materiauPortail(couleur))
  disque.position.y = 1.55
  groupe.add(disque)

  const socle = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.6, 0.16, 48),
    new THREE.MeshStandardMaterial({ color: "#2a2148", roughness: 0.4, metalness: 0.4, emissive: couleur, emissiveIntensity: 0.25 }),
  )
  socle.position.y = 0.08
  socle.receiveShadow = true
  groupe.add(socle)

  // Sans panneau quand le décor indique déjà la destination (ex. arches du musée)
  if (avecPanneau) {
    const panneau = creerPanneau(texte, { couleurBord: couleur, largeur: 2.6 })
    panneau.position.set(0, 3.35, 0.05)
    groupe.add(panneau)
  }

  if (lumiere) {
    const point = new THREE.PointLight(couleur, 6, 7, 1.6)
    point.position.set(0, 1.6, 0.8)
    groupe.add(point)
  }

  const animer = (dt, temps) => {
    disque.material.uniforms.uTemps.value = temps
    anneau.rotation.z = Math.sin(temps * 0.8) * 0.05
    anneauMat.emissiveIntensity = 2.2 + Math.sin(temps * 3) * 0.4
  }
  return { objet: groupe, animer }
}

/** Faux cône de lumière (spot) très léger : utilisé quand les vrais spots sont désactivés. */
export function creerConeLumiere({ hauteur = 4, rayon = 1, couleur = "#fff3d6", opacite = 0.16 } = {}) {
  const geo = new THREE.ConeGeometry(rayon, hauteur, 32, 1, true)
  geo.translate(0, -hauteur / 2, 0)
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uCouleur: { value: new THREE.Color(couleur) }, uOpacite: { value: opacite }, uHauteur: { value: hauteur } },
    vertexShader: /* glsl */ `
      varying float vH; varying vec3 vNormale; varying vec3 vVue;
      uniform float uHauteur;
      void main() {
        vH = -position.y / uHauteur;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormale = normalize(normalMatrix * normal);
        vVue = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCouleur; uniform float uOpacite; varying float vH; varying vec3 vNormale; varying vec3 vVue;
      void main() {
        float bord = pow(abs(dot(vNormale, vVue)), 1.5);
        float a = uOpacite * bord * (1.0 - vH * 0.85);
        gl_FragColor = vec4(uCouleur * a, a);
      }
    `,
  })
  return new THREE.Mesh(geo, mat)
}
