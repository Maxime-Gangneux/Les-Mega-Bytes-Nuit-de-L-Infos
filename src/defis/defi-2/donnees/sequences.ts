/** Séquences cachées : testées sur la FIN de l'historique des portes ouvertes. */
import type { Sequence } from "./types";

export const SEQUENCES: Sequence[] = [
  {
    id: "tempete-oubli", nom: "Tempête d'oubli",
    motif: ["theme:oubli", "theme:oubli", "theme:oubli"], points: 50,
    effets: [{ type: "labyrinthe-melange", cible: "monde" }, { type: "points-triple", cible: "soi", duree: 20 }],
    indice: "Oublier une fois, deux fois, trois fois…",
  },
  {
    id: "fil-du-temps", nom: "Fil du temps", motif: ["@annees-croissantes"], points: 100,
    effets: [{ type: "carte-revelee", cible: "soi", duree: 8 }],
    indice: "Remontez trois portes dans le sens de l'histoire.",
  },
  {
    id: "echo", nom: "Écho", motif: ["@echo"], points: 40,
    effets: [{ type: "echo", cible: "soi" }],
    indice: "Revenir sur ses pas fait résonner le passé.",
  },
  {
    id: "revelation", nom: "Révélation",
    motif: ["apparence:mystere", "apparence:mystere", "apparence:mystere"], points: 60,
    effets: [{ type: "revelation", cible: "soi" }],
    indice: "Qui ose trois fois l'inconnu finit par voir clair.",
  },
  {
    id: "redemption", nom: "Rédemption",
    motif: ["points:negatif", "points:negatif", "points:negatif"], points: 200,
    effets: [],
    indice: "Tomber trois fois pour mieux se relever.",
  },
  {
    id: "boite-noire", nom: "La boîte noire", motif: ["trou-noir", "biscuit", "grand-oubli"], points: 250,
    effets: [{ type: "lampe-puissante", cible: "soi", duree: 30 }],
    indice: "L'ombre, le goûter, puis le néant.",
  },
  {
    id: "grande-expedition", nom: "La grande expédition", motif: ["telescope", "lune", "foret"], points: 250,
    effets: [{ type: "temps", cible: "soi", params: { secondes: 45 } }],
    indice: "Regarder, y aller, puis raconter aux arbres.",
  },
  {
    id: "konami", nom: "Vieux réflexe", motif: ["@konami"], points: 100,
    effets: [{ type: "points-double", cible: "soi", duree: 15 }],
    indice: "Un code que les anciens connaissent par cœur.",
  },
];
