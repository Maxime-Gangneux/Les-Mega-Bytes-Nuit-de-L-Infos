/** Types partagés entre les données (portes, séquences) et le moteur. */
export type Theme = "decouverte" | "invention" | "hasard" | "collectif" | "aventure" | "oubli";
export type Cible = "soi" | "adversaire" | "tous" | "monde";
export type Apparence = "claire" | "mystere" | "trompeuse";
export type Risque = "faible" | "moyen" | "eleve";
export type Mode = "classique" | "sprint" | "chaos" | "survie";

export interface EffetPorte {
  /** Clé du registre d'effets (moteur/effets/registre.ts). */
  type: string;
  cible: Cible;
  /** Secondes d'attente avant application. */
  delai?: number;
  /** En secondes. Absent = effet instantané. */
  duree?: number;
  params?: Record<string, number | string | boolean>;
}

export interface ConditionVariante {
  apresPortes?: number;
  apresSecondes?: number;
  apresSequence?: string;
}

export interface VarianteEffet {
  /** Absente = variante par défaut (à placer en dernier). */
  condition?: ConditionVariante;
  points: number;
  effets: EffetPorte[];
  accessoire?: string;
}

export interface Porte {
  id: string;
  titre: string;
  description: string;
  descriptionTrompeuse?: string;
  theme: Theme;
  annee?: number;
  /** true = jalon réel, false = « souvenir du futur » inventé. */
  reel: boolean;
  risque: Risque;
  apparence: Apparence;
  /** Évaluées dans l'ordre : la première dont la condition est remplie gagne. */
  variantes: VarianteEffet[];
}

export interface Sequence {
  id: string;
  nom: string;
  /**
   * Éléments : id de porte, "theme:xxx", "apparence:xxx" ou "points:negatif".
   * Motifs spéciaux (un seul élément) : "@annees-croissantes", "@echo", "@konami".
   */
  motif: string[];
  effets: EffetPorte[];
  points: number;
  indice: string;
}
