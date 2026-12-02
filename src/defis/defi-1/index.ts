import type { DefiManifest } from "../types"

import Page from "./page"
import Widget from "./widget"

/** Manifeste du défi : c'est tout ce que le reste du site connaît de vous. */
const defi: DefiManifest = {
  id: "defi-1", // = nom du dossier
  nom: "Défi 1",
  description: "Description courte du défi (affichée dans le panneau).",
  entreprise: "À compléter",
  responsable: "À compléter",
  activeParDefaut: true,
  lienNav: "Défi 1", // supprimer pour ne pas avoir de lien dans le header
  Page, // supprimer si le défi n'a pas de page dédiée
  Widget, // supprimer si le défi n'injecte rien sur les autres pages
}

export default defi
