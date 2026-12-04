import type { ConstellationPose } from "@/components/dots/constellation"
import { PastilleBip } from "@/components/dots/bip"

/** Bip en pastille ronde : le même visage-écran que le robot du jeu et la mascotte (composant commun). */
export function AvatarBip({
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
  return <PastilleBip size={size} pose={pose} statique={statique} className={className} />
}
