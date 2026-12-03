"use client"

import dynamic from "next/dynamic"
import { Component, type ReactNode } from "react"

import type { SceneProps } from "./scene/scene-course"
import { Vue2D } from "./vue-2d"

const Chargement = () => (
  <p className="flex h-full items-center justify-center text-sm text-emerald-100">Chargement de la 3D…</p>
)

const SceneCourse = dynamic(() => import("./scene/scene-course"), { ssr: false, loading: Chargement })

class Secours extends Component<{ repli: ReactNode; children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false }
  static getDerivedStateFromError() {
    return { erreur: true }
  }
  render() {
    return this.state.erreur ? this.props.repli : this.props.children
  }
}

type Props = SceneProps & { temps: number; mode3d: boolean | null }

export function Piste({ temps, mode3d, ...scene }: Props) {
  if (mode3d === null) return <Chargement />
  const plan = <Vue2D partants={scene.partants} course={scene.course} temps={temps} pari={scene.pari} />
  if (!mode3d) return plan
  return (
    <Secours
      repli={
        <div className="relative h-full">
          {plan}
          <p role="alert" className="absolute inset-x-0 top-0 bg-black/70 p-2 text-center text-xs text-white">
            La 3D n&apos;a pas pu démarrer : affichage en 2D.
          </p>
        </div>
      }
    >
      <SceneCourse {...scene} />
    </Secours>
  )
}
