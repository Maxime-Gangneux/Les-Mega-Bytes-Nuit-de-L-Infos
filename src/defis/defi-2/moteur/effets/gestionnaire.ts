/** Effets à durée : pas de cumul d'un même type, durée et nombre plafonnés. */
import { CONFIG_JEU } from "../../config";
import type { EffetPorte } from "../../donnees/types";

export interface EffetActif {
  effet: EffetPorte;
  restant: number;
}

export class GestionnaireEffets {
  actifs: EffetActif[] = [];

  constructor(private surFin: (type: string) => void = () => {}) {}

  ajouter(effet: EffetPorte): void {
    const restant = Math.min(effet.duree ?? 0, CONFIG_JEU.effets.dureeMax);
    if (restant <= 0) return;
    // Un même type remplace le précédent (jamais deux inversions à la fois).
    this.actifs = this.actifs.filter((a) => a.effet.type !== effet.type);
    // Vitesse/lenteur et lampe faible/puissante s'annulent.
    const oppose: Record<string, string> = {
      vitesse: "lenteur", lenteur: "vitesse",
      "lampe-faible": "lampe-puissante", "lampe-puissante": "lampe-faible",
    };
    this.actifs = this.actifs.filter((a) => a.effet.type !== oppose[effet.type]);
    this.actifs.push({ effet, restant });
    while (this.actifs.length > CONFIG_JEU.effets.maxSimultanes) {
      this.surFin(this.actifs.shift()!.effet.type);
    }
  }

  avancer(delta: number): void {
    const finis: string[] = [];
    this.actifs = this.actifs.filter((a) => {
      a.restant -= delta;
      if (a.restant > 0) return true;
      finis.push(a.effet.type);
      return false;
    });
    finis.forEach(this.surFin);
  }

  trouver(type: string): EffetActif | undefined {
    return this.actifs.find((a) => a.effet.type === type);
  }

  actif(type: string): boolean {
    return this.trouver(type) !== undefined;
  }
}
