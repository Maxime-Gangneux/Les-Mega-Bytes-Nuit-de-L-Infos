/** Registre des accessoires et des types de tirs. */
export type IdAccessoire = "bouclier" | "radar" | "bombe" | "dash" | "cle" | "aimant";
export type IdTir = "laser" | "rafale" | "rebond" | "large" | "lourd";

export const ACCESSOIRES: Record<IdAccessoire, { nom: string; icone: string; description: string; passif?: boolean }> = {
  bouclier: { nom: "Bouclier", icone: "🛡️", description: "Annule la prochaine pénalité (automatique).", passif: true },
  radar: { nom: "Radar", icone: "🔭", description: "Révèle la sortie pendant 5 s." },
  bombe: { nom: "Bombe laser", icone: "🧨", description: "Détruit les murs fragiles proches." },
  dash: { nom: "Dash", icone: "💨", description: "Bond en avant." },
  cle: { nom: "Clé", icone: "🗝️", description: "Rouvre la salle utilisée la plus proche." },
  aimant: { nom: "Aimant à points", icone: "🧲", description: "Points ×1,5 pendant 10 s." },
};

export interface TypeTir {
  nom: string;
  /** Temps minimal entre deux tirs (s). */
  cadence: number;
  projectiles: number;
  /** Dispersion aléatoire en radians. */
  dispersion: number;
  rebonds: number;
  /** Nombre d'épaisseurs de murs fragiles traversées. */
  epaisseurs: number;
  /** Détruit aussi les murs fragiles voisins du point d'impact. */
  large: boolean;
}

export const TIRS: Record<IdTir, TypeTir> = {
  laser: { nom: "Laser", cadence: 0.35, projectiles: 1, dispersion: 0, rebonds: 0, epaisseurs: 1, large: false },
  rafale: { nom: "Rafale", cadence: 0.8, projectiles: 3, dispersion: 0.12, rebonds: 0, epaisseurs: 1, large: false },
  rebond: { nom: "Rebond", cadence: 0.45, projectiles: 1, dispersion: 0, rebonds: 1, epaisseurs: 1, large: false },
  large: { nom: "Large", cadence: 1.2, projectiles: 1, dispersion: 0, rebonds: 0, epaisseurs: 1, large: true },
  lourd: { nom: "Lourd", cadence: 0.9, projectiles: 1, dispersion: 0, rebonds: 0, epaisseurs: 2, large: false },
};
