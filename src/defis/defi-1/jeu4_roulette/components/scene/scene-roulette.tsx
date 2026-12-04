"use client"

/** Un seul canvas par jeu, fond transparent : seuls la roue et la bille sont dessinés. */
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, type MutableRefObject } from "react"
import { LatheGeometry, Raycaster, Vector2, Vector3, type Group, type Mesh } from "three"

import { NB_CASES, ORDRE_ROUE } from "../../data/roue"
import type { Mise } from "../../lib/mises"
import { CENTRE_Z, LARGEUR } from "../../lib/tapis"
import {
  FENETRE_TAPE,
  HAUTEUR_ALVEOLES,
  PAS_CASE,
  RAYON_ALVEOLES,
  construireTrajectoire,
  type Trajectoire,
} from "../../lib/trajectoire"
import { creerTextureRoue } from "./texture-roue"
import { Jeton3D, useTexturesJetons } from "./jetons-3d"
import { Tapis3D } from "./tapis-3d"

/** Demande de lancement : un nouvel `id` relance la bille vers la case `indexCase` de `ORDRE_ROUE`. */
export type Lancement = { id: number; indexCase: number; graine: number }

/** Lien entre la page et la scène : trouve l'emplacement du tapis situé sous un point de l'écran. */
export type Pont = {
  /** Emplacement du tapis sous un point de l'écran. */
  trouver: (clientX: number, clientY: number) => string | null
}

/** Commande de la scène : relance la bille (tape). Renvoie false si la tape n'est plus possible. */
export type Commande = {
  relancer: (cible: { indexCase: number; graine: number }) => boolean
}

/** Jeton jeté sur la roue : il vole, rebondit et se pose sur l'alvéole `numero`, tirée avant l'animation. */
export type JetonLance = { id: number; numero: number; valeur: number }

/** Position de la roue dans la scène : derrière le tapis. */
const ROUE = { x: 0, z: -6.2 }

export type SceneRoulette = {
  lancement: Lancement | null
  /** `tapis` pendant les mises, `roue` pendant le tirage. */
  vue: "tapis" | "roue"
  mises: readonly Mise[]
  surbrillance: readonly number[]
  /** Jeton lancé sur la roue (reste posé dans son alvéole tant qu'il est présent). */
  jeton: JetonLance | null
  /** Appelé quand le jeton est posé : la bille peut partir. */
  onJetonPose?: (id: number) => void
  pont: MutableRefObject<Pont | null>
  /** Bille qui passe un séparateur (`vitesse` de 0 à 1) et chute dans son alvéole. */
  onTic?: (vitesse: number) => void
  onChute?: () => void
  /** Un tour est en cours (la bille est cachée tant qu'elle n'est pas lancée). */
  tourEnCours: boolean
  commande: MutableRefObject<Commande | null>
  /** La bille tourne encore assez vite pour qu'on puisse taper. */
  onTapePossible?: (possible: boolean) => void
  /** La bille part (une fois la caméra sur la roue) : c'est le bon moment pour le son du lancer. */
  onBilleLancee?: (id: number) => void
  /** Le jeton s'envole, puis touche la roue. */
  onJetonVol?: (id: number) => void
  onJetonImpact?: (id: number) => void
  /** Appelé une fois, quand la bille est arrêtée dans sa case. */
  onFin?: (id: number) => void
  visible: boolean
  mouvementReduit: boolean
  className?: string
}

const VITESSE_REPOS = 0.15

/** Cuvette en bois : sol de la roue, piste inclinée de la bille, rebord. */
function Cuvette() {
  const geometrie = useMemo(() => {
    const profil = [
      [0, 0], [1.0, 0.0], [1.05, 0.03], [1.3, 0.16], [1.45, 0.3], [1.5, 0.36], [1.58, 0.36], [1.64, 0.0],
    ].map(([x, y]) => new Vector2(x, y))
    return new LatheGeometry(profil, 96)
  }, [])
  useEffect(() => () => geometrie.dispose(), [geometrie])
  return (
    <mesh geometry={geometrie}>
      <meshStandardMaterial color="#5b3a1d" roughness={0.45} metalness={0.15} side={2} />
    </mesh>
  )
}

