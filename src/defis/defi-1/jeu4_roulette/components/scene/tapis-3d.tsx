"use client"

import { memo, useEffect, useMemo, type RefObject } from "react"
import type { Group } from "three"

import { EMPLACEMENTS } from "../../lib/emplacements"
import type { Mise } from "../../lib/mises"
import { CENTRE_Z, HAUTEUR, LARGEUR, cibleEmplacement, zoneNumero } from "../../lib/tapis"
import { Jeton3D, useTexturesJetons } from "./jetons-3d"
import { creerTextureTapis } from "./texture-tapis"

export type TapisProps = {
  mises: readonly Mise[]
  /** Numéros à éclairer (survol d'une mise, ou numéro gagnant). */
  surbrillance: readonly number[]
  /** Reçoit le groupe des cibles de clic (utilisé par le lancer de rayon). */
  cibles: RefObject<Group | null>
}

const CIBLES = EMPLACEMENTS.map(cibleEmplacement)
const POSITIONS_CHIFFRES = Array.from({ length: 38 }, (_, n) => zoneNumero(n))

/** Cibles de clic : invisibles, les plus petites sont au-dessus donc prioritaires. Rendues une seule fois. */
const Cibles = memo(function Cibles({ cibles }: { cibles: RefObject<Group | null> }) {
  return (
    <group ref={cibles}>
      {CIBLES.map((c) => (
        <mesh key={c.id} position={[c.x, c.y, c.z]} rotation={[-Math.PI / 2, 0, 0]} userData={{ id: c.id }}>
          <planeGeometry args={[c.largeur, c.profondeur]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
})

export function Tapis3D({ mises, surbrillance, cibles }: TapisProps) {
  const tapis = useMemo(() => creerTextureTapis(), [])
  useEffect(() => () => tapis?.dispose(), [tapis])

  const texturesJetons = useTexturesJetons()

  const allumes = new Set(surbrillance)

  return (
    <group>
      {/* Feutre */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, CENTRE_Z]}>
        <planeGeometry args={[LARGEUR, HAUTEUR]} />
        <meshStandardMaterial map={tapis ?? undefined} color={tapis ? "#ffffff" : "#0b5d34"} roughness={0.9} />
      </mesh>

      {/* Surbrillance : cases couvertes par la mise survolée, ou numéro gagnant */}
      {POSITIONS_CHIFFRES.map((z, n) =>
        allumes.has(n) ? (
          <mesh key={`s${n}`} rotation={[-Math.PI / 2, 0, 0]} position={[z.x, 0.002, z.z]}>
            <planeGeometry args={[z.largeur * 0.96, z.profondeur * 0.96]} />
            <meshBasicMaterial color="#ffe08a" transparent opacity={0.45} depthWrite={false} />
          </mesh>
        ) : null
      )}

      <Cibles cibles={cibles} />

      {/* Jetons posés */}
      {mises.map((mise) => {
        const cible = CIBLES.find((c) => c.id === mise.emplacement)
        if (!cible) return null
        return (
          <group key={mise.emplacement} position={[cible.x, 0.02, cible.z]}>
            {mise.jetons.slice(-16).map((valeur, i) => (
              <group key={i} position={[0, i * 0.045, 0]}>
                <Jeton3D valeur={valeur} textures={texturesJetons} />
              </group>
            ))}
          </group>
        )
      })}
    </group>
  )
}
