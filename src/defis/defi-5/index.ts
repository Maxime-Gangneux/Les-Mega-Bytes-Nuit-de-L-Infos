import type { DefiManifest } from "../types"

import Page from "./page"

/** Manifeste du défi : c'est tout ce que le reste du site connaît de vous. */
const defi: DefiManifest = {
  id: "defi-5",
  nom: "GreenSkill",
  description:
    "Deux skills Claude qui détectent et corrigent le code énergivore, mesurent le gain et le comparent au coût en tokens.",
  entreprise: "IUT de Villetaneuse",
  activeParDefaut: true,
  lienNav: "GreenSkill",
  Page,
}

export default defi
