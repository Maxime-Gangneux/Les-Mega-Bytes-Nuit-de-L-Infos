import type { ComponentType } from "react"

/**
 * Description d'un défi. Chaque défi exporte un objet de ce type
 * depuis `src/defis/<id>/index.ts`.
 *
 * ⚠️ FICHIER COMMUN — toute modification impacte les 6 développeurs.
 */
export type DefiManifest = {
  /** Identifiant unique, identique au nom du dossier (ex: "defi-1"). */
  id: string
  /** Nom affiché dans le panneau et le menu. */
  nom: string
  /** Courte description affichée dans le panneau des défis. */
  description: string
  /** Entreprise / partenaire qui propose le défi. */
  entreprise?: string
  /** Prénom du développeur responsable. */
  responsable?: string
  /** État initial (avant que l'utilisateur ne touche au panneau). Défaut : true. */
  activeParDefaut?: boolean
  /** Page dédiée, servie sur /defis/<id>. Facultatif. */
  Page?: ComponentType
  /** Composant injecté sur TOUTES les pages (bouton flottant, effet, easter egg…). Facultatif. */
  Widget?: ComponentType
  /** Si présent, ajoute un lien vers /defis/<id> dans le header avec ce libellé. */
  lienNav?: string
}

/** Version sérialisable (sans composants) transmise aux composants client. */
export type DefiInfo = Pick<
  DefiManifest,
  "id" | "nom" | "description" | "entreprise" | "responsable"
> & { activeParDefaut: boolean }
