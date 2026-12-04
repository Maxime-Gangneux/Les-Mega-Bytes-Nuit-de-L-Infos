/** Piste, lisses, ligne d'arrivée et tribunes : tout ce qui est propre au jeu. */
import { useFrame } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react"
import { BackSide, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh, Object3D, type Texture } from "three"

import { PISTE } from "../../data/reglages"
import { mulberry32 } from "../../lib/aleatoire"
import { LONGUEUR, pointPiste } from "../../lib/piste"
import { creerBanniere, creerDamier } from "./etiquette"
import { creerCiel, creerHerbe, creerNuage, creerSable } from "./textures"

function creerRuban(interieur: number, exterieur: number) {
  const sommets: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  const n = 240
  for (let i = 0; i <= n; i++) {
    for (const couloir of [interieur, exterieur]) {
      const p = pointPiste((i / n) * LONGUEUR, couloir)
      sommets.push(p.x, 0, p.z)
      uv.push(((i / n) * LONGUEUR) / 6, (couloir - interieur) / 6)
    }
    if (i < n) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute("position", new Float32BufferAttribute(sommets, 3))
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

type RubanProps = { de: number; a: number; y: number; couleur?: string; texture?: Texture }

function Ruban({ de, a, y, couleur = "#ffffff", texture }: RubanProps) {
  const geometrie = useMemo(() => creerRuban(de, a), [de, a])
  useEffect(() => () => geometrie.dispose(), [geometrie])
  return (
    <mesh geometry={geometrie} position={[0, y, 0]} receiveShadow>
      <meshStandardMaterial color={couleur} map={texture ?? null} roughness={0.95} side={DoubleSide} />
    </mesh>
  )
}

function Lisse({ couloir }: { couloir: number }) {
  const poteaux = useRef<InstancedMesh>(null)
  const nombre = 110
  useLayoutEffect(() => {
    const m = poteaux.current
    if (!m) return
    const repere = new Object3D()
    for (let i = 0; i < nombre; i++) {
      const p = pointPiste((i / nombre) * LONGUEUR, couloir)
      repere.position.set(p.x, 0.4, p.z)
      repere.updateMatrix()
      m.setMatrixAt(i, repere.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [couloir])
  return (
    <group>
      <instancedMesh ref={poteaux} args={[undefined, undefined, nombre]} frustumCulled={false}>
        <boxGeometry args={[0.12, 0.8, 0.12]} />
        <meshStandardMaterial color="#f8fafc" />
      </instancedMesh>
      <Ruban de={couloir - 0.09} a={couloir + 0.09} y={0.82} couleur="#ffffff" />
    </group>
  )
}

const COULEURS_PUBLIC = ["#f87171", "#fbbf24", "#60a5fa", "#f472b6", "#e2e8f0", "#34d399"]

/** Public instancié, qui s'agite quand la course s'emballe. */
function Tribune({ ferveur }: { ferveur: RefObject<number> }) {
  const foule = useRef<InstancedMesh>(null)
  const tetes = useRef<InstancedMesh>(null)
  const places = useMemo(() => {
    const alea = mulberry32(42)
    return Array.from({ length: 360 }, (_, i) => ({
      x: -26 + (i % 72) * 0.73 + alea() * 0.2,
      rangee: Math.floor(i / 72),
      phase: alea() * 6.28,
      couleur: COULEURS_PUBLIC[Math.floor(alea() * COULEURS_PUBLIC.length)],
    }))
  }, [])
  const z = PISTE.rayon + PISTE.demiLargeur + 4

  useLayoutEffect(() => {
    const m = foule.current
    if (!m) return
    const couleur = new Color()
    places.forEach((p, i) => m.setColorAt(i, couleur.set(p.couleur)))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [places])

  const repere = useMemo(() => new Object3D(), [])
  useFrame(({ clock }) => {
    const m = foule.current
    if (!m) return
    places.forEach((p, i) => {
      const saut = Math.max(0, Math.sin(clock.elapsedTime * 9 + p.phase)) * 0.35 * ferveur.current
      repere.position.set(p.x, 1 + p.rangee * 0.9 + saut, z + p.rangee * 1.2)
      repere.updateMatrix()
      m.setMatrixAt(i, repere.matrix)
      repere.position.y += 0.52
      repere.updateMatrix()
      tetes.current?.setMatrixAt(i, repere.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    if (tetes.current) tetes.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {[0, 1, 2, 3, 4].map((r) => (
        <mesh key={r} position={[0, (r * 0.9 + 0.6) / 2, z + r * 1.2]} receiveShadow>
          <boxGeometry args={[54, r * 0.9 + 0.6, 1.2]} />
          <meshStandardMaterial color="#b9b2a6" roughness={0.9} />
        </mesh>
      ))}
      <instancedMesh ref={foule} args={[undefined, undefined, places.length]} frustumCulled={false}>
        <capsuleGeometry args={[0.22, 0.35, 3, 8]} />
        <meshStandardMaterial />
      </instancedMesh>
      <instancedMesh ref={tetes} args={[undefined, undefined, places.length]} frustumCulled={false}>
        <sphereGeometry args={[0.17, 8, 6]} />
        <meshStandardMaterial color="#d9a67e" />
      </instancedMesh>
      <mesh position={[0, 7.4, z + 4.4]}>
        <boxGeometry args={[56, 0.3, 5]} />
        <meshStandardMaterial color="#8c2f2a" metalness={0.3} roughness={0.5} />
      </mesh>
      {[-27, -9, 9, 27].map((x) => (
        <mesh key={x} position={[x, 3.7, z + 6.6]}>
          <boxGeometry args={[0.3, 7.4, 0.3]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
      ))}
    </group>
  )
}

function Panneaux() {
  const textures = useMemo(
    () => ({
      arrivee: creerBanniere("★ ARRIVÉE ★", "#7f1d1d", "#fde68a"),
      casino: creerBanniere("♠ GRAND PRIX DU CASINO ♦", "#052e26", "#fbbf24"),
      damier: creerDamier(),
    }),
    [],
  )
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures])
  const ligne = pointPiste(0, 0)
  const l = PISTE.demiLargeur + 1.3
  return (
    <group>
      <group position={[ligne.x, 0, ligne.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <planeGeometry args={[1.1, 2 * PISTE.demiLargeur]} />
          <meshBasicMaterial map={textures.damier} />
        </mesh>
        {[-l, l].map((z) => (
          <mesh key={z} position={[0, 2.8, z]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 5.6, 12]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}
        {[-1, 1].map((face) => (
          <mesh key={face} position={[face * 0.03, 5.5, 0]} rotation={[0, (face * Math.PI) / 2, 0]}>
            <planeGeometry args={[2 * l, 1.5]} />
            <meshBasicMaterial map={textures.arrivee} />
          </mesh>
        ))}
      </group>
      {/* Panneaux au centre de l'anneau, lisibles depuis les deux lignes droites. */}
      {[-1, 1].map((face) => (
        <mesh key={face} position={[0, 2.4, face * 0.05]} rotation={[0, face > 0 ? 0 : Math.PI, 0]}>
          <planeGeometry args={[22, 4]} />
          <meshBasicMaterial map={textures.casino} />
        </mesh>
      ))}
    </group>
  )
}

/** Arbres instanciés tout autour et au centre de l'anneau. */
function Arbres() {
  const troncs = useRef<InstancedMesh>(null)
  const feuillages = useRef<InstancedMesh>(null)
  const masses = useRef<InstancedMesh>(null)
  const arbres = useMemo(() => {
    const alea = mulberry32(21)
    const dehors = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 90) * Math.PI * 2
      const x = Math.cos(a) * (58 + alea() * 22)
      const z = Math.sin(a) * (40 + alea() * 18)
      return { x, z: z > 24 ? z + 14 : z, e: 0.8 + alea() * 0.9 }
    })
    const centre = Array.from({ length: 10 }, (_, i) => ({ x: -20 + i * 4.4 + alea() * 2, z: (i % 2 ? 5.5 : -5.5) + alea() * 2, e: 0.45 + alea() * 0.25 }))
    return [...dehors, ...centre]
  }, [])
  useLayoutEffect(() => {
    const repere = new Object3D()
    const couleur = new Color()
    arbres.forEach((a, i) => {
      repere.position.set(a.x, a.e, a.z)
      repere.scale.setScalar(a.e)
      repere.updateMatrix()
      troncs.current?.setMatrixAt(i, repere.matrix)
      repere.position.y = a.e * 3.1
      repere.rotation.y = i
      repere.updateMatrix()
      feuillages.current?.setMatrixAt(i, repere.matrix)
      // Deux masses plus petites pour casser la forme en boule.
      for (const [k, dx] of [-1.2, 1.15].entries()) {
        repere.position.set(a.x + dx * a.e, a.e * (2.5 + k * 0.25), a.z + dx * 0.5 * a.e)
        repere.scale.setScalar(a.e * 0.68)
        repere.updateMatrix()
        masses.current?.setMatrixAt(i * 2 + k, repere.matrix)
        masses.current?.setColorAt(i * 2 + k, couleur.setHSL(0.26 + (i % 4) * 0.014, 0.46, 0.18 + k * 0.05))
      }
      feuillages.current?.setColorAt(i, couleur.setHSL(0.27 + (i % 5) * 0.012, 0.45, 0.2 + (i % 3) * 0.035))
    })
    for (const m of [troncs.current, feuillages.current, masses.current]) if (m) m.instanceMatrix.needsUpdate = true
  }, [arbres])
  return (
    <group>
      <instancedMesh ref={troncs} args={[undefined, undefined, arbres.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.22, 0.34, 2, 7]} />
        <meshStandardMaterial color="#5a3d28" />
      </instancedMesh>
      <instancedMesh ref={feuillages} args={[undefined, undefined, arbres.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1.8, 3]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={masses} args={[undefined, undefined, arbres.length * 2]} frustumCulled={false}>
        <icosahedronGeometry args={[1.8, 2]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
    </group>
  )
}

/** Drapeaux qui ondulent au-dessus de la tribune. */
function Drapeaux() {
  const toiles = useRef<(Mesh | null)[]>([])
  useFrame(({ clock }) => {
    toiles.current.forEach((m, i) => {
      if (!m) return
      m.rotation.y = Math.sin(clock.elapsedTime * 3 + i) * 0.45
      m.scale.x = 0.9 + Math.sin(clock.elapsedTime * 7 + i * 2) * 0.1
    })
  })
  const z = PISTE.rayon + PISTE.demiLargeur + 8.4
  return (
    <group>
      {COULEURS_PUBLIC.concat(COULEURS_PUBLIC).map((couleur, i) => (
        <group key={i} position={[-27 + i * 4.9, 7.5, z]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 2.2, 6]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <group position={[0, 1.85, 0]}>
            <mesh ref={(m) => void (toiles.current[i] = m)}>
              <boxGeometry args={[0.03, 0.7, 0.03]} />
              <meshStandardMaterial color={couleur} />
              <mesh position={[0.65, 0, 0]}>
                <planeGeometry args={[1.3, 0.7]} />
                <meshStandardMaterial color={couleur} side={DoubleSide} />
              </mesh>
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

/** Nuages, collines lointaines et haies fleuries. */
function Paysage() {
  const nuage = useMemo(() => creerNuage(), [])
  useEffect(() => () => nuage.dispose(), [nuage])
  const decor = useMemo(() => {
    const alea = mulberry32(33)
    return {
      nuages: Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + alea()
        return { p: [Math.cos(a) * 170, 22 + alea() * 45, Math.sin(a) * 170] as const, e: 30 + alea() * 35 }
      }),
      collines: Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2
        return { p: [Math.cos(a) * 150, -3, Math.sin(a) * 135] as const, e: [26 + alea() * 18, 9 + alea() * 12, 22] as const }
      }),
    }
  }, [])
  return (
    <group>
      {decor.nuages.map((n, i) => (
        <sprite key={i} position={n.p} scale={[n.e, n.e / 2, 1]}>
          <spriteMaterial map={nuage} fog={false} depthWrite={false} />
        </sprite>
      ))}
      {decor.collines.map((c, i) => (
        <mesh key={i} position={c.p} scale={c.e}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshStandardMaterial color={i % 2 ? "#4d7a4a" : "#5b8752"} roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function Projecteurs() {
  return (
    <group>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <group key={`${x}${z}`} position={[x * 42, 0, z * 27]}>
            <mesh position={[0, 7, 0]}>
              <cylinderGeometry args={[0.18, 0.35, 14, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[0, 14.2, 0]} rotation={[0, Math.atan2(-x, -z), 0]}>
              <boxGeometry args={[3, 1.3, 0.35]} />
              <meshStandardMaterial color="#fff7d6" emissive="#fff1b8" emissiveIntensity={1.6} />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}

export function Hippodrome({ ferveur }: { ferveur: RefObject<number> }) {
  const d = PISTE.demiLargeur
  const textures = useMemo(() => ({ ciel: creerCiel(), sable: creerSable(), herbe: creerHerbe(26, 20), pelouse: creerHerbe(1, 1) }), [])
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures])
  return (
    <group>
      <mesh>
        <sphereGeometry args={[230, 32, 24]} />
        <meshBasicMaterial map={textures.ciel} side={BackSide} fog={false} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
        <planeGeometry args={[480, 400]} />
        <meshStandardMaterial map={textures.herbe} roughness={1} />
      </mesh>
      <Ruban de={-d} a={d} y={0} texture={textures.sable} />
      {[-2.9, -1.5, 0, 1.5, 2.9].map((c) => (
        <Ruban key={c} de={c - 0.05} a={c + 0.05} y={0.006} couleur="#8a5c37" />
      ))}
      <Ruban de={-d - 2.6} a={-d - 0.2} y={0.004} texture={textures.pelouse} />
      <Ruban de={d + 0.3} a={d + 1.9} y={0.004} texture={textures.pelouse} />
      <Lisse couloir={-d - 0.15} />
      <Lisse couloir={d + 0.15} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[26, -0.02, -1]} scale={[1.6, 1, 1]}>
        <circleGeometry args={[4, 36]} />
        <meshStandardMaterial color="#3f7fa6" metalness={0.6} roughness={0.15} />
      </mesh>
      <Panneaux />
      <Tribune ferveur={ferveur} />
      <Arbres />
      <Drapeaux />
      <Paysage />
      <Ruban de={d + 2} a={d + 2.7} y={0.35} couleur="#2f6130" />
      <Ruban de={d + 2.15} a={d + 2.55} y={0.37} couleur="#e0567f" />
      <Projecteurs />
    </group>
  )
}
