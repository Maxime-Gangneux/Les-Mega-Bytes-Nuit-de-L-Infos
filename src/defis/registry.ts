/**
 * Registre des défis — SERVEUR UNIQUEMENT.
 * N'importez ce fichier que depuis des Server Components (pas de "use client").
 *
 * ⚠️ FICHIER COMMUN — une seule ligne par défi, ne modifiez que la vôtre.
 */
import type { DefiInfo, DefiManifest } from "./types"

import defi1 from "./defi-1"
import defi2 from "./defi-2"
import defi3 from "./defi-3"
import defi4 from "./defi-4"
import defi5 from "./defi-5"

export const defis: DefiManifest[] = [defi1, defi2, defi3, defi4, defi5]

export function getDefi(id: string): DefiManifest | undefined {
  return defis.find((d) => d.id === id)
}

/** Infos sérialisables pour les composants client (panneau, provider). */
export function getDefisInfo(): DefiInfo[] {
  return defis.map(({ id, nom, description, entreprise, responsable, activeParDefaut }) => ({
    id,
    nom,
    description,
    entreprise,
    responsable,
    activeParDefaut: activeParDefaut ?? true,
  }))
}
