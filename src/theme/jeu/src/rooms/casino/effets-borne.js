import * as THREE from "three"
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js"

/**
 * Effets visuels des bornes du casino : tout ce qui fait croire que le jeu est DANS la machine.
 *
 * Le jeu (page projetée sous le rendu WebGL, voir Borne.js) est vu à travers un trou de l'écran.
 * Tout ce que l'on dessine ici en WebGL par-dessus ce trou se superpose au jeu, en alpha prémultiplié :
 * la vitre (reflets du vrai décor, reflets des lampes, ombre du cadre, trame d'écran, traces),
 * le halo émis sur le cadre et la lumière réelle que l'écran projette sur la machine et le sol.
 */

// ---------- Vitre de l'écran ----------

const VITRE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vMonde;
  varying vec3 vNormale;
  varying vec3 vTangente;
  void main() {
    vUv = uv;
    vec4 monde = modelMatrix * vec4(position, 1.0);
    vMonde = monde.xyz;
    vNormale = normalize(mat3(modelMatrix) * normal);
    vTangente = normalize(mat3(modelMatrix) * vec3(1.0, 0.0, 0.0));
    gl_Position = projectionMatrix * viewMatrix * monde;
  }
`

const VITRE_FRAGMENT = /* glsl */ `
  #define NB_LUMIERES 4
  uniform samplerCube tReflet;
  uniform float uAvecReflet;
  uniform sampler2D tTraces;
  uniform vec2 uTaille;
  uniform vec3 uTeinte;
  uniform float uFlash;
  uniform float uTemps;
  uniform vec3 uLumPos[NB_LUMIERES];
  uniform vec3 uLumCouleur[NB_LUMIERES];
  varying vec2 vUv;
  varying vec3 vMonde;
  varying vec3 vNormale;
  varying vec3 vTangente;

  void main() {
    vec3 N = normalize(vNormale);
    vec3 V = normalize(cameraPosition - vMonde);
    float cosT = clamp(dot(N, V), 0.0, 1.0);
    // Fresnel du verre : peu de reflet de face, beaucoup en vue rasante
    float fresnel = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
    float traces = texture2D(tTraces, vUv).r;

    vec3 ajout = vec3(0.0);

    // Reflet du vrai casino (capturé depuis la borne), légèrement flou et marqué par les traces de doigts
    if (uAvecReflet > 0.5) {
      vec3 R = reflect(-V, N);
      vec3 env = textureCube(tReflet, R, 2.5 + traces * 2.0).rgb;
      ajout += env * (0.02 + 0.45 * fresnel) * (0.7 + 0.6 * traces);
    }

    // Reflets spéculaires des lampes de la salle : ils glissent quand on bouge
    for (int i = 0; i < NB_LUMIERES; i++) {
      vec3 versLum = uLumPos[i] - vMonde;
      float d = length(versLum);
      vec3 L = versLum / d;
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 220.0) * 2.2 + pow(max(dot(N, H), 0.0), 18.0) * 0.04;
      ajout += uLumCouleur[i] * spec / (1.0 + d * d * 0.15) * (0.6 + 0.8 * traces);
    }

    // Reflet en biais sur le verre, qui suit le point de vue
    float biais = vUv.x * 0.8 + vUv.y * 0.55 + dot(V, normalize(vTangente)) * 0.9;
    ajout += vec3(1.0) * exp(-pow((fract(biais * 0.5 + 0.25) - 0.5) / 0.045, 2.0)) * 0.035;

    // Distance aux bords (mètres) : ombre portée du cadre et liseré de verre
    vec2 bord2 = min(vUv, 1.0 - vUv) * uTaille;
    float bord = min(bord2.x, bord2.y);
    float ombre = (1.0 - smoothstep(0.0, 0.016, bord)) * 0.55;
    ombre += smoothstep(0.9, 1.0, vUv.y) * 0.08; // le rebord du haut fait de l'ombre
    ajout += vec3(1.0) * (1.0 - smoothstep(0.0, 0.0025, bord2.y)) * 0.12 * step(0.5, vUv.y);

    // Trame de l'afficheur (lignes et colonnes), estompée quand elle deviendrait trop fine à l'écran
    vec2 cellules = vUv * uTaille / 0.0024;
    vec2 aa = fwidth(cellules);
    float visible = 1.0 - smoothstep(0.25, 0.6, max(aa.x, aa.y));
    float lignes = pow(abs(sin(cellules.y * 3.14159)), 6.0);
    float colonnes = pow(abs(sin(cellules.x * 3.14159)), 8.0);
    float trame = (lignes * 0.09 + colonnes * 0.05) * visible;

    // Gain : l'écran s'illumine, surtout sur les bords
    ajout += uTeinte * uFlash * (0.12 + (1.0 - smoothstep(0.0, 0.05, bord)) * 0.5);

    float alpha = clamp(0.05 + ombre + trame, 0.0, 0.9);
    gl_FragColor = vec4(ajout, alpha);
    #include <colorspace_fragment>
  }
