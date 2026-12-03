import { PastilleConstellation, type ConstellationPose } from "@/components/dots/constellation"

/** Mnémo en pastille ronde (le même personnage que la mascotte, via le composant commun). */
export function AvatarMnemo({
  size = 36,
  pose,
  statique = false,
  className,
}: {
  size?: number
  pose?: ConstellationPose
  statique?: boolean
  className?: string
}) {
  return <PastilleConstellation size={size} pose={pose} statique={statique} className={className} />
}
