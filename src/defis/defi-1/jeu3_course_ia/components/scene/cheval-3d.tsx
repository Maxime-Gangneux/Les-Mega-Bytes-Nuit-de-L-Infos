import { useFrame, useLoader } from "@react-three/fiber"
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react"
import { AnimationMixer, Box3, BufferGeometry, Group, InstancedMesh, Material, Mesh, MeshStandardMaterial, Object3D, Vector3 } from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"

import { pointPiste } from "../../lib/piste"
import { etatA } from "../../lib/relecture"
import type { Course, Partant } from "../../types"
import { creerPastille } from "./etiquette"
import { Jockey } from "./jockey"

const MODELE = "/defi-1/jeu3-course-ia/cheval.glb"
const HAUTEUR = 2.15

type Allure = RefObject<number>

function Modele({ robe, allure }: { robe: string; allure: Allure }) {
  const gltf = useLoader(GLTFLoader, MODELE)
  const { objet, echelle, sol, ressources } = useMemo(() => {
    const copie = clone(gltf.scene)
    const crees: (Material | BufferGeometry)[] = []
    const robes = new Map<string, number>([
      ["Main", 0],
      ["Main_Light", 0.07],
      ["Main_Dark", -0.09],
      ["Muzzle", -0.13],
      ["Hair", -0.2],
    ])
    copie.traverse((noeud) => {
      if (!(noeud instanceof Mesh)) return
      noeud.castShadow = true
      noeud.receiveShadow = true
      noeud.frustumCulled = false
      // Lissage des facettes du modèle, en gardant les arêtes vives (sabots, oreilles).
      const brute = (noeud.geometry as BufferGeometry).clone()
      brute.deleteAttribute("normal")
      const soudee = mergeVertices(brute, 1e-4)
      brute.dispose()
      const lisse = toCreasedNormals(soudee, Math.PI / 2.6)
      if (lisse !== soudee) soudee.dispose()
      noeud.geometry = lisse
      crees.push(lisse)
      const habiller = (m: Material) => {
        if (!(m instanceof MeshStandardMaterial)) return m
        const copieMatiere = m.clone()
        const nuance = robes.get(m.name)
        if (nuance !== undefined) copieMatiere.color.set(robe).offsetHSL(0, 0, nuance)
        copieMatiere.metalness = 0.05
        copieMatiere.roughness = m.name === "Hair" ? 0.85 : 0.52
        crees.push(copieMatiere)
        return copieMatiere
      }
      noeud.material = Array.isArray(noeud.material) ? noeud.material.map(habiller) : habiller(noeud.material)
    })
    // Les os doivent être à jour pour mesurer un maillage animé.
    copie.updateMatrixWorld(true)
    const boite = new Box3().setFromObject(copie)
    const e = HAUTEUR / (boite.getSize(new Vector3()).y || 1)
    return { objet: copie, echelle: e, sol: -boite.min.y * e, ressources: crees }
  }, [gltf, robe])

  useEffect(() => () => ressources.forEach((r) => r.dispose()), [ressources])

  const mixeur = useMemo(() => new AnimationMixer(objet), [objet])
  const actions = useMemo(() => {
    const action = (nom: string) => {
      const clip = gltf.animations.find((a) => a.name === nom)
      return clip ? mixeur.clipAction(clip) : null
    }
    return { galop: action("Gallop"), repos: action("Idle") }
  }, [gltf, mixeur])

  useEffect(() => {
    actions.galop?.play()
    actions.repos?.play()
    return () => void mixeur.stopAllAction()
  }, [actions, mixeur])

  useFrame((_, delta) => {
    const v = allure.current
    const part = Math.min(1, v / 3)
    actions.galop?.setEffectiveWeight(part).setEffectiveTimeScale(Math.max(0.6, v / 4.7))
    actions.repos?.setEffectiveWeight(1 - part)
    mixeur.update(Math.min(delta, 0.1))
  })

  return <primitive object={objet} scale={echelle} position={[0, sol, 0]} />
}

