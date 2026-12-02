"use client"

/**
 * Affiche `children` uniquement si le défi est actif pour ce visiteur.
 * Les children peuvent être des Server Components.
 *
 * ⚠️ FICHIER COMMUN.
 */
import { useDefiActif } from "@/lib/defis/store"

export function DefiGate({
  id,
  children,
  fallback = null,
}: {
  id: string
  children: React.ReactNode
  fallback?: React.ReactNode
}) {
  return useDefiActif(id) ? <>{children}</> : <>{fallback}</>
}
