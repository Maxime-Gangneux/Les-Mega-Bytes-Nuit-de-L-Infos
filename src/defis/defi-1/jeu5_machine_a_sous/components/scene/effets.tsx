import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D } from "three"

import { mulberry32 } from "../../lib/aleatoire"
import { estFete, estGrosLot, type SceneProps, type Spectacle } from "./etat"
import { halo } from "./lueurs"
import { ECART, RAYON } from "./rouleaux"

const NOMBRE = 150

/** Pluie de jetons dorés et de confettis. */
export function Pluie({ spectacle }: Pick<SceneProps, "spectacle">) {
  const jetons = useRef<InstancedMesh>(null)
  const confettis = useRef<InstancedMesh>(null)
  const grains = useMemo(() => {
    const alea = mulberry32(9)
    return Array.from({ length: NOMBRE }, () => ({ x: (alea() - 0.5) * 9, z: RAYON + 0.5 + alea() * 1.8, y: alea(), v: 0.6 + alea() * 0.8, r: alea() * 6 }))
  }, [])
  const repere = useMemo(() => new Object3D(), [])
  const depuis = useRef(-1)
  useEffect(() => {
    const couleur = new Color()
    for (let i = 0; i < NOMBRE; i++) confettis.current?.setColorAt(i, couleur.setHSL((i * 0.13) % 1, 0.95, 0.6))
    if (confettis.current?.instanceColor) confettis.current.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ clock }) => {
    const s = spectacle.current
    let combien = 0
    if (s.effet === "pluie" || s.effet === "tresor") combien = NOMBRE
    else if (s.effet === "toux") combien = 30
    else if (estFete(s) && s.tour) combien = Math.min(NOMBRE, 24 + Math.round((s.tour.gain / s.tour.mise) * 7))
    if (!combien) depuis.current = -1
    else if (depuis.current < 0) depuis.current = clock.elapsedTime
    const age = clock.elapsedTime - depuis.current
    for (const [m, confetti] of [[jetons.current, false], [confettis.current, true]] as const) {
      if (!m) continue
      m.count = combien
      for (let i = 0; i < combien; i++) {
        const g = grains[confetti ? NOMBRE - 1 - i : i]
        const y = 4 + g.y * 5 - age * g.v * (confetti ? 2.6 : 5.5)
        repere.position.set(g.x + (confetti ? Math.sin(age * 3 + g.r) * 0.4 : 0), y, g.z)
        repere.rotation.set(age * 5 + g.r, g.r + (confetti ? age * 2 : 0), confetti ? g.r : 0)
        repere.updateMatrix()
        m.setMatrixAt(i, repere.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    }
  })
  return (
    <group>
      <instancedMesh ref={jetons} args={[undefined, undefined, NOMBRE]} frustumCulled={false}>
        <cylinderGeometry args={[0.15, 0.15, 0.04, 20]} />
        <meshStandardMaterial color="#ffcb2e" metalness={0.8} roughness={0.22} emissive="#8a5600" emissiveIntensity={0.7} />
      </instancedMesh>
      <instancedMesh ref={confettis} args={[undefined, undefined, NOMBRE]} frustumCulled={false}>
        <boxGeometry args={[0.09, 0.15, 0.008]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

const BOUQUETS = 5
const ETINCELLES = 90

/** Étincelles à l'arrêt de chaque rouleau, explosion sur la ligne et feux d'artifice. */
export function Artifices({ spectacle }: Pick<SceneProps, "spectacle">) {
  const texture = useMemo(() => halo(), [])
  const gerbes = useMemo(() => {
    const alea = mulberry32(31)
    return Array.from({ length: BOUQUETS }, () => {
      const directions = Array.from({ length: ETINCELLES }, () => {
        const a = alea() * Math.PI * 2
        const v = 0.25 + alea() * 0.75
        return [Math.cos(a) * v, Math.sin(a) * v] as const
      })
      const g = new BufferGeometry()
      g.setAttribute("position", new BufferAttribute(new Float32Array(ETINCELLES * 3), 3))
      return { g, directions }
    })
  }, [])
  useEffect(
    () => () => {
      texture.dispose()
      gerbes.forEach((b) => b.g.dispose())
    },
    [texture, gerbes],
  )

  const nuages = useRef<(Group | null)[]>([])
  const ondes = useRef<(Mesh | null)[]>([])
  const eclats = useRef(Array.from({ length: BOUQUETS }, () => ({ debut: -9, x: 0, y: 0, force: 1 })))
  const memoire = useRef<{ plan: Spectacle["plan"]; arrets: boolean[]; fete: boolean; prochain: number; suivant: number }>({ plan: null, arrets: [], fete: false, prochain: 0, suivant: 0 })
  const alea = useMemo(() => mulberry32(77), [])

  useFrame(({ clock }) => {
    const s = spectacle.current
    const t = clock.elapsedTime
    const m = memoire.current
    const exploser = (x: number, y: number, force: number, teinte: number) => {
      const k = m.suivant++ % BOUQUETS
      eclats.current[k] = { debut: t, x, y, force }
      const nuage = nuages.current[k]?.children[0]
      if (nuage && "material" in nuage) (nuage.material as MeshBasicMaterial).color.setHSL(teinte, 1, 0.62)
      const onde = ondes.current[k]
      if (onde) (onde.material as MeshBasicMaterial).color.setHSL(teinte, 1, 0.65)
    }
    if (m.plan !== s.plan) {
      m.plan = s.plan
      m.arrets = [false, false, false]
    }
    s.plan?.rouleaux.forEach((r, i) => {
      if (m.arrets[i] || s.temps < r.duree * 0.93) return
      m.arrets[i] = true
      if (!s.resultat) exploser((i - 1) * ECART, -1.2, 0.5, 0.12 + i * 0.06)
    })
    const fete = estFete(s)
    if (fete && !m.fete) {
      for (let i = 0; i < (s.tour?.combinaison?.nombre ?? 1); i++) exploser((i - 1) * ECART, 0, 1.15, 0.11)
      m.prochain = t + 0.5
    }
    m.fete = fete
    const gros = !!s.tour && s.tour.gain >= s.tour.mise * 6
    if (fete && gros && t > m.prochain) {
      exploser((alea() - 0.5) * 5.6, (alea() - 0.3) * 3.2, estGrosLot(s) ? 1.7 : 1.2, alea())
      m.prochain = t + (estGrosLot(s) ? 0.34 : 0.6)
    }

    // Bouton interdit : salves tournant autour de l'écran.
    if (s.effet && t > m.prochain) {
      exploser(Math.cos(t * 4) * 2.8, Math.sin(t * 4) * 1.7, 1.2, alea())
      m.prochain = t + 0.34
    }

    eclats.current.forEach((e, k) => {
      const age = t - e.debut
      const vie = age / 1.1
      const groupe = nuages.current[k]
      const onde = ondes.current[k]
      if (groupe) groupe.visible = vie < 1
      if (onde) onde.visible = vie < 0.55
      if (vie >= 1) return
      const p = gerbes[k].g.getAttribute("position") as BufferAttribute
      const ouverture = (1 - (1 - vie) ** 3) * 2.4 * e.force
      gerbes[k].directions.forEach(([dx, dy], i) => p.setXYZ(i, e.x + dx * ouverture, e.y + dy * ouverture - age * age * 1.2, RAYON + 0.8))
      p.needsUpdate = true
      const nuage = groupe?.children[0]
      if (nuage && "material" in nuage) {
        const matiere = nuage.material as MeshBasicMaterial & { size: number }
        matiere.opacity = 1 - vie
        matiere.size = 0.34 * e.force * (1 - vie * 0.5)
      }
      if (onde) {
        onde.position.set(e.x, e.y, RAYON + 0.5)
        onde.scale.setScalar(0.2 + vie * 4.5 * e.force)
        ;(onde.material as MeshBasicMaterial).opacity = Math.max(0, 0.7 - vie * 1.3)
      }
    })
  })

  return (
    <group>
      {gerbes.map((b, k) => (
        <group key={k}>
          <group ref={(g) => void (nuages.current[k] = g)} visible={false}>
            <points geometry={b.g} frustumCulled={false}>
              <pointsMaterial map={texture} size={0.3} transparent blending={AdditiveBlending} depthWrite={false} />
            </points>
          </group>
          <mesh ref={(m) => void (ondes.current[k] = m)} visible={false}>
            <ringGeometry args={[0.42, 0.5, 48]} />
            <meshBasicMaterial transparent blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Fantômes qui rôdent pendant le tour hanté. */
export function Fantomes({ spectacle, anime }: Pick<SceneProps, "spectacle" | "anime">) {
  const groupe = useRef<Group>(null)
  useFrame(({ clock }) => {
    const g = groupe.current
    if (!g) return
    g.visible = !!spectacle.current.tour?.fantome
    const t = anime ? clock.elapsedTime : 0
    g.children.forEach((f, i) => f.position.set((i % 2 ? -1 : 1) * (2.9 + Math.sin(t * 0.7 + i * 2.1) * 0.5), Math.cos(t * 0.9 + i * 1.7) * 1.8, RAYON + 0.9))
  })
  return (
    <group ref={groupe} visible={false}>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <mesh>
            <capsuleGeometry args={[0.24, 0.3, 8, 16]} />
            <meshBasicMaterial color="#dbeafe" transparent opacity={0.5} depthWrite={false} />
          </mesh>
          {[-0.09, 0.09].map((x) => (
            <mesh key={x} position={[x, 0.17, 0.24]}>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshBasicMaterial color="#1e1b4b" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
