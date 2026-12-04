import type { DefiManifest } from "@/defis/types";
import Page from "./page";
import Widget from "./widget";

const defi: DefiManifest = {
  id: "defi-2",
  nom: "Laser Game",
  description:
    "Explore un labyrinthe obscur, trouve la sortie et découvre les portes mystérieuses.",
  entreprise: "À définir",
  responsable: "À définir",
  activeParDefaut: true,
  lienNav: "Laser Game",
  Page,
  Widget,
};

export default defi;
