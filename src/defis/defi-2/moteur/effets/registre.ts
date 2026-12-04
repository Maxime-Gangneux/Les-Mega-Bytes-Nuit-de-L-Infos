/**
 * Registre des effets. Ajouter un effet = une entrée ici + une porte dans portes.ts.
 * Les effets à durée sont de simples « drapeaux » que le moteur consulte ;
 * les effets instantanés ont une fonction `appliquer`.
 */
import type { IdTir } from "../../donnees/accessoires";
import type { EffetPorte } from "../../donnees/types";
import type { IdEvenement } from "../monde";

/** Actions que la partie met à disposition des effets. */
export interface ContexteEffet {
  alea: () => number;
  teleporter(): void;
  melangerLabyrinthe(): void;
  ajouterTemps(secondes: number): void;
  voler(montant: number): void;
  parierCollectif(): void;
  reveler(): void;
  evenementMonde(id: IdEvenement): void;
  rejouerDernierEffet(): void;
  appliquerEffet(effet: EffetPorte): void;
}

export interface DefinitionEffet {
  nom: string;
  icone: string;
  appliquer?: (c: ContexteEffet, effet: EffetPorte) => void;
}

const aleatoires: EffetPorte[] = [
  { type: "vitesse", cible: "soi", duree: 12 },
  { type: "lenteur", cible: "soi", duree: 8 },
  { type: "carte-revelee", cible: "soi", duree: 6 },
  { type: "commandes-inversees", cible: "soi", duree: 8 },
  { type: "points-double", cible: "soi", duree: 15 },
  { type: "ecran-retourne", cible: "soi", duree: 8 },
  { type: "tir-different", cible: "soi", duree: 15, params: { tir: "rafale" satisfies IdTir } },
  { type: "teleportation", cible: "soi" },
];

export const EFFETS: Record<string, DefinitionEffet> = {
  "commandes-inversees": { nom: "Commandes inversées", icone: "🔄" },
  "points-inverses": { nom: "Points inversés", icone: "🔁" },
  "points-double": { nom: "Points ×2", icone: "💰" },
  "points-triple": { nom: "Points ×3", icone: "💎" },
  aimant: { nom: "Aimant ×1,5", icone: "🧲" },
  "tir-different": { nom: "Tir différent", icone: "🔫" },
  lenteur: { nom: "Lenteur", icone: "🐌" },
  vitesse: { nom: "Vitesse", icone: "⚡" },
  glissade: { nom: "Sol glissant", icone: "🧊" },
  "lampe-faible": { nom: "Lampe faible", icone: "🔦" },
  "lampe-puissante": { nom: "Lampe puissante", icone: "🌟" },
  "lampe-clignotante": { nom: "Lampe clignotante", icone: "💡" },
  "carte-revelee": { nom: "Carte révélée", icone: "🗺️" },
  "ecran-retourne": { nom: "Écran retourné", icone: "🙃" },
  "murs-invisibles": { nom: "Murs invisibles", icone: "🧱" },
  seisme: { nom: "Séisme", icone: "🌋", appliquer: (c) => c.evenementMonde("seisme") },
  meteores: { nom: "Météores", icone: "☄️", appliquer: (c) => c.evenementMonde("meteores") },
  invasion: { nom: "Invasion de bots", icone: "👾", appliquer: (c) => c.evenementMonde("invasion") },
  ruee: { nom: "Ruée vers l'or", icone: "🪙", appliquer: (c) => c.evenementMonde("ruee") },
  murailles: { nom: "Murailles vivantes", icone: "🧱", appliquer: (c) => c.evenementMonde("murailles") },
  radar: { nom: "Radar", icone: "🔭" },
  "pilote-fou": { nom: "Commandes perdues", icone: "🤪" },
  "son-surprise": { nom: "Son surprenant", icone: "🔊" },
  teleportation: { nom: "Téléportation", icone: "📍", appliquer: (c) => c.teleporter() },
  "labyrinthe-melange": { nom: "Labyrinthe mélangé", icone: "🌀", appliquer: (c) => c.melangerLabyrinthe() },
  temps: { nom: "Chrono modifié", icone: "⏱️", appliquer: (c, e) => c.ajouterTemps(Number(e.params?.secondes ?? 0)) },
  "vol-points": { nom: "Vol de points", icone: "🕳️", appliquer: (c, e) => c.voler(Number(e.params?.montant ?? 0)) },
  "pari-collectif": { nom: "Pari collectif", icone: "🤝", appliquer: (c) => c.parierCollectif() },
  revelation: { nom: "Révélation", icone: "👁️", appliquer: (c) => c.reveler() },
  echo: { nom: "Écho", icone: "📣", appliquer: (c) => c.rejouerDernierEffet() },
  aleatoire: {
    nom: "Surprise", icone: "🎲",
    appliquer: (c) => c.appliquerEffet(aleatoires[Math.floor(c.alea() * aleatoires.length)]),
  },
};
