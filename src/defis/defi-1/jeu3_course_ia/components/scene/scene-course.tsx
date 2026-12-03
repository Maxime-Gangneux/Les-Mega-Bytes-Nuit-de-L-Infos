"use client"

/** Un seul canvas par jeu. Chargé à la demande (next/dynamic, ssr: false). */
import { Canvas, useFrame } from "@react-three/fiber"
import { useRef, type RefObject } from "react"
import type { DirectionalLight, Group } from "three"

import { LONGUEUR, pointPiste } from "../../lib/piste"
import { etatA } from "../../lib/relecture"
import type { Course, Partant } from "../../types"
import { Realisation } from "./camera"
import { Cheval3D } from "./cheval-3d"
import { Hippodrome } from "./hippodrome"

export type SceneProps = {
  partants: Partant[]
  course: Course | null
  tempsRef: RefObject<number>
  pari: number | null
  anime: boolean
  visible: boolean
}

function Ambiance({ course, tempsRef, anime }: Pick<SceneProps, "course" | "tempsRef" | "anime">) {
  const ferveur = useRef(0)
  useFrame(() => {
    const t = tempsRef.current
    if (!anime || !course || t <= 0) ferveur.current = anime ? 0.12 : 0
    else ferveur.current = etatA(course, course.ordre[0], t).s > LONGUEUR * 0.7 ? 1 : 0.35
  })
  return <Hippodrome ferveur={ferveur} />
}

/** Stalles de départ : les portes s'ouvrent au signal, puis le bloc est retiré de la piste. */
function Stalles({ partants, tempsRef, course }: Pick<SceneProps, "partants" | "tempsRef" | "course">) {
  const bloc = useRef<Group>(null)
  const portes = useRef<(Group | null)[]>([])
  const ligne = pointPiste(0, 0)
  useFrame(() => {
    const t = course ? tempsRef.current : -1
    if (bloc.current) bloc.current.visible = t < 4
    const ouverture = Math.min(1, Math.max(0, t * 5))
    portes.current.forEach((p, i) => {
      if (p) p.rotation.y = (i % 2 ? 1 : -1) * ouverture * 1.7
    })
  })
  return (
    <group ref={bloc} position={[ligne.x, 0, ligne.z]}>
      {partants.map((p, i) => (
        <group key={p.id} position={[0, 0, p.couloirDepart]}>
          {[-0.68, 0.68].map((z) => (
            <mesh key={z} position={[-1.1, 0.75, z]} castShadow>
              <boxGeometry args={[2.4, 0.12, 0.07]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0.2, 3.15, 0]}>
            <boxGeometry args={[0.18, 0.16, 1.4]} />
            <meshStandardMaterial color={p.casaque} />
          </mesh>
          {[-0.68, 0.68].map((z) => (
            <mesh key={z} position={[0.2, 1.6, z]}>
              <boxGeometry args={[0.12, 3.2, 0.08]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
          <group ref={(g) => void (portes.current[i * 2] = g)} position={[0.25, 0.85, -0.64]}>
            <mesh position={[0, 0, 0.32]}>
              <boxGeometry args={[0.05, 0.75, 0.6]} />
              <meshStandardMaterial color="#14532d" transparent opacity={0.85} />
            </mesh>
          </group>
          <group ref={(g) => void (portes.current[i * 2 + 1] = g)} position={[0.25, 0.85, 0.64]}>
            <mesh position={[0, 0, -0.32]}>
              <boxGeometry args={[0.05, 0.75, 0.6]} />
              <meshStandardMaterial color="#14532d" transparent opacity={0.85} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

/** La zone d'ombre, resserrée, suit le peloton : ombres nettes sous les sabots. */
function Soleil({ course, tempsRef }: Pick<SceneProps, "course" | "tempsRef">) {
  const lumiere = useRef<DirectionalLight>(null)
  useFrame(({ scene }) => {
    const l = lumiere.current
    if (!l) return
    const s = course ? etatA(course, course.ordre[0], Math.max(0, tempsRef.current)).s - 4 : 0
    const p = pointPiste(s, 0)
    if (!l.target.parent) scene.add(l.target)
    l.target.position.set(p.x, 0, p.z)
    l.position.set(p.x + 18, 22, p.z - 12)
  })
  return (
    <directionalLight
      ref={lumiere}
      intensity={3}
      color="#ffdfae"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-18}
      shadow-camera-right={18}
      shadow-camera-top={18}
      shadow-camera-bottom={-18}
      shadow-bias={-0.0003}
      shadow-normalBias={0.03}
    />
  )
}

export default function SceneCourse({ partants, course, tempsRef, pari, anime, visible }: SceneProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={visible ? "always" : "never"}
      camera={{ far: 520, position: [0, 20, 40] }}
      aria-hidden="true"
    >
      <fog attach="fog" args={["#e9cfae", 80, 230]} />
      <hemisphereLight args={["#cfe2ff", "#5b4a2e", 1.15]} />
      <Soleil course={course} tempsRef={tempsRef} />
      <Ambiance course={course} tempsRef={tempsRef} anime={anime} />
      <Stalles partants={partants} course={course} tempsRef={tempsRef} />
      {partants.map((p, i) => (
        <Cheval3D key={p.id} partant={p} indice={i} course={course} tempsRef={tempsRef} choisi={pari === i} effets={anime} />
      ))}
      <Realisation course={course} tempsRef={tempsRef} pari={pari} fixe={!anime} />
    </Canvas>
  )
}
