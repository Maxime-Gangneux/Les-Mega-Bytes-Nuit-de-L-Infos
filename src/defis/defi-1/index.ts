import type { DefiManifest } from "../types"

import Page from "./page"
import Widget from "./widget"

/** Manifeste du défi : c'est tout ce que le reste du site connaît de vous. */
const defi: DefiManifest = {
  id: "defi-1", // = nom du dossier
  nom: "Casino Chronos",
  description:
    "Quatre jeux de casino à jetons fictifs, dans le casino du musée 3D, avec une IA qui explique les probabilités au lieu de les cacher.",
  entreprise: "CGI",
  responsable: "Équipe casino",
  activeParDefaut: true,
  lienNav: "Casino",
  Page,
  Widget,
}

export default defi