function Remplacant({ robe }: { robe: string }) {
  return (
    <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <capsuleGeometry args={[0.35, 1.1, 4, 12]} />
      <meshStandardMaterial color={robe} />
    </mesh>
  )
}

/** Si le modèle ne se charge pas, le cheval reste visible. */
class SecoursModele extends Component<{ repli: ReactNode; children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false }
  static getDerivedStateFromError() {
    return { erreur: true }
  }
  render() {
    return this.state.erreur ? this.props.repli : this.props.children
  }
}

const GRAINS = 18

/** Poussière soulevée par les sabots. */
function Poussiere({ allure }: { allure: Allure }) {
  const nuage = useRef<InstancedMesh>(null)
  const repere = useMemo(() => new Object3D(), [])
  useFrame(({ clock }) => {
    const m = nuage.current
    if (!m) return
    const force = Math.min(1, allure.current / 7)
    for (let i = 0; i < GRAINS; i++) {
      const age = (clock.elapsedTime * 1.8 + i / GRAINS) % 1
      repere.position.set(Math.sin(i * 7.3) * 0.45 * (0.4 + age), 0.15 + age * 0.8, -0.8 - age * 2.6)
      repere.scale.setScalar(force * (0.05 + age * 0.17) * (1 - age * 0.6))
      repere.updateMatrix()
      m.setMatrixAt(i, repere.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={nuage} args={[undefined, undefined, GRAINS]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 5]} />
      <meshBasicMaterial color="#c9a077" transparent opacity={0.3} depthWrite={false} />
    </instancedMesh>
  )
}

type Props = {
  partant: Partant
  indice: number
  course: Course | null
  tempsRef: RefObject<number>
  choisi: boolean
  effets: boolean
}

export function Cheval3D({ partant, indice, course, tempsRef, choisi, effets }: Props) {
  const groupe = useRef<Group>(null)
  const fleche = useRef<Group>(null)
  const allure = useRef(0)
  const pastille = useMemo(() => creerPastille(partant.numero, partant.casaque), [partant])
  useEffect(() => () => pastille.dispose(), [pastille])

  useFrame(({ clock }) => {
    const g = groupe.current
    if (!g) return
    const t = tempsRef.current
    const etat = course && t > 0 ? etatA(course, indice, t) : { s: 0, couloir: partant.couloirDepart, v: 0 }
    allure.current = etat.v
    const p = pointPiste(etat.s - 1.1, etat.couloir)
    g.position.set(p.x, 0, p.z)
    g.rotation.y = p.cap
    if (fleche.current) fleche.current.position.y = 3.4 + Math.sin(clock.elapsedTime * 4) * 0.12
  })

  return (
    <group ref={groupe}>
      <SecoursModele repli={<Remplacant robe={partant.robe} />}>
        <Suspense fallback={<Remplacant robe={partant.robe} />}>
          <Modele robe={partant.robe} allure={allure} />
        </Suspense>
      </SecoursModele>
      {/* Tapis et selle */}
      <mesh position={[0, 1.27, -0.1]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.62]} castShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.5, 20]} />
        <meshStandardMaterial color={partant.casaque} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.45, -0.07]} scale={[0.2, 0.07, 0.27]}>
        <sphereGeometry args={[1, 18, 10]} />
        <meshStandardMaterial color="#3a2214" roughness={0.35} />
      </mesh>
      <Jockey casaque={partant.casaque} allure={allure} phase={indice * 1.7} />
      {effets && <Poussiere allure={allure} />}
      <sprite position={[0, 2.8, 0]} scale={choisi ? [0.5, 0.5, 1] : [0.34, 0.34, 1]}>
        <spriteMaterial map={pastille} />
      </sprite>
      {choisi && (
        <>
          <group ref={fleche} position={[0, 3.4, 0]}>
            <mesh rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.26, 0.45, 4]} />
              <meshBasicMaterial color="#fbbf24" />
            </mesh>
          </group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[1.05, 1.3, 32]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
          </mesh>
        </>
      )}
    </group>
  )
}
