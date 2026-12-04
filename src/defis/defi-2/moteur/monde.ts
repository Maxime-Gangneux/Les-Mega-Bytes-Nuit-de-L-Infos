/** Événements qui frappent réellement le labyrinthe : annoncés, puis exécutés. */
import { CONFIG_JEU } from "../config";
import { melanger } from "./aleatoire";
import { caseDe } from "./joueur";
import { estBordure, FRAGILE, INDESTRUCTIBLE, MUR, PASSAGE, PIEGE, TRESOR, type Labyrinthe, type Position } from "./labyrinthe";

export const EVENEMENTS_MONDE = {
  seisme: { nom: "SÉISME", sous: "Les murs s'écroulent !" },
  meteores: { nom: "PLUIE DE MÉTÉORES", sous: "Évite les cercles rouges !" },
  invasion: { nom: "INVASION", sous: "Des bots débarquent !" },
  ruee: { nom: "RUÉE VERS L'OR", sous: "Les murs autour de toi se chargent d'or !" },
  murailles: { nom: "MURAILLES VIVANTES", sous: "Des murs surgissent : casse-les !" },
  panne: { nom: "PANNE GÉNÉRALE", sous: "Ta lampe faiblit…" },
  gel: { nom: "GEL TEMPOREL", sous: "Bots et Oubli figés : profites-en !" },
  magnetique: { nom: "TEMPÊTE MAGNÉTIQUE", sous: "Les orbes affluent autour de toi !" },
  aurore: { nom: "AURORE", sous: "Le musée s'illumine : ta lampe porte loin !" },
} as const;

export type IdEvenement = keyof typeof EVENEMENTS_MONDE;

export interface Meteore extends Position {
  dans: number;
}

function cases(laby: Labyrinthe, filtre: (type: number, x: number, y: number) => boolean): Position[] {
  const liste: Position[] = [];
  laby.grille.forEach((l, y) => l.forEach((type, x) => !estBordure(laby, x, y) && filtre(type, x, y) && liste.push({ x, y })));
  return liste;
}

export function secouer(laby: Labyrinthe, alea: () => number): Position[] {
  const murs = melanger(cases(laby, (t) => t !== PASSAGE && t !== INDESTRUCTIBLE), alea);
  const tombes = murs.slice(0, Math.round(murs.length * 0.09));
  tombes.forEach((p) => (laby.grille[p.y][p.x] = PASSAGE));
  murs.slice(tombes.length, tombes.length * 3).forEach((p) => (laby.grille[p.y][p.x] = alea() < 0.12 ? PIEGE : FRAGILE));
  return tombes;
}

/** Ramène des orbes autour du joueur. */
export function attirer(laby: Labyrinthe, orbes: Position[], centre: Position): Position[] {
  const ici = caseDe(centre);
  const ecart = (p: Position) => Math.abs(p.x - ici.x) + Math.abs(p.y - ici.y);
  const proches = cases(laby, (t, x, y) => t === PASSAGE && x % 2 === 1 && y % 2 === 1 && ecart({ x, y }) > 0)
    .sort((a, b) => ecart(a) - ecart(b))
    .slice(0, 10)
    .filter((p) => !orbes.some((o) => o.x === p.x && o.y === p.y));
  return [...orbes.slice(proches.length), ...proches];
}

export function dorer(laby: Labyrinthe, centre: Position, alea: () => number): void {
  const ici = caseDe(centre);
  const proches = cases(laby, (t, x, y) => (t === MUR || t === FRAGILE) && Math.abs(x - ici.x) + Math.abs(y - ici.y) < 9);
  melanger(proches, alea).slice(0, 10).forEach((p) => (laby.grille[p.y][p.x] = TRESOR));
}

/** De nouveaux murs surgissent, jamais sur un être vivant, une salle ou la sortie. */
export function eriger(laby: Labyrinthe, occupes: Position[], centre: Position, alea: () => number): void {
  const ici = caseDe(centre);
  const interdits = new Set([...occupes.map(caseDe), laby.sortie, ...laby.salles].map((p) => `${p.x},${p.y}`));
  const libres = cases(laby, (t, x, y) => {
    const d = Math.abs(x - ici.x) + Math.abs(y - ici.y);
    return t === PASSAGE && d > 2 && d < 12 && !interdits.has(`${x},${y}`);
  });
  melanger(libres, alea).slice(0, 14).forEach((p) => (laby.grille[p.y][p.x] = FRAGILE));
}

export function pluie(centre: Position, alea: () => number): Meteore[] {
  const t = CONFIG_JEU.tailleCase;
  return Array.from({ length: 9 }, (_, i) => ({
    x: centre.x + (i === 0 ? 0 : (alea() - 0.5) * 11 * t),
    y: centre.y + (i === 0 ? 0 : (alea() - 0.5) * 9 * t),
    dans: 1.3 + i * 0.35,
  }));
}
