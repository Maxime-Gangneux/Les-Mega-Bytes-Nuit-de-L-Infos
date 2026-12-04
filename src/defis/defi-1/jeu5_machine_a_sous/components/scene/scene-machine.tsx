"use client"

/** Écran de la machine : un seul canvas, chargé à la demande (next/dynamic, ssr: false). */
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useRef, type ReactNode } from "react"
import { Group, PerspectiveCamera } from "three"

import { Cadre } from "./cadre"
import { Artifices, Fantomes, Pluie } from "./effets"
import { lisser, progresEffet, type SceneProps } from "./etat"
import { Fond } from "./fond"
import { FENETRE, RAYON, Rouleaux } from "./rouleaux"

const DISTANCE = 11

/** Cadre les rouleaux au plus près du format de l'écran, avec secousses et coups de zoom. */
function Camera({ spectacle, anime }: Pick<SceneProps, "spectacle" | "anime">) {
  const taille = useThree((e) => e.size)
  useFrame(({ camera, clock }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const s = spectacle.current
    s.secousse = Math.max(0, s.secousse - delta * 1.6)
    const a = anime ? s.secousse * 0.18 : 0
    const t = clock.elapsedTime
    const attente = anime && s.plan?.suspense && !s.resultat && s.temps > s.plan.rouleaux[1].duree
    const derive = anime ? Math.sin(t * 0.35) * 0.35 : 0
    camera.position.set(derive + Math.sin(t * 47) * a, Math.sin(t * 39) * a, RAYON + DISTANCE - (attente ? 1.1 : 0) - a * 2)
    camera.lookAt(0, 0, RAYON)
    const aspect = taille.width / Math.max(1, taille.height)
    const demiHauteur = Math.max(FENETRE.hauteur / 2 + 0.62, (FENETRE.largeur / 2 + 0.72) / aspect)
    const fov = (2 * Math.atan(demiHauteur / DISTANCE) * 180) / Math.PI
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })
  return null
}

/** Bascule de l'image pendant les événements « wtf ». */
function Acrobate({ spectacle, anime, children }: Pick<SceneProps, "spectacle" | "anime"> & { children: ReactNode }) {
  const groupe = useRef<Group>(null)
  const vrille = useRef<Group>(null)
  useFrame(({ clock }, delta) => {
    const x = anime ? progresEffet(spectacle.current) : null
    if (vrille.current) {
      // Tonneau complet au début, puis un second à contresens vers la fin.
      vrille.current.rotation.z = x === null ? 0 : Math.PI * 2 * (lisser(Math.min(1, x / 0.3)) - lisser(Math.max(0, Math.min(1, (x - 0.65) / 0.3))))
      vrille.current.rotation.y = x === null ? 0 : Math.sin(x * Math.PI * 4) * 0.45 * Math.sin(x * Math.PI)
      vrille.current.scale.setScalar(x === null ? 1 : 1 - 0.28 * Math.sin(x * Math.PI) + Math.sin(x * Math.PI * 10) * 0.04)
    }
    const g = groupe.current
    if (!g) return
    const e = anime ? spectacle.current.effet : null
    const cible = e === "envers" ? Math.PI : e === "penche" ? 0.28 : e === "disco" ? Math.sin(clock.elapsedTime * 4) * 0.09 : e === "toux" ? Math.sin(clock.elapsedTime * 18) * 0.025 : 0
    g.rotation.z += (cible - g.rotation.z) * Math.min(1, delta * 5)
    const echelle = e === "envers" || e === "penche" ? 0.82 : 1
    g.scale.setScalar(g.scale.x + (echelle - g.scale.x) * Math.min(1, delta * 5))
  })
  return (
    <group ref={vrille}>
      <group ref={groupe}>{children}</group>
    </group>
  )
}

export default function SceneMachine({ spectacle, bande, anime, visible }: SceneProps) {
  return (
    <Canvas dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0, RAYON + DISTANCE], far: 60 }} gl={{ localClippingEnabled: true, preserveDrawingBuffer: true }}
      onCreated={({ gl, invalidate }) => {
        // Perte du contexte WebGL (calque recomposé, trop de contextes ouverts) : on le laisse se restaurer, puis on redessine
        gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault())
        gl.domElement.addEventListener("webglcontextrestored", () => invalidate())
      }}
      aria-hidden="true"
    >
      <color attach="background" args={["#0b0416"]} />
      <hemisphereLight args={["#fff1d6", "#4a1260", 2]} />
      <directionalLight position={[3, 5, 12]} intensity={2} color="#fff4dd" />
      <Camera spectacle={spectacle} anime={anime} />
      <Fond spectacle={spectacle} anime={anime} />
      <Acrobate spectacle={spectacle} anime={anime}>
        <Cadre spectacle={spectacle} anime={anime} />
        <Rouleaux spectacle={spectacle} bande={bande} anime={anime} />
      </Acrobate>
      <Fantomes spectacle={spectacle} anime={anime} />
      {anime && (
        <>
          <Pluie spectacle={spectacle} />
          <Artifices spectacle={spectacle} />
        </>
      )}
    </Canvas>
  )
}
