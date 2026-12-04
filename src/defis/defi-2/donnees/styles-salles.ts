/** Identité de chaque type de salle (provisoire, facile à remplacer). */
import type { Theme } from "./types";

export const STYLES_SALLES: Record<Theme, { nom: string; couleur: string; icone: string }> = {
  decouverte: { nom: "Observatoire", couleur: "#38bdf8", icone: "🔭" },
  invention: { nom: "Atelier", couleur: "#facc15", icone: "💡" },
  hasard: { nom: "Salle des jeux", couleur: "#f472b6", icone: "🎲" },
  collectif: { nom: "Agora", couleur: "#4ade80", icone: "🤝" },
  aventure: { nom: "Hangar", couleur: "#fb923c", icone: "🚀" },
  oubli: { nom: "Crypte", couleur: "#a78bfa", icone: "🌫️" },
};
export const THEMES = Object.keys(STYLES_SALLES) as Theme[];
