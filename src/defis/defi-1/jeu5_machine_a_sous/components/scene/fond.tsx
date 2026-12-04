/** Décor d'écran : rayons tournants, poussière d'étoiles, sol en grille lumineuse. */
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, Points, PointsMaterial } from "three"

import { mulberry32 } from "../../lib/aleatoire"
import { estFete, type SceneProps } from "./etat"
import { halo, rayons } from "./lueurs"
import { RAYON } from "./rouleaux"

export function Fond({ spectacle, anime }: Pick<SceneProps, "spectacle" | "anime">) {
  const textures = useMemo(() => ({ halo: halo(), rayons: rayons() }), [])
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures])
  const etoiles = useMemo(() => {
    const alea = mulberry32(13)
    const p = new Float32Array(420 * 3)
    for (let i = 0; i < 420; i++) p.set([(alea() - 0.5) * 30, (alea() - 0.5) * 20, -1 - alea() * 8], i * 3)
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(p, 3))
    return g
  }, [])
  useEffect(() => () => etoiles.dispose(), [etoiles])

  const disque = useRef<Mesh>(null)
  const aura = useRef<Mesh>(null)
  const nuee = useRef<Points>(null)
  const teinte = useMemo(() => new Color(), [])
  const angle = useRef(0)

  useFrame(({ clock }, delta) => {
    const s = spectacle.current
    const t = clock.elapsedTime
    const fete = estFete(s) || (!!s.effet && s.effet !== "sieste")
    const tourne = !!s.plan && !s.resultat
    angle.current += anime ? delta * (fete ? 0.9 : tourne ? 0.45 : 0.08) : 0
    if (fete) teinte.setHSL((t * 0.12) % 1, 0.95, 0.6)
    else teinte.set(s.tour?.fantome ? "#4f7cff" : s.effet === "sieste" ? "#1e1b4b" : tourne ? "#d946ef" : "#8b5cf6")
    if (disque.current) {
      disque.current.rotation.z = angle.current
      const m = disque.current.material as MeshBasicMaterial
      m.color.lerp(teinte, Math.min(1, delta * 5))
      m.opacity += ((fete ? 0.65 : tourne ? 0.32 : 0.18) - m.opacity) * Math.min(1, delta * 4)
    }
    if (aura.current) {
      ;(aura.current.material as MeshBasicMaterial).color.copy(teinte)
      aura.current.scale.setScalar(1 + (anime ? Math.sin(t * 2.2) * 0.04 : 0) + (fete ? 0.2 : 0))
    }
    if (nuee.current && anime) {
      nuee.current.rotation.z = angle.current * 0.12
      ;(nuee.current.material as PointsMaterial).size = tourne ? 0.2 : 0.13
    }
  })

  return (
    <group>
      <mesh ref={disque} position={[0, 0, -3]}>
        <planeGeometry args={[26, 26]} />
        <meshBasicMaterial map={textures.rayons} transparent opacity={0.18} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={aura} position={[0, 0, 0.6]}>
        <planeGeometry args={[13, 9]} />
        <meshBasicMaterial map={textures.halo} transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <points ref={nuee} geometry={etoiles} position={[0, 0, RAYON - 3]}>
        <pointsMaterial map={textures.halo} size={0.13} color="#fde68a" transparent blending={AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  )
}
