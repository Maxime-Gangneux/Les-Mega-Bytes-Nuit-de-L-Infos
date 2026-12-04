import type { DefiManifest } from "@/defis/types";
import Page from "./page";
import Widget from "./widget";

const defi: DefiManifest = {
  id: "defi-2",
  nom: "Laser Game",
  description:
    "Labyrinthe dans le noir contre la montre : portes à surprises, murs à abattre, bots et classements.",
  entreprise: "Laser Game Evolution",
  responsable: "Alexis",
  activeParDefaut: true,
  lienNav: "Laser Game",
  Page,
  Widget,
};

export default defi;