/** Partie tournante : disque des alvéoles, séparateurs, moyeu. */
function Roue({
  groupe, halo, jetonRef, jeton,
}: {
  groupe: React.RefObject<Group | null>
  halo: React.RefObject<Mesh | null>
  jetonRef: React.RefObject<Group | null>
  jeton: JetonLance | null
}) {
  const texture = useMemo(() => creerTextureRoue(), [])
  const texturesJetons = useTexturesJetons()

  useEffect(() => () => texture?.dispose(), [texture])
  const separateurs = useMemo(
    () =>
      Array.from({ length: NB_CASES }, (_, i) => {
        const a = i * PAS_CASE + PAS_CASE / 2
        return { a, x: Math.cos(a) * 0.775, z: -Math.sin(a) * 0.775 }
      }),
    []
  )
  return (
    <group ref={groupe}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
        <circleGeometry args={[1.0, 96]} />
        <meshStandardMaterial map={texture ?? undefined} color={texture ? "#ffffff" : "#444"} roughness={0.5} />
      </mesh>
      {separateurs.map((s, i) => (
        <mesh key={i} position={[s.x, 0.062, s.z]} rotation={[0, s.a, 0]}>
          <boxGeometry args={[0.45, 0.035, 0.012]} />
          <meshStandardMaterial color="#d9b24a" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 0.12, 0]}>
        <coneGeometry args={[0.5, 0.2, 48]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <sphereGeometry args={[0.07, 24, 16]} />
        <meshStandardMaterial color="#e6c15a" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* Jeton jeté : sa position est pilotée image par image (vol, rebonds, pose) */}
      <group ref={jetonRef} visible={false}>
        {jeton && <Jeton3D valeur={jeton.valeur} textures={texturesJetons} rayon={0.058} epaisseur={0.03} />}
      </group>
      <mesh ref={halo} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.07, 0.115, 32]} />
        <meshBasicMaterial color="#ffe08a" transparent opacity={0.95} />
      </mesh>
    </group>
  )
}

type Chrono = {
  angle: number
  vitesse: number
  idLance: number
  traj: Trajectoire | null
  t: number
  fini: boolean
  /** Temps écoulé depuis l'arrêt de la bille (pour ramener la caméra). */
  apres: number
  /** La bille a été lancée pendant le tour en cours. */
  lanceCeTour: boolean
  duree: number
  taps: number
}

