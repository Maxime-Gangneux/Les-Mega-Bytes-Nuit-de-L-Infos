"use client"

import { useEffect, useMemo } from "react"
import type { CanvasTexture } from "three"

import { creerTextureJeton } from "./texture-tapis"

/** Couleurs des jetons 3D (les mêmes que `components/jeton.tsx`) ; la valeur est aussi écrite dessus. */
export const STYLES_JETONS: Record<number, { fond: string; bord: string }> = {
  10: { fond: "#1d4ed8", bord: "#ffffff" },
  50: { fond: "#dc2626", bord: "#ffffff" },
  100: { fond: "#15803d", bord: "#fde68a" },
  500: { fond: "#18181b", bord: "#fbbf24" },
}

export type TexturesJetons = Record<string, CanvasTexture | null>

/** Une texture de dessus par valeur de jeton, libérée au démontage. */
export function useTexturesJetons(): TexturesJetons {
  const textures = useMemo<TexturesJetons>(
    () => Object.fromEntries(Object.entries(STYLES_JETONS).map(([v, s]) => [v, creerTextureJeton(Number(v), s.fond, s.bord)])),
    []
  )
  useEffect(() => () => Object.values(textures).forEach((t) => t?.dispose()), [textures])
  return textures
}

type JetonProps = { valeur: number; textures: TexturesJetons; rayon?: number; epaisseur?: number }

/** Un jeton : cylindre aux flancs colorés, dessus numéroté. */
export function Jeton3D({ valeur, textures, rayon = 0.17, epaisseur = 0.04 }: JetonProps) {
  const s = STYLES_JETONS[valeur] ?? STYLES_JETONS[10]
  return (
    <mesh>
      <cylinderGeometry args={[rayon, rayon, epaisseur, 28]} />
      <meshStandardMaterial attach="material-0" color={s.fond} roughness={0.45} />
      <meshStandardMaterial attach="material-1" map={textures[valeur] ?? undefined} color="#ffffff" roughness={0.45} />
      <meshStandardMaterial attach="material-2" color={s.fond} roughness={0.45} />
    </mesh>
  )
}
