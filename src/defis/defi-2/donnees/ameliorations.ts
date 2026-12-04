/** Améliorations permanentes proposées entre deux niveaux. */
export type IdAmelioration = "reacteurs" | "optique" | "sablier" | "egide" | "gachette" | "collecteur";

export const AMELIORATIONS: Record<IdAmelioration, { nom: string; icone: string; description: string }> = {
  reacteurs: { nom: "Réacteurs", icone: "🚀", description: "+12 % de vitesse, définitivement." },
  optique: { nom: "Optique", icone: "🔆", description: "Lampe 20 % plus longue." },
  sablier: { nom: "Sablier", icone: "⌛", description: "+40 secondes tout de suite." },
  egide: { nom: "Égide", icone: "🛡️", description: "Un bouclier dans ton inventaire." },
  gachette: { nom: "Gâchette", icone: "🔫", description: "Tirs 20 % plus rapides." },
  collecteur: { nom: "Collecteur", icone: "🧲", description: "Attire les orbes de plus loin et +50 % de points d'orbe." },
};
