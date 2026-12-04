/** Émetteur d'événements typé : sons et habillage se branchent ici avec `on`. */
export interface EvenementsJeu {
  tir: { type: string };
  murDetruit: { x: number; y: number; genre: string };
  murTouche: { x: number; y: number };
  murIndestructible: Record<string, never>;
  botAlerte: { pan: number };
  botTir: { pan: number; volume: number };
  ennemiProche: { pan: number; proximite: number; ombre: boolean };
  ennemiEnVue: { pan: number; ombre: boolean };
  alerteMonde: { id: string; nom: string };
  evenementMonde: { id: string };
  explosion: { x: number; y: number };
  porteOuverte: { id: string; titre: string; points: number };
  effetApplique: { type: string; duree?: number };
  effetTermine: { type: string };
  sequenceDeclenchee: { id: string; nom: string; indice: string };
  scoreChange: { source: string; delta: number; score: number };
  sortieAtteinte: { niveau: number };
  joueurTouche: Record<string, never>;
  ramasse: { x: number; y: number; texte: string; couleur: string };
  botDetruit: { x: number; y: number };
  surchauffe: Record<string, never>;
  finDePartie: { score: number };
}

export type NomEvenement = keyof EvenementsJeu;

export class Emetteur {
  private abonnes: { [K in NomEvenement]?: ((e: EvenementsJeu[K]) => void)[] } = {};

  /** Retourne la fonction de désabonnement. */
  on<K extends NomEvenement>(nom: K, rappel: (e: EvenementsJeu[K]) => void): () => void {
    const liste = (this.abonnes[nom] ?? []) as ((e: EvenementsJeu[K]) => void)[];
    liste.push(rappel);
    (this.abonnes as Record<string, unknown>)[nom] = liste;
    return () => {
      const i = liste.indexOf(rappel);
      if (i >= 0) liste.splice(i, 1);
    };
  }

  emettre<K extends NomEvenement>(nom: K, e: EvenementsJeu[K]): void {
    const liste = (this.abonnes[nom] ?? []) as ((e: EvenementsJeu[K]) => void)[];
    for (const rappel of [...liste]) {
      try {
        rappel(e);
      } catch (erreur) {
        console.error(`Écouteur « ${nom} » en erreur`, erreur);
      }
    }
  }

  vider(): void {
    this.abonnes = {};
  }
}

/** Émetteur partagé par les parties jouées : `evenementsJeu.on("porteOuverte", (e) => …)`. */
export const evenementsJeu = new Emetteur();
