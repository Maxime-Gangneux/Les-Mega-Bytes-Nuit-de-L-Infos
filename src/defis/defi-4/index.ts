import type { DefiManifest } from "../types"

import Page from "./page"
import Widget from "./widget"

/** Manifeste du défi : c'est tout ce que le reste du site connaît de vous. */
const defi: DefiManifest = {
  id: "defi-4",
  nom: "Mnémo, la mascotte",
  description: "Une constellation de souvenirs qui connaît le contexte, aide pour de vrai et se tait sur demande.",
  entreprise: "CESI Arras",
  responsable: "Julien",
  activeParDefaut: true,
  lienNav: "Mascotte",
  Page,
  Widget,
}

export default defi