function Mouvement({
  lancement, onFin, mouvementReduit, vue, onTic, onChute, jeton, onJetonPose, roue, tourEnCours, onBilleLancee, onJetonVol, onJetonImpact, commande, onTapePossible,
}: Pick<
  SceneRoulette,
  "lancement" | "onFin" | "mouvementReduit" | "vue" | "onTic" | "onChute" | "jeton" | "onJetonPose" | "tourEnCours" | "onBilleLancee" | "onJetonVol" | "onJetonImpact" | "commande" | "onTapePossible"
> & {
  roue: MutableRefObject<Group | null>
}) {
  const jetonRef = useRef<Group>(null)
  const vol = useRef<{ id: number; t: number; debut: Vector3; fin: Vector3; fini: boolean; impact: boolean } | null>(null)
  const surJetonPose = useRef(onJetonPose)
  const surBille = useRef(onBilleLancee)
  const surVol = useRef(onJetonVol)
  const surImpact = useRef(onJetonImpact)
  const tourPrecedent = useRef(false)
  const surTapePossible = useRef(onTapePossible)
  const tapePossiblePrecedent = useRef(false)
  const bille = useRef<Mesh>(null)
  const halo = useRef<Mesh>(null)
  const chrono = useRef<Chrono>({ angle: 0, vitesse: VITESSE_REPOS, idLance: 0, traj: null, t: 0, fini: true, apres: 0, lanceCeTour: false, duree: 8, taps: 0 })
  const surFin = useRef(onFin)
  const surTic = useRef(onTic)
  const surChute = useRef(onChute)
  const melange = useRef(0) // 0 : vue du tapis, 1 : vue de la roue
  const suivi = useRef({ k: NaN, rel: 0, chute: false })
  useEffect(() => {
    surFin.current = onFin
    surTic.current = onTic
    surChute.current = onChute
    surJetonPose.current = onJetonPose
    surBille.current = onBilleLancee
    surVol.current = onJetonVol
    surImpact.current = onJetonImpact
    surTapePossible.current = onTapePossible
  }, [onFin, onTic, onChute, onJetonPose, onBilleLancee, onJetonVol, onJetonImpact, onTapePossible])

  // Tape : la bille repart de sa position, en sens inverse et plus fort, vers une case tirée à nouveau.
  useEffect(() => {
    commande.current = {
      relancer: (cible) => {
        const c = chrono.current
        if (!c.traj || c.fini || c.t > FENETRE_TAPE * c.traj.duree) return false
        const e = c.traj.etatA(c.t)
        c.taps += 1
        c.traj = construireTrajectoire({
          indexCase: cible.indexCase,
          graine: cible.graine,
          angleRoueDepart: e.angleRoue,
          vitesseRoue: c.traj.vitesseRoueA(c.t),
          duree: c.duree,
          reprise: { relDepart: e.angleBille - e.angleRoue, sens: c.traj.sens === 1 ? -1 : 1, tours: 5 + c.taps * 1.2 },
        })
        c.t = 0
        suivi.current = { k: NaN, rel: 0, chute: false }
        return true
      },
    }
    return () => {
      commande.current = null
    }
  }, [commande])

  useFrame((etat, dtBrut) => {
    const dt = Math.min(dtBrut, 0.05)
    const c = chrono.current

    // Début de tour : la bille et son anneau disparaissent, la roue repart seule.
    if (tourEnCours !== tourPrecedent.current) {
      tourPrecedent.current = tourEnCours
      if (tourEnCours) c.lanceCeTour = false
    }
    // Les animations attendent que la caméra soit arrivée sur la roue, pour que tout soit vu et entendu au bon moment.
    const cameraSurRoue = melange.current > 0.9

    if (lancement && lancement.id !== c.idLance && cameraSurRoue) {
      c.idLance = lancement.id
      c.lanceCeTour = true
      surBille.current?.(lancement.id)
      c.traj = construireTrajectoire({
        indexCase: lancement.indexCase,
        graine: lancement.graine,
        angleRoueDepart: c.angle,
        duree: mouvementReduit ? 4 : 8,
      })
      c.duree = mouvementReduit ? 4 : 8
      c.taps = 0
      c.t = 0
      c.fini = false
      c.apres = 0
      suivi.current = { k: NaN, rel: 0, chute: false }
      if (halo.current) halo.current.visible = false
    }

    let progression = 0
    if (c.traj && !c.fini) {
      c.t += dt
      const e = c.traj.etatA(c.t)
      c.angle = e.angleRoue
      progression = c.t / c.traj.duree
      // Sons : tic à chaque séparateur franchi dans la zone des alvéoles, chute au contact de la roue.
      const rel = e.angleBille - e.angleRoue
      if (e.rayon < 1.02) {
        if (!suivi.current.chute) {
          suivi.current.chute = true
          surChute.current?.()
        }
        const k = Math.floor(rel / PAS_CASE)
        if (k !== suivi.current.k) {
          if (!Number.isNaN(suivi.current.k)) {
            surTic.current?.(Math.min(1, Math.abs(rel - suivi.current.rel) / Math.max(dt, 0.001) / 14))
          }
          suivi.current.k = k
        }
      }
      suivi.current.rel = rel
      if (bille.current) {
        bille.current.visible = true
        bille.current.position.set(Math.cos(e.angleBille) * e.rayon, e.hauteur, -Math.sin(e.angleBille) * e.rayon)
      }
      if (c.t >= c.traj.duree) {
        c.fini = true
        c.vitesse = c.traj.vitesseFinale
        surFin.current?.(c.idLance)
      }
    } else {
      c.vitesse += (VITESSE_REPOS - c.vitesse) * Math.min(1, dt * 0.6)
      c.angle += c.vitesse * dt
      c.apres += dt
      // La bille reste dans sa case le temps du résultat, puis disparaît : jamais posée sans raison avant un lancer.
      const montrer = c.traj !== null && c.apres < 3 && (c.lanceCeTour || !tourEnCours)
      if (bille.current) bille.current.visible = montrer
      if (c.traj && bille.current && montrer) {
        const a = c.angle + c.traj.angleCase
        bille.current.position.set(Math.cos(a) * RAYON_ALVEOLES, HAUTEUR_ALVEOLES + 0.035, -Math.sin(a) * RAYON_ALVEOLES)
      }
      if (halo.current) {
        halo.current.visible = montrer && c.fini
        if (c.traj) halo.current.position.set(Math.cos(c.traj.angleCase) * RAYON_ALVEOLES, 0.075, -Math.sin(c.traj.angleCase) * RAYON_ALVEOLES)
      }
    }
    if (roue.current) roue.current.rotation.y = c.angle

    // Le bouton « taper » n'est actif que tant que la bille tourne vite sur la piste.
    const tapePossible = c.traj !== null && !c.fini && c.t <= FENETRE_TAPE * c.traj.duree
    if (tapePossible !== tapePossiblePrecedent.current) {
      tapePossiblePrecedent.current = tapePossible
      surTapePossible.current?.(tapePossible)
    }

    // Jeton jeté : vol en arc depuis l'avant de la scène, rebonds, puis il reste posé et tourne avec la roue.
    if (jeton && jeton.id !== vol.current?.id && roue.current && jetonRef.current && cameraSurRoue) {
      const a = ORDRE_ROUE.indexOf(jeton.numero) * PAS_CASE
      const fin = new Vector3(Math.cos(a) * RAYON_ALVEOLES, 0.09, -Math.sin(a) * RAYON_ALVEOLES)
      const centre = roue.current.getWorldPosition(new Vector3())
      const debut = roue.current.worldToLocal(new Vector3(centre.x + 0.3, centre.y + 1.1, centre.z + 2.6))
      vol.current = { id: jeton.id, t: 0, debut, fin, fini: false, impact: false }
      jetonRef.current.visible = true
      surVol.current?.(jeton.id)
    }
    if (!jeton && vol.current) {
      vol.current = null
      if (jetonRef.current) jetonRef.current.visible = false
    }
    const v = vol.current
    if (v && jetonRef.current && roue.current) {
      v.t += dt
      const DUREE_VOL = mouvementReduit ? 0.4 : 1.1
      const DUREE_REBOND = mouvementReduit ? 0 : 0.7
      const u = Math.min(1, v.t / DUREE_VOL)
      const e = 1 - Math.pow(1 - u, 2)
      const g = jetonRef.current
      g.position.lerpVectors(v.debut, v.fin, e)
      g.position.y += Math.sin(Math.PI * u) * 0.9 * (1 - 0.3 * u)
      g.rotation.x = (1 - u) * 14
      g.rotation.z = (1 - u) * 9
      if (u >= 1) {
        if (!v.impact) {
          v.impact = true
          surImpact.current?.(v.id)
        }
        const s = DUREE_REBOND > 0 ? Math.min(1, (v.t - DUREE_VOL) / DUREE_REBOND) : 1
        const env = Math.pow(1 - s, 2)
        g.position.copy(v.fin)
        g.position.y += 0.11 * env * Math.abs(Math.sin(3 * Math.PI * s))
        g.rotation.x = 0.4 * env * Math.sin(5 * Math.PI * s)
        g.rotation.z = 0
        if (s >= 1 && !v.fini) {
          v.fini = true
          surJetonPose.current?.(v.id)
        }
      }
    }

    // Caméra : vue du tapis pendant les mises, vue de la roue pendant le tirage (avec rapprochement final).
    const zoom = c.fini ? Math.max(0, 1 - c.apres / 1.5) * (c.traj ? 0.6 : 0) : Math.max(0, (progression - 0.65) / 0.35)
    melange.current += ((vue === "roue" ? 1 : 0) - melange.current) * Math.min(1, dt * 2.5)
    const m = melange.current
    const aspect = etat.size.width / Math.max(1, etat.size.height)
    const distance = Math.max(8, (LARGEUR * 1.06) / (2 * Math.tan((34 / 2) * (Math.PI / 180)) * aspect))
    const elevation = (68 * Math.PI) / 180
    const regardTapis = { x: 0, y: 0, z: CENTRE_Z + 0.9 }
    const posTapis = { x: 0, y: distance * Math.sin(elevation), z: regardTapis.z + distance * Math.cos(elevation) }
    const regardRoue = { x: ROUE.x, y: 0.05, z: ROUE.z }
    const posRoue = { x: ROUE.x, y: 3.0 - 0.9 * zoom, z: ROUE.z + 2.7 - 0.7 * zoom }
    const k = Math.min(1, dt * 4)
    const cible = {
      x: posTapis.x + (posRoue.x - posTapis.x) * m,
      y: posTapis.y + (posRoue.y - posTapis.y) * m,
      z: posTapis.z + (posRoue.z - posTapis.z) * m,
    }
    etat.camera.position.x += (cible.x - etat.camera.position.x) * k
    etat.camera.position.y += (cible.y - etat.camera.position.y) * k
    etat.camera.position.z += (cible.z - etat.camera.position.z) * k
    etat.camera.lookAt(
      regardTapis.x + (regardRoue.x - regardTapis.x) * m,
      regardTapis.y + (regardRoue.y - regardTapis.y) * m,
      regardTapis.z + (regardRoue.z - regardTapis.z) * m
    )
  })

  return (
    <>
      <Roue groupe={roue} halo={halo} jetonRef={jetonRef} jeton={jeton} />
      <mesh ref={bille} visible={false}>
        <sphereGeometry args={[0.035, 24, 16]} />
        <meshStandardMaterial color="#f5f5f0" metalness={0.2} roughness={0.15} />
      </mesh>
    </>
  )
}

