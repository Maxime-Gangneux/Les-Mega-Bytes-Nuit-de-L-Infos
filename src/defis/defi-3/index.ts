import type { DefiManifest } from "../types"

import Page from "./page"
import Widget from "./widget"

/** Manifeste du défi : c'est tout ce que le reste du site connaît de vous. */
const defi: DefiManifest = {
  id: "defi-3",
  nom: "Mnémo, copilote IA",
  description:
    "Un copilote IA qui prépare ta visite du musée, signale ses incertitudes et continue de marcher sans IA.",
  entreprise: "École polytechnique de Sousse",
  responsable: "Julien",
  activeParDefaut: true,
  lienNav: "Copilote",
  Page,
  Widget,
}

export default defi
