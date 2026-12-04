import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { Group, Mesh, MeshBasicMaterial, Plane, Vector3 } from "three"

import { PAS } from "../../lib/animation"
import type { Symbole } from "../../types"
import { dessinerSymbole, NOMBRE_DECHETS, textureDe, TOUS } from "./dessins"
import { lisser, progresEffet, type SceneProps } from "./etat"

export const HAUTEUR = 1.14
export const RAYON = HAUTEUR / (2 * Math.tan(PAS / 2))
export const ECART = 1.72
/** Partie visible des rouleaux : le reste est découpé. */
export const FENETRE = { largeur: ECART * 3, hauteur: 3.3 }

export function Rouleaux({ spectacle, bande, anime }: Omit<SceneProps, "visible">) {
  const racine = useRef<Group>(null)
  /** Plans de découpe haut et bas, qui suivent la machine quand elle bascule. */
  const decoupe = useMemo(() => [new Plane(), new Plane()], [])
  const repere = useMemo(() => ({ normale: new Vector3(), point: new Vector3() }), [])
  const matieres = useMemo(() => {
    const matiere = (s: Symbole, chat: boolean, variante = 0) =>
      new MeshBasicMaterial({ map: textureDe(dessinerSymbole(s, chat, variante)), toneMapped: false, clippingPlanes: decoupe })
    const creer = (chat: boolean) => Object.fromEntries(TOUS.map((s) => [s, matiere(s, chat)])) as Record<Symbole, MeshBasicMaterial>
    const dechets = Array.from({ length: NOMBRE_DECHETS }, (_, i) => matiere("X", false, i))
    return { normal: creer(false), chats: creer(true), dechets }
  }, [decoupe])
  useEffect(
    () => () =>
      [...Object.values(matieres.normal), ...Object.values(matieres.chats), ...matieres.dechets].forEach((m) => {
        m.map?.dispose()
        m.dispose()
      }),
    [matieres],
  )
  const tambours = useRef<(Group | null)[]>([])
  const chariots = useRef<(Group | null)[]>([])
  const cases = useRef<(Mesh | null)[]>([])

  useFrame(({ clock }) => {
    if (racine.current) {
      racine.current.updateWorldMatrix(true, false)
      decoupe.forEach((p, i) => {
        const sens = i ? 1 : -1
        repere.normale.set(0, -sens, 0)
        repere.point.set(0, (sens * FENETRE.hauteur) / 2, 0)
        p.setFromNormalAndCoplanarPoint(repere.normale, repere.point).applyMatrix4(racine.current!.matrixWorld)
      })
    }
    const s = spectacle.current
    // Les symboles s'étirent avec la vitesse.
    const etire = s.plan && !s.resultat && anime ? s.plan.rouleaux.map((r) => Math.max(0, 1 - s.temps / (r.duree * 0.85))) : [0, 0, 0]
    const jeu = s.effet === "chats" ? matieres.chats : matieres.normal
    const decalage = [0, 0, 0]
    const avance = [0, 0, 0]
    s.plan?.rouleaux.forEach((r, i) => {
      if (!r.rebelle || s.resultat) return
      // Le rouleau rebelle échange sa place avec son voisin, puis revient.
      const cloche = Math.sin(Math.PI * Math.min(1, s.temps / r.duree)) ** 2
      const j = (i + 1) % 3
      decalage[i] = (j - i) * ECART * cloche
      decalage[j] = (i - j) * ECART * cloche
      avance[i] = 1.1 * cloche
    })
    // Bouton interdit : folie générale. Tous les tours sont entiers, chacun retombe à sa place.
    const x = anime ? progresEffet(s) : null
    const folie = x === null ? 0 : Math.sin(Math.PI * x)
    tambours.current.forEach((t, i) => {
      const sens = i % 2 ? -1 : 1
      // Deux allers-retours en sens contraires, à pleine vitesse.
      const delire = x === null ? 0 : sens * Math.PI * 2 * (4 * lisser(Math.min(1, x * 2)) - 7 * lisser(Math.max(0, x * 2 - 1)))
      const retour = x === null ? 0 : sens * Math.PI * 2 * 3 * lisser(x)
      if (t) t.rotation.x = s.angles[i] + delire + retour
      const c = chariots.current[i]
      if (!c) return
      let px = (i - 1) * ECART + decalage[i]
      let py = 0
      let pz = avance[i]
      let roulis = 0
      if (x !== null) {
        // Les colonnes valsent : elles échangent leurs places, sautent et pirouettent.
        const ronde = lisser(x) * Math.PI * 6 + (i * Math.PI * 2) / 3
        const depart = (i * Math.PI * 2) / 3
        px += (Math.sin(ronde) - Math.sin(depart)) * ECART * 1.15 * folie
        pz += (1 + Math.cos(ronde)) * 0.7 * folie
        py = Math.sin(x * Math.PI * 12 + i * 2) * 0.45 * folie
        roulis = sens * Math.PI * 2 * lisser(Math.max(0, Math.min(1, (x - 0.35) / 0.4)))
      }
      c.position.set(px, py, pz)
      c.rotation.z = roulis
    })
    cases.current.forEach((m, k) => {
      if (!m) return
      const rouleau = Math.floor(k / 20)
      const cran = k % 20
      m.material = bande[cran] === "X" && s.effet !== "chats" ? matieres.dechets[(cran + rouleau) % NOMBRE_DECHETS] : jeu[bande[cran] as Symbole]
      const gagne = s.resultat && !!s.tour?.combinaison && rouleau < s.tour.combinaison.nombre && cran === s.tour.arrets[rouleau]
      const e = gagne && anime ? 1.07 + Math.sin(clock.elapsedTime * 7) * 0.07 : 1
      m.scale.set(e * (1 - etire[rouleau] * 0.05), e * (1 + etire[rouleau] * 0.22), 1)
      m.position.z = RAYON + (gagne ? 0.06 : 0)
    })
  })

  return (
    <group ref={racine}>
      {[0, 1, 2].map((r) => (
        <group key={r} ref={(g) => void (chariots.current[r] = g)} position={[(r - 1) * ECART, 0, 0]}>
          <group ref={(g) => void (tambours.current[r] = g)}>
            {Array.from({ length: 20 }, (_, i) => (
              <group key={i} rotation={[-i * PAS, 0, 0]}>
                <mesh ref={(m) => void (cases.current[r * 20 + i] = m)} position={[0, 0, RAYON]} material={matieres.normal[bande[i] as Symbole]}>
                  <planeGeometry args={[1.56, HAUTEUR]} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  )
}
