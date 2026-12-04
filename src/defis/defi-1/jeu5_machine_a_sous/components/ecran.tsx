"use client"

import dynamic from "next/dynamic"
import { Component, type ReactNode } from "react"

import type { SceneProps } from "./scene/etat"

const Chargement = () => <p className="flex h-full items-center justify-center text-sm">La machine s&apos;allume…</p>

const SceneMachine = dynamic(() => import("./scene/scene-machine"), { ssr: false, loading: Chargement })
const Scene2D = dynamic(() => import("./scene-2d"), { ssr: false, loading: Chargement })

class Secours extends Component<{ repli: ReactNode; children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false }
  static getDerivedStateFromError() {
    return { erreur: true }
  }
  render() {
    return this.state.erreur ? this.props.repli : this.props.children
  }
}

export function Ecran({ mode3d, angles, ...scene }: SceneProps & { mode3d: boolean | null; angles: number[] }) {
  if (mode3d === null) return <Chargement />
  const plat = <Scene2D bande={scene.bande} angles={angles} />
  if (!mode3d) return plat
  return (
    <Secours repli={plat}>
      <SceneMachine {...scene} />
    </Secours>
  )
}
