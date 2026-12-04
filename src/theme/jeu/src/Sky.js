import * as THREE from "three"

/**
 * Ciel cosmique procédural : dégradé, nébuleuses et étoiles scintillantes.
 * Aucun fichier externe, très léger pour le GPU.
 */
export function creerCiel({
  haut = "#1a0f3d",
  horizon = "#5b3a9e",
  bas = "#120a2a",
  nebuleuseA = "#ff7ac8",
  nebuleuseB = "#59d6ff",
  etoiles = 900,
} = {}) {
  const groupe = new THREE.Group()
  groupe.name = "Ciel"

  const materiau = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uHaut: { value: new THREE.Color(haut) },
      uHorizon: { value: new THREE.Color(horizon) },
      uBas: { value: new THREE.Color(bas) },
      uNebA: { value: new THREE.Color(nebuleuseA) },
      uNebB: { value: new THREE.Color(nebuleuseB) },
    },
    // Les nébuleuses (bruit fbm, coûteux) sont calculées par sommet et interpolées :
    // le motif est très doux, l'écart est invisible, mais le coût par pixel devient quasi nul.
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      varying vec2 vNeb;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float bruit(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float n = mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        return n;
      }
      float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * bruit(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vDir = normalize(position);
        vNeb = vec2(
          smoothstep(0.45, 0.85, fbm(vDir * 2.5 + vec3(3.0))),
          smoothstep(0.5, 0.9, fbm(vDir * 3.1 + vec3(-7.0, 1.0, 4.0)))
        );
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHaut, uHorizon, uBas, uNebA, uNebB;
      varying vec3 vDir;
      varying vec2 vNeb;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(uHorizon, uHaut, pow(h, 0.6)) : mix(uHorizon, uBas, pow(-h, 0.5));
        c += uNebA * vNeb.x * 0.35 + uNebB * vNeb.y * 0.3;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 128, 64), materiau)
  dome.frustumCulled = false
  dome.renderOrder = -10
  groupe.add(dome)

  // Étoiles
  const positions = new Float32Array(etoiles * 3)
  const tailles = new Float32Array(etoiles)
  const v = new THREE.Vector3()
  for (let i = 0; i < etoiles; i++) {
    v.randomDirection()
    if (v.y < -0.2) v.y = -v.y
    v.multiplyScalar(250)
    positions[i * 3] = v.x
    positions[i * 3 + 1] = v.y
    positions[i * 3 + 2] = v.z
    tailles[i] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geo.setAttribute("aTaille", new THREE.BufferAttribute(tailles, 1))
  const matEtoiles = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTemps: { value: 0 }, uPixel: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: /* glsl */ `
      attribute float aTaille;
      uniform float uTemps, uPixel;
      varying float vEclat;
      void main() {
        vEclat = 0.55 + 0.45 * sin(uTemps * (1.0 + aTaille * 2.0) + aTaille * 40.0);
        gl_PointSize = (1.5 + aTaille * 2.5) * uPixel;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.9999;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vEclat;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vEclat;
        gl_FragColor = vec4(vec3(1.4, 1.35, 1.6) * a, a);
      }
    `,
  })
  const points = new THREE.Points(geo, matEtoiles)
  points.frustumCulled = false
  points.renderOrder = -9
  groupe.add(points)

  groupe.userData.update = (temps, camera) => {
    matEtoiles.uniforms.uTemps.value = temps
    groupe.position.copy(camera.position)
  }
  return groupe
}
