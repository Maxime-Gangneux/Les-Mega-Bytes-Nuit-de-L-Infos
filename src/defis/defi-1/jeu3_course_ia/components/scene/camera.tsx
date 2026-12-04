/** Réalisation « télévision » : la caméra suit la course et change de plan. */
import { useFrame, useThree } from "@react-three/fiber"
import { useMemo, useRef, type RefObject } from "react"
import { PerspectiveCamera, Vector3 } from "three"

import { LONGUEUR, pointPiste } from "../../lib/piste"
import { etatA } from "../../lib/relecture"
import type { Course } from "../../types"

type Props = { course: Course | null; tempsRef: RefObject<number>; pari: number | null; fixe: boolean }

export function Realisation({ course, tempsRef, pari, fixe }: Props) {
  const taille = useThree((e) => e.size)
  const vise = useMemo(() => new Vector3(), [])
  const position = useMemo(() => new Vector3(), [])
  const cible = useMemo(() => new Vector3(), [])
  const planPrecedent = useRef("")

  useFrame(({ camera, clock }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const t = Math.max(0, tempsRef.current)
    let meneur = 0
    let moyenne = 0
    if (course) {
      const positions = course.images[0].map((_, i) => etatA(course, i, t).s)
      meneur = Math.max(...positions)
      moyenne = positions.reduce((a, b) => a + b, 0) / positions.length
      // En course, le regard penche vers le cheval du joueur.
      if (pari !== null) moyenne = moyenne * 0.4 + positions[pari] * 0.6
    }
    const f = meneur / LONGUEUR
    const centre = meneur * 0.55 + moyenne * 0.45

    let nom = "lateral"
    if (fixe) nom = "fixe"
    else if (!course) nom = "presentation"
    else if (tempsRef.current < 0.6) nom = "depart"
    else if (f < 0.26) nom = "lateral"
    else if (f < 0.46) nom = "face"
    else if (f < 0.62) nom = "helico"
    else if (f < 0.8) nom = "poursuite"
    else if (f < 0.965) nom = "final"
    else if (f < 1.05) nom = "poteau"
    else nom = "lateral"

    const placer = (sCam: number, lCam: number, y: number, sVise: number, lVise = 0, yVise = 1.2) => {
      const a = pointPiste(sCam, lCam)
      const b = pointPiste(sVise, lVise)
      position.set(a.x, y, a.z)
      cible.set(b.x, yVise, b.z)
    }

    if (nom === "fixe") {
      position.set(0, 58, 50)
      cible.set(0, 0, 4)
    } else if (nom === "presentation") {
      const a = Math.sin(clock.elapsedTime * 0.25)
      placer(7.5 + a * 1.5, -3.6 + a * 0.5, 3.9, -2, 0.6)
    } else if (nom === "depart") placer(8.5, -4.2, 2.8, -2, 0.6)
    else if (nom === "lateral") placer(centre + 2, -10, 3.6, centre)
    else if (nom === "face") placer(meneur + 10, -3.5, 2.7, centre - 1)
    else if (nom === "helico") placer(centre - 9, -13, 14, centre + 3)
    else if (nom === "poursuite") placer(centre - 9, -2, 4.4, centre + 4)
    else if (nom === "final") placer(meneur + 4.5, -8.5, 2.2, meneur - 2.5)
    else placer(LONGUEUR + 6.5, -3.8, 3.4, LONGUEUR - 2.5)

    // Coupe franche au changement de plan, puis suivi amorti.
    const coupe = planPrecedent.current !== nom
    planPrecedent.current = nom
    const k = coupe ? 1 : 1 - Math.exp(-delta * 7)
    camera.position.lerp(position, k)
    vise.lerp(cible, k)
    camera.lookAt(vise)

    const aspect = taille.width / Math.max(1, taille.height)
    const fov = nom === "fixe" ? 52 : 46
    const ajuste = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, 1.5 / aspect)) * 180) / Math.PI
    if (Math.abs(camera.fov - ajuste) > 0.1) {
      camera.fov = ajuste
      camera.updateProjectionMatrix()
    }
  })
  return null
}
