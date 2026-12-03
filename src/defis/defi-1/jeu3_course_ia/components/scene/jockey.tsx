/** Jockey articulé en position de course : bassin levé, buste couché, mains aux rênes. */
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef, type RefObject } from "react"
import { Group, Quaternion, Vector3 } from "three"

type V = [number, number, number]

/** Segment arrondi entre deux points : membre, rêne ou sangle. */
function Membre({ de, a, rayon, couleur, rugosite = 0.6 }: { de: V; a: V; rayon: number; couleur: string; rugosite?: number }) {
  const { milieu, rotation, longueur } = useMemo(() => {
    const p = new Vector3(...de)
    const q = new Vector3(...a)
    const axe = q.clone().sub(p)
    return {
      milieu: p.add(q).multiplyScalar(0.5),
      longueur: axe.length(),
      rotation: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axe.normalize()),
    }
  }, [de, a])
  return (
    <mesh position={milieu} quaternion={rotation} castShadow>
      <capsuleGeometry args={[rayon, longueur, 4, 10]} />
      <meshStandardMaterial color={couleur} roughness={rugosite} />
    </mesh>
  )
}

const PEAU = "#c98f6a"
const CUIR = "#2a1a10"

/** Coordonnées dans le repère du cheval (avant : +z). */
export function Jockey({ casaque, allure, phase }: { casaque: string; allure: RefObject<number>; phase: number }) {
  const corps = useRef<Group>(null)
  useFrame(({ clock }) => {
    const g = corps.current
    if (!g) return
    const v = Math.min(1, allure.current / 7)
    const t = clock.elapsedTime * 15 + phase
    g.position.y = Math.sin(t) * 0.055 * v + (1 - v) * 0.04
    g.position.z = Math.cos(t) * 0.03 * v
  })
  return (
    <group>
      {[-1, 1].map((c) => (
        <group key={c}>
          {/* Cuisse, tibia, botte, étrivière */}
          <Membre de={[c * 0.13, 1.66, -0.22]} a={[c * 0.3, 1.45, 0.12]} rayon={0.075} couleur="#f4f1ea" />
          <Membre de={[c * 0.3, 1.45, 0.12]} a={[c * 0.33, 1.17, -0.1]} rayon={0.055} couleur="#14110f" rugosite={0.3} />
          <Membre de={[c * 0.33, 1.15, -0.1]} a={[c * 0.33, 1.13, 0.03]} rayon={0.05} couleur="#14110f" rugosite={0.3} />
          <Membre de={[c * 0.24, 1.38, 0.08]} a={[c * 0.33, 1.14, -0.02]} rayon={0.012} couleur={CUIR} />
          {/* Rênes */}
          <Membre de={[c * 0.09, 1.6, 0.52]} a={[c * 0.08, 1.57, 0.92]} rayon={0.008} couleur={CUIR} />
        </group>
      ))}
      <group ref={corps}>
        <Membre de={[0, 1.68, -0.22]} a={[0, 1.86, 0.16]} rayon={0.145} couleur={casaque} rugosite={0.35} />
        <Membre de={[0, 1.78, -0.06]} a={[0, 1.83, 0.05]} rayon={0.152} couleur="#f8fafc" rugosite={0.35} />
        {[-1, 1].map((c) => (
          <group key={c}>
            <Membre de={[c * 0.17, 1.87, 0.13]} a={[c * 0.22, 1.66, 0.28]} rayon={0.055} couleur={casaque} rugosite={0.35} />
            <Membre de={[c * 0.22, 1.66, 0.28]} a={[c * 0.09, 1.6, 0.5]} rayon={0.043} couleur={casaque} rugosite={0.35} />
            <mesh position={[c * 0.09, 1.6, 0.52]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          </group>
        ))}
        <group position={[0, 2.06, 0.31]}>
          <mesh castShadow>
            <sphereGeometry args={[0.115, 18, 14]} />
            <meshStandardMaterial color={PEAU} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.025, -0.005]} rotation={[-0.15, 0, 0]}>
            <sphereGeometry args={[0.135, 18, 10, 0, Math.PI * 2, 0, Math.PI / 1.85]} />
            <meshStandardMaterial color={casaque} metalness={0.25} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.005, 0.1]}>
            <boxGeometry args={[0.18, 0.05, 0.05]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.1} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