`

/** Traces de doigts et poussière : taches douces aléatoires (canvas). */
function textureTraces() {
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")
  g.fillStyle = "#000"
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256
    const y = 120 + Math.random() * 136 // surtout en bas : là où l'on touche l'écran
    const r = 6 + Math.random() * 26
    const d = g.createRadialGradient(x, y, 0, x, y, r)
    d.addColorStop(0, `rgba(255,255,255,${0.08 + Math.random() * 0.16})`)
    d.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = d
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  return t
}

/**
 * Vitre posée juste devant l'écran (même taille, même inclinaison).
 * @param {{largeur: number, hauteur: number}} taille
 */
export function creerVitre(taille, couleur) {
  const uniforms = {
    tReflet: { value: null },
    uAvecReflet: { value: 0 },
    tTraces: { value: textureTraces() },
    uTaille: { value: new THREE.Vector2(taille.largeur, taille.hauteur) },
    uTeinte: { value: new THREE.Color(couleur) },
    uFlash: { value: 0 },
    uTemps: { value: 0 },
    uLumPos: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, -100, 0)) },
    uLumCouleur: { value: Array.from({ length: 4 }, () => new THREE.Color(0)) },
  }
  const materiau = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VITRE_VERTEX,
    fragmentShader: VITRE_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    toneMapped: false,
  })
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(taille.largeur, taille.hauteur), materiau)
  vitre.renderOrder = 2
  vitre.name = "Vitre écran"
  return { objet: vitre, uniforms }
}

// ---------- Halo émis par l'écran sur le cadre ----------

/** Plan plus grand que l'écran : lueur additive qui déborde sur le cadre, nulle à l'intérieur. */
export function creerHalo(taille, couleur) {
  const marge = 0.12
  const uniforms = {
    uTaille: { value: new THREE.Vector2(taille.largeur, taille.hauteur) },
    uMarge: { value: marge },
    uCouleur: { value: new THREE.Color(couleur) },
    uIntensite: { value: 1 },
  }
  const materiau = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec2 uTaille;
      uniform float uMarge;
      uniform vec3 uCouleur;
      uniform float uIntensite;
      varying vec2 vPos;
      void main() {
        vec2 dehors = max(abs(vPos) - uTaille * 0.5, 0.0);
        float d = length(dehors);
        float dedans = step(d, 0.0);
        float lueur = exp(-d / 0.022) * 0.55 + exp(-d / 0.07) * 0.18;
        lueur *= (1.0 - dedans) * (1.0 - smoothstep(uMarge * 0.7, uMarge, d));
        gl_FragColor = vec4(uCouleur * lueur * uIntensite, 0.0);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    toneMapped: false,
  })
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(taille.largeur + marge * 2, taille.hauteur + marge * 2), materiau)
  halo.renderOrder = 3
  halo.name = "Halo écran"
  return { objet: halo, uniforms }
}

// ---------- Lumière réelle émise par l'écran ----------

let lumieresSurfaciquesPretes = false

/** Lumière rectangulaire de la taille de l'écran : éclaire la machine, la chaise, le sol, le joueur. */
export function creerLumiereEcran(taille, couleur) {
  if (!lumieresSurfaciquesPretes) {
    RectAreaLightUniformsLib.init()
    lumieresSurfaciquesPretes = true
  }
  const lumiere = new THREE.RectAreaLight(couleur, 4, taille.largeur, taille.hauteur)
  lumiere.name = "Lumière écran"
  return lumiere
}

// ---------- Guirlande d'ampoules autour de l'écran ----------

/** Ampoules chenillard (positions calculées plus tard, posées sur la carrosserie). */
export function creerGuirlande(nombre) {
  const ampoules = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.0075, 10, 8),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    nombre,
  )
  ampoules.name = "Guirlande"
  // Couleurs par ampoule créées dès le départ (le shader est compilé avec)
  for (let i = 0; i < nombre; i++) ampoules.setColorAt(i, new THREE.Color(0))
  ampoules.count = 0
  ampoules.frustumCulled = false
  return ampoules
}

// ---------- Étincelles de gain ----------

const NB_ETINCELLES = 90

export function creerEtincelles(couleur) {
  const positions = new Float32Array(NB_ETINCELLES * 3)
  const geometrie = new THREE.BufferGeometry()
  geometrie.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  const materiau = new THREE.PointsMaterial({
    color: new THREE.Color(couleur).multiplyScalar(2.5),
    size: 0.03,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const points = new THREE.Points(geometrie, materiau)
  points.name = "Étincelles"
  points.frustumCulled = false
  points.visible = false
  const vitesses = Array.from({ length: NB_ETINCELLES }, () => new THREE.Vector3())
  let vie = 0

  return {
    objet: points,
    /** Gerbe depuis l'écran (coordonnées locales de la borne), vers l'avant. */
    jaillir(origine, normale, dore) {
      materiau.color.set(dore ? "#ffd36e" : couleur).multiplyScalar(2.5)
      for (let i = 0; i < NB_ETINCELLES; i++) {
        positions[i * 3] = origine.x + (Math.random() - 0.5) * 0.5
        positions[i * 3 + 1] = origine.y + (Math.random() - 0.5) * 0.3
        positions[i * 3 + 2] = origine.z
        vitesses[i]
          .copy(normale)
          .multiplyScalar(0.6 + Math.random() * 1.4)
          .add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 0.6))
      }
      geometrie.attributes.position.needsUpdate = true
      vie = 1.8
      points.visible = true
    },
    animer(dt) {
      if (vie <= 0) return
      vie -= dt
      for (let i = 0; i < NB_ETINCELLES; i++) {
        vitesses[i].y -= 3.2 * dt
        positions[i * 3] += vitesses[i].x * dt
        positions[i * 3 + 1] = Math.max(0.02, positions[i * 3 + 1] + vitesses[i].y * dt)
        positions[i * 3 + 2] += vitesses[i].z * dt
      }
      geometrie.attributes.position.needsUpdate = true
      materiau.opacity = Math.min(1, vie / 0.6)
      if (vie <= 0) points.visible = false
    },
  }
}

// ---------- Reflets : capture du vrai décor ----------

/** Capture une fois le casino autour de la borne, pour les reflets de la vitre. */
export function capturerReflets(renderer, scene, position, masquer) {
  const cible = new THREE.WebGLCubeRenderTarget(128, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  })
  const camera = new THREE.CubeCamera(0.05, 60, cible)
  camera.position.copy(position)
  const visibles = masquer.map((o) => o.visible)
  masquer.forEach((o) => (o.visible = false))
  scene.add(camera)
  camera.update(renderer, scene)
  scene.remove(camera)
  masquer.forEach((o, i) => (o.visible = visibles[i]))
  return cible
}
