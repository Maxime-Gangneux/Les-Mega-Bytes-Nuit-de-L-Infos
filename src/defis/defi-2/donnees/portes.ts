/**
 * Catalogue PROVISOIRE des portes (facile à remplacer par l'équipe thème).
 * `reel: false` signale une invention imaginaire : ne jamais la présenter comme vraie.
 */
import type { EffetPorte, Porte } from "./types";

const effet = (type: string, duree?: number, params?: EffetPorte["params"]): EffetPorte => ({
  type,
  cible: "soi",
  duree,
  params,
});

/** Effet à retardement : une même porte agit en plusieurs temps. */
const differe = (delai: number, e: EffetPorte): EffetPorte => ({ ...e, delai });

export const PORTES: Porte[] = [
  {
    id: "trou-noir", titre: "Le premier cliché d'un trou noir", annee: 2019, reel: true,
    description: "L'humanité photographie l'ombre d'un trou noir.",
    theme: "decouverte", risque: "faible", apparence: "claire",
    variantes: [
      { condition: { apresPortes: 5 }, points: 20, effets: [effet("seisme"), effet("lampe-puissante", 10)] },
      { points: 40, effets: [effet("lampe-puissante", 20)] },
    ],
  },
  {
    id: "arn", titre: "Les vaccins à ARN messager", annee: 2020, reel: true,
    description: "Une nouvelle façon d'apprendre au corps à se défendre.",
    theme: "decouverte", risque: "faible", apparence: "claire",
    variantes: [
      { condition: { apresPortes: 4 }, points: 60, effets: [effet("vitesse", 12), effet("ruee")] },
      { points: 30, effets: [effet("lampe-puissante", 12)], accessoire: "bouclier" },
    ],
  },
  {
    id: "telescope", titre: "Le grand télescope spatial", annee: 2021, reel: true,
    description: "Le télescope James Webb s'envole pour observer l'Univers lointain.",
    theme: "decouverte", risque: "faible", apparence: "claire",
    variantes: [
      { condition: { apresSecondes: 150 }, points: 30, effets: [effet("meteores")], accessoire: "radar" },
      { points: 30, effets: [effet("carte-revelee", 8)] },
    ],
  },
  {
    id: "higgs", titre: "La traque du boson de Higgs", annee: 2012, reel: true,
    description: "Le CERN annonce la découverte d'une particule attendue depuis 1964.",
    theme: "decouverte", risque: "moyen", apparence: "mystere",
    variantes: [
      { condition: { apresPortes: 3 }, points: 50, effets: [effet("tir-different", 25, { tir: "lourd" })] },
      { points: 35, effets: [effet("tir-different", 20, { tir: "large" })] },
    ],
  },
  {
    id: "comete", titre: "L'atterrissage sur une comète", annee: 2014, reel: true,
    description: "Le petit robot Philae se pose sur la comète « Tchouri ».",
    theme: "aventure", risque: "moyen", apparence: "trompeuse",
    descriptionTrompeuse: "Un atterrissage parfaitement doux, sans le moindre rebond.",
    variantes: [
      { condition: { apresPortes: 6 }, points: 70, effets: [effet("teleportation"), effet("carte-revelee", 6)] },
      { points: 40, effets: [effet("tir-different", 20, { tir: "rebond" })] },
    ],
  },
  {
    id: "asteroide", titre: "L'astéroïde dévié", annee: 2022, reel: true,
    description: "La mission DART modifie la trajectoire d'un petit astéroïde.",
    theme: "aventure", risque: "eleve", apparence: "claire",
    variantes: [
      { condition: { apresSecondes: 120 }, points: 90, effets: [effet("lampe-faible", 6)] },
      { points: 60, effets: [effet("meteores")], accessoire: "bombe" },
    ],
  },
  {
    id: "parapluie", titre: "Le parapluie-éolienne", annee: 2024, reel: false,
    description: "Primé à un concours d'inventeurs imaginaire, il vous emporte au vent.",
    theme: "invention", risque: "moyen", apparence: "claire",
    variantes: [
      { condition: { apresPortes: 4 }, points: -20, effets: [effet("vitesse", 15), effet("son-surprise")] },
      { points: 30, effets: [effet("vitesse", 15), effet("lampe-puissante", 12)] },
    ],
  },
  {
    id: "biscuit", titre: "Le biscuit tombé dans la mauvaise tasse", annee: 2031, reel: false,
    description: "Un heureux accident qui change votre façon de tirer.",
    theme: "hasard", risque: "faible", apparence: "mystere",
    variantes: [
      { condition: { apresPortes: 5 }, points: 25, effets: [effet("tir-different", 20, { tir: "rafale" }), effet("son-surprise")] },
      { points: 15, effets: [effet("tir-different", 20, { tir: "rebond" })], accessoire: "dash" },
    ],
  },
  {
    id: "reves", titre: "La machine à recycler les rêves", annee: 2036, reel: false,
    description: "Personne ne sait ce qui en sortira.",
    theme: "invention", risque: "eleve", apparence: "mystere",
    variantes: [
      { condition: { apresPortes: 3 }, points: 50, effets: [effet("aleatoire"), effet("aleatoire")] },
      { points: 10, effets: [effet("aleatoire"), effet("son-surprise"), differe(8, effet("aleatoire"))] },
    ],
  },
  {
    id: "foret", titre: "Le collectif de la forêt qui parle", annee: 2038, reel: false,
    description: "Ensemble, tout vaut double : la prochaine porte « collectif » rapporte ×2.",
    theme: "collectif", risque: "faible", apparence: "claire",
    variantes: [{ points: 25, effets: [effet("pari-collectif"), effet("ruee"), effet("lampe-puissante", 15)] }],
  },
  {
    id: "fresque", titre: "La fresque d'un million de mains", annee: 2029, reel: false,
    description: "Une œuvre commune qui offre une seconde chance.",
    theme: "collectif", risque: "faible", apparence: "claire",
    variantes: [
      { condition: { apresPortes: 4 }, points: 30, effets: [effet("points-double", 20), effet("carte-revelee", 6)] },
      { points: 20, effets: [effet("temps", undefined, { secondes: 20 }), effet("murailles")], accessoire: "cle" },
    ],
  },
  {
    id: "lune", titre: "L'expédition lunaire citoyenne", annee: 2042, reel: false,
    description: "Faible gravité : ça glisse, et vite.",
    theme: "aventure", risque: "moyen", apparence: "claire",
    variantes: [
      { condition: { apresPortes: 5 }, points: 80, effets: [effet("glissade", 15), effet("carte-revelee", 8)] },
      { points: 45, effets: [effet("glissade", 15), effet("vitesse", 15)] },
    ],
  },
  {
    id: "aimant", titre: "L'atelier des aimants gentils", annee: 2033, reel: false,
    description: "Tout ce qui brille vient à vous.",
    theme: "invention", risque: "faible", apparence: "claire",
    variantes: [{ points: 15, effets: [effet("vitesse", 8), effet("lampe-puissante", 10)], accessoire: "radar" }],
  },
  {
    id: "pickpocket", titre: "Le guichet très accueillant", reel: false,
    description: "Un guichet qui préfère prendre que donner.",
    descriptionTrompeuse: "Distribution gratuite de points. Promis, juré.",
    theme: "hasard", risque: "eleve", apparence: "trompeuse",
    variantes: [
      { condition: { apresPortes: 6 }, points: 120, effets: [effet("invasion")] },
      { points: -10, effets: [effet("vol-points", undefined, { montant: 30 }), effet("points-inverses", 12)] },
    ],
  },
  {
    id: "horloge", titre: "L'horloge qui hésite", reel: false,
    description: "Elle ajoute du temps… ou en reprend.",
    theme: "hasard", risque: "moyen", apparence: "mystere",
    variantes: [
      { condition: { apresPortes: 4 }, points: 40, effets: [effet("temps", undefined, { secondes: -30 })] },
      { points: 15, effets: [effet("temps", undefined, { secondes: 30 }), differe(6, effet("points-inverses", 10))] },
    ],
  },
  {
    id: "autopilote", titre: "La voiture qui se croit seule", annee: 2027, reel: false,
    description: "Elle prend le volant. Vraiment.",
    descriptionTrompeuse: "Un trajet reposant, laissez-vous conduire.",
    theme: "invention", risque: "eleve", apparence: "trompeuse",
    variantes: [
      { condition: { apresPortes: 4 }, points: 90, effets: [effet("teleportation"), differe(1, effet("vitesse", 10))] },
      { points: 50, effets: [effet("teleportation"), effet("son-surprise")] },
    ],
  },
  {
    id: "valise", titre: "La valise qui fait tic-tac", reel: false,
    description: "Cadeau tout de suite… facture un peu plus tard.",
    theme: "hasard", risque: "moyen", apparence: "mystere",
    variantes: [{ points: 60, effets: [differe(7, effet("son-surprise")), differe(7, effet("teleportation")), differe(8, effet("lampe-faible", 4))] }],
  },
  {
    id: "grand-oubli", titre: "Le Grand Oubli", annee: 2046, reel: false,
    description: "Les souvenirs s'effacent, la lumière aussi.",
    theme: "oubli", risque: "eleve", apparence: "claire",
    variantes: [
      { condition: { apresSequence: "tempete-oubli" }, points: 100, effets: [effet("seisme")] },
      { points: -30, effets: [effet("lampe-faible", 6), effet("points-inverses", 15), effet("invasion")] },
    ],
  },
  {
    id: "pluie", titre: "La pluie de souvenirs", reel: false,
    description: "On entend des choses étranges.",
    theme: "oubli", risque: "moyen", apparence: "mystere",
    variantes: [
      { condition: { apresPortes: 3 }, points: -25, effets: [effet("son-surprise"), effet("lampe-clignotante", 6)] },
      { points: 20, effets: [effet("son-surprise")] },
    ],
  },
  {
    id: "archive", titre: "L'archive rongée", reel: false,
    description: "Des pages manquent. Vos réflexes aussi.",
    theme: "oubli", risque: "eleve", apparence: "trompeuse",
    descriptionTrompeuse: "Une bibliothèque calme et reposante.",
    variantes: [
      { condition: { apresPortes: 5 }, points: -40, effets: [effet("labyrinthe-melange")] },
      { points: -20, effets: [effet("lenteur", 12), effet("murailles")] },
    ],
  },
];
