import type { DefiManifest } from "../types"

import Page from "./page"
import Widget from "./widget"

/** Manifeste du défi : c'est tout ce que le reste du site connaît de vous. */
const defi: DefiManifest = {
  id: "defi-4",
  nom: "Bip, la mascotte",
  description: "Bip, le robot guide du musée, en compagnon d'interface : il connaît le contexte, aide pour de vrai et se tait sur demande.",
  entreprise: "CESI Arras",
  responsable: "Julien",
  activeParDefaut: true,
  lienNav: "Mascotte",
  Page,
  Widget,
}

export default defi