/** Lancer de rayon : renvoie l'identifiant de l'emplacement du tapis sous un point de l'écran. */
function RayonTapis({ pont, cibles }: { pont: MutableRefObject<Pont | null>; cibles: MutableRefObject<Group | null> }) {
  const { camera, gl } = useThree()
  useEffect(() => {
    const rayon = new Raycaster()
    const pointeur = new Vector2()
    pont.current = {
      trouver: (clientX, clientY) => {
        const r = gl.domElement.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) return null
        pointeur.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
        rayon.setFromCamera(pointeur, camera)
        const touches = rayon.intersectObjects(cibles.current?.children ?? [], false)
        const id = touches[0]?.object.userData.id
        return typeof id === "string" ? id : null
      },
    }
    return () => {
      pont.current = null
    }
  }, [camera, gl, pont, cibles])
  return null
}

export default function SceneRoulette({
  lancement, onFin, visible, mouvementReduit, className, vue, mises, surbrillance, jeton, onJetonPose, pont, onTic, onChute,
  tourEnCours, onBilleLancee, onJetonVol, onJetonImpact, commande, onTapePossible,
}: SceneRoulette) {
  const cibles = useRef<Group | null>(null)
  const roue = useRef<Group | null>(null)
  return (
    <Canvas
      className={className}
      frameloop={visible ? "always" : "never"}
      dpr={[1, 2]}
      camera={{ position: [0, 9, 6], fov: 34, near: 0.1, far: 80 }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 8, 4]} intensity={2.2} />
      <pointLight position={[ROUE.x, 1.5, ROUE.z]} intensity={4} color="#ffd58a" />
      <group position={[ROUE.x, 0, ROUE.z]}>
        <Cuvette />
        <Mouvement
          lancement={lancement} onFin={onFin} mouvementReduit={mouvementReduit} vue={vue} onTic={onTic} onChute={onChute}
          jeton={jeton} onJetonPose={onJetonPose} roue={roue}
          tourEnCours={tourEnCours} onBilleLancee={onBilleLancee} onJetonVol={onJetonVol} onJetonImpact={onJetonImpact}
          commande={commande} onTapePossible={onTapePossible}
        />
      </group>
      <Tapis3D mises={mises} surbrillance={surbrillance} cibles={cibles} />
      <RayonTapis pont={pont} cibles={cibles} />
    </Canvas>
  )
}
