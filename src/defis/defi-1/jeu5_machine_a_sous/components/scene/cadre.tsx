/** Habillage des rouleaux : néons, ligne gagnante, suspense et gros lot. */
import { useFrame } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { AdditiveBlending, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D } from "three"

import { dessinerSymbole, ombreFenetre, textureDe } from "./dessins"
import { estFete, estGrosLot, type SceneProps } from "./etat"
import { halo } from "./lueurs"
import { ECART, FENETRE, RAYON } from "./rouleaux"

const AVANT = RAYON + 0.12
const L = FENETRE.largeur / 2
const H = FENETRE.hauteur / 2

/** Points régulièrement répartis sur le contour. */
function contour(n: number, marge: number): [number, number][] {
  const l = L + marge
  const h = H + marge
  const tour = 4 * (l + h)
  return Array.from({ length: n }, (_, i) => {
    let d = (i / n) * tour
    if (d < 2 * l) return [-l + d, h]
    d -= 2 * l
    if (d < 2 * h) return [l, h - d]
    d -= 2 * h
    if (d < 2 * l) return [l - d, -h]
    return [-l, -h + d - 2 * l]
  })
}

const NEONS = 96

function Neons({ spectacle, anime }: Pick<SceneProps, "spectacle" | "anime">) {
  const maillage = useRef<InstancedMesh>(null)
  const couleur = useMemo(() => new Color(), [])
  const places = useMemo(() => contour(NEONS, 0.2), [])
  useLayoutEffect(() => {
    const repere = new Object3D()
    places.forEach(([x, y], i) => {
      repere.position.set(x, y, AVANT + 0.05)
      repere.updateMatrix()
      maillage.current?.setMatrixAt(i, repere.matrix)
    })
    if (maillage.current) maillage.current.instanceMatrix.needsUpdate = true
  }, [places])
  const course = useRef(0)
  useFrame((_, delta) => {
    const m = maillage.current
    if (!m) return
    const s = spectacle.current
    const fete = estFete(s) || (!!s.effet && s.effet !== "sieste")
    const tourne = !!s.plan && !s.resultat
    course.current += anime ? delta * (s.effet ? 2.4 : fete ? 1.6 : tourne ? 1.9 : 0.35) : 0
    for (let i = 0; i < NEONS; i++) {
      // Trois comètes de lumière qui glissent : chaque point s'allume moins de 3 fois par seconde.
      const phase = (((i / NEONS) * 3 - course.current) % 1 + 1) % 1
      const force = s.effet === "sieste" ? 0.08 : 0.22 + 0.6 * phase ** 3
      if (fete) couleur.setHSL((i / NEONS + course.current * 0.15) % 1, 1, force)
      else couleur.setHSL(s.tour?.fantome ? 0.62 : tourne ? 0.84 : 0.12, 1, force)
      m.setColorAt(i, couleur)
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={maillage} args={[undefined, undefined, NEONS]} frustumCulled={false}>
      <sphereGeometry args={[0.065, 10, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

function Lignes({ spectacle, anime }: Pick<SceneProps, "spectacle" | "anime">) {
  const textures = useMemo(() => ({ halo: halo(), ombre: ombreFenetre() }), [])
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures])
  const balayage = useRef<Mesh>(null)
  const ligne = useRef<Mesh>(null)
  const suspense = useRef<Mesh>(null)
  const gagnants = useRef<(Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const s = spectacle.current
    const t = clock.elapsedTime
    const fete = estFete(s)
    if (balayage.current) {
      balayage.current.visible = fete && anime
      balayage.current.position.x = ((t * 0.9) % 1) * (FENETRE.largeur + 3) - L - 1.5
    }
    if (ligne.current) ligne.current.scale.y = fete ? 3 + Math.sin(t * 8) : 1
    // Aura du troisième rouleau quand les deux premiers forment une paire.
    const p = s.plan
    const attente = !!p?.suspense && !s.resultat && s.temps > p.rouleaux[1].duree
    if (suspense.current) {
      suspense.current.visible = attente
      const m = suspense.current.material as MeshBasicMaterial
      m.opacity = 0.55 + Math.sin(t * 11) * 0.25
      suspense.current.scale.setScalar(1 + (s.temps - (p?.rouleaux[1].duree ?? 0)) * 0.12)
    }
    gagnants.current.forEach((m, i) => {
      if (!m) return
      m.visible = fete && !!s.tour?.combinaison && i < s.tour.combinaison.nombre
      m.scale.setScalar(1 + (anime ? Math.sin(t * 6 + i) * 0.12 : 0))
    })
  })
  const additif = { map: textures.halo, transparent: true, blending: AdditiveBlending, depthWrite: false } as const
  return (
    <group>
      <mesh position={[0, 0, RAYON + 0.02]}>
        <planeGeometry args={[FENETRE.largeur, FENETRE.hauteur]} />
        <meshBasicMaterial map={textures.ombre} transparent depthWrite={false} />
      </mesh>
      <mesh ref={ligne} position={[0, 0, AVANT]}>
        <planeGeometry args={[FENETRE.largeur + 0.5, 0.022]} />
        <meshBasicMaterial color="#ff3d81" transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => void (gagnants.current[i] = m)} position={[(i - 1) * ECART, 0, AVANT + 0.08]} visible={false}>
          <planeGeometry args={[2.5, 2]} />
          <meshBasicMaterial {...additif} color="#ffb000" opacity={0.38} />
        </mesh>
      ))}
      <mesh ref={suspense} position={[ECART, 0, AVANT + 0.1]} visible={false}>
        <planeGeometry args={[2.4, 4.6]} />
        <meshBasicMaterial {...additif} color="#ff2bd6" />
      </mesh>
      <mesh ref={balayage} position={[0, 0, AVANT + 0.12]} rotation={[0, 0, -0.35]} visible={false}>
        <planeGeometry args={[0.9, 6]} />
        <meshBasicMaterial {...additif} color="#ffffff" opacity={0.45} />
      </mesh>
      {[-1, 1].map((c) => (
        <mesh key={c} position={[c * (L + 0.48), 0, AVANT]} rotation={[0, 0, (c * Math.PI) / 2]}>
          <coneGeometry args={[0.2, 0.38, 3]} />
          <meshBasicMaterial color="#fde047" toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/** Au gros lot, un tableau géant s'écrase sur l'écran puis se range en haut. */
function GrosLot({ spectacle, anime }: Pick<SceneProps, "spectacle" | "anime">) {
  const tableau = useRef<Group>(null)
  const texture = useMemo(() => textureDe(dessinerSymbole("A")), [])
  useEffect(() => () => texture.dispose(), [texture])
  const depuis = useRef(-1)
  useFrame(({ clock }) => {
    const g = tableau.current
    if (!g) return
    const s = spectacle.current
    if (!estGrosLot(s)) {
      depuis.current = -1
      g.visible = false
      return
    }
    if (depuis.current < 0) {
      depuis.current = clock.elapsedTime
      s.secousse = 1
    }
    const t = anime ? clock.elapsedTime - depuis.current : 9
    const arrive = Math.min(1, t / 0.45)
    const range = Math.max(0, Math.min(1, (t - 1.6) / 0.6))
    g.visible = true
    g.position.set(0, range * 2.35, RAYON + 1 + (1 - arrive) * 7)
    g.scale.setScalar((1.35 - range * 0.9) * (1 + (1 - arrive)))
    g.rotation.z = (1 - arrive) * 2.5 + Math.sin(t * 3) * 0.05
  })
  return (
    <group ref={tableau} visible={false}>
      <mesh>
        <boxGeometry args={[2.95, 2.25, 0.18]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <mesh position={[0, 0, 0.1]}>
        <planeGeometry args={[2.8, 2.1]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function Cadre(props: Pick<SceneProps, "spectacle" | "anime">) {
  return (
    <group>
      {/* Fond opaque derrière les rouleaux */}
      <mesh position={[0, 0, 1.4]}>
        <planeGeometry args={[FENETRE.largeur + 0.2, FENETRE.hauteur + 0.2]} />
        <meshBasicMaterial color="#0d0418" />
      </mesh>
      {[-1, 1].map((c) => (
        <group key={c}>
          <mesh position={[c * (L + 0.07), 0, AVANT]}>
            <boxGeometry args={[0.1, FENETRE.hauteur + 0.24, 0.1]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} emissive="#7a4d00" />
          </mesh>
          <mesh position={[0, c * (H + 0.07), AVANT]}>
            <boxGeometry args={[FENETRE.largeur + 0.24, 0.1, 0.1]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} emissive="#7a4d00" />
          </mesh>
          <mesh position={[c * ECART * 0.5, 0, RAYON + 0.05]}>
            <boxGeometry args={[0.08, FENETRE.hauteur, 0.05]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} emissive="#7a4d00" />
          </mesh>
        </group>
      ))}
      <Neons {...props} />
      <Lignes {...props} />
      <GrosLot {...props} />
    </group>
  )
}
