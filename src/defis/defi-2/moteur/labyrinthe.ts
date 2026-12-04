import { CONFIG_JEU } from "../config";
import { creerAleatoire, melanger } from "./aleatoire";
import { THEMES } from "../donnees/styles-salles";
import type { Theme } from "../donnees/types";

export const PASSAGE = 0;
export const MUR = 1;
export const FRAGILE = 2;
/** Même apparence qu'un mur fragile, mais piégé : il explose. */
export const PIEGE = 3;
/** Veiné d'or : cache une récompense. */
export const TRESOR = 4;
/** Même apparence qu'un mur fragile, mais rien ne peut le détruire. */
export const INDESTRUCTIBLE = 5;

export interface Position {
  x: number;
  y: number;
}

export interface Salle extends Position {
  utilisee: boolean;
  theme: Theme;
}

export interface Labyrinthe {
  grille: number[][];
  depart: Position;
  sortie: Position;
  salles: Salle[];
  largeur: number;
  hauteur: number;
  /** Impacts déjà reçus, par index de case. */
  degats: Record<number, number>;
}

export const DIRECTIONS: Position[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/** Labyrinthe parfait (Recursive Backtracker), puis sortie, salles et murs fragiles. */
export function genererLabyrinthe(largeur: number, hauteur: number, seed: number): Labyrinthe {
  const colonnes = largeur % 2 === 0 ? largeur + 1 : largeur;
  const lignes = hauteur % 2 === 0 ? hauteur + 1 : hauteur;
  const grille = Array.from({ length: lignes }, () => Array<number>(colonnes).fill(MUR));
  const alea = creerAleatoire(seed);
  const depart = { x: 1, y: 1 };
  const pile: Position[] = [depart];
  grille[depart.y][depart.x] = PASSAGE;

  while (pile.length > 0) {
    const c = pile[pile.length - 1];
    const voisins = DIRECTIONS.filter((d) => {
      const x = c.x + d.x * 2;
      const y = c.y + d.y * 2;
      return x > 0 && y > 0 && x < colonnes - 1 && y < lignes - 1 && grille[y][x] === MUR;
    });
    if (voisins.length === 0) {
      pile.pop();
      continue;
    }
    const d = voisins[Math.floor(alea() * voisins.length)];
    grille[c.y + d.y][c.x + d.x] = PASSAGE;
    grille[c.y + d.y * 2][c.x + d.x * 2] = PASSAGE;
    pile.push({ x: c.x + d.x * 2, y: c.y + d.y * 2 });
  }

  // La sortie est la case la plus éloignée du départ.
  const distances = distancesDepuis(grille, depart);
  let sortie = depart;
  let record = 0;
  distances.forEach((ligne, y) =>
    ligne.forEach((d, x) => {
      if (d > record) {
        record = d;
        sortie = { x, y };
      }
    }),
  );

  // Murs internes qui séparent deux couloirs : les détruire crée un raccourci.
  const separateurs: Position[] = [];
  for (let y = 1; y < lignes - 1; y += 1) {
    for (let x = 1; x < colonnes - 1; x += 1) {
      if (grille[y][x] !== MUR) continue;
      const horizontal = grille[y][x - 1] === PASSAGE && grille[y][x + 1] === PASSAGE;
      const vertical = grille[y - 1][x] === PASSAGE && grille[y + 1][x] === PASSAGE;
      if (horizontal || vertical) separateurs.push({ x, y });
    }
  }
  const choisis = melanger(separateurs, alea);
  const nbFragiles = Math.round(choisis.length * CONFIG_JEU.proportionFragiles);
  const nbFaux =
    CONFIG_JEU.fauxFragilesMin +
    Math.floor(alea() * (CONFIG_JEU.fauxFragilesMax - CONFIG_JEU.fauxFragilesMin + 1));
  choisis.slice(0, nbFragiles + nbFaux).forEach((p, i) => {
    grille[p.y][p.x] = i < nbFaux ? PIEGE : FRAGILE;
  });
  const nbTresors = Math.max(3, Math.round(choisis.length * CONFIG_JEU.proportionTresors));
  choisis.slice(nbFragiles + nbFaux, nbFragiles + nbFaux + nbTresors).forEach((p) => {
    grille[p.y][p.x] = TRESOR;
  });
  const debut = nbFragiles + nbFaux + nbTresors;
  choisis.slice(debut, debut + CONFIG_JEU.indestructibles.nombre).forEach((p) => {
    grille[p.y][p.x] = INDESTRUCTIBLE;
  });

  // Salles : cellules espacées, jamais sur le départ ni la sortie.
  const cellules: Position[] = [];
  for (let y = 1; y < lignes; y += 2) {
    for (let x = 1; x < colonnes; x += 2) cellules.push({ x, y });
  }
  const voulu = Math.max(2, Math.round(cellules.length / CONFIG_JEU.cellulesParSalle));
  const salles: Salle[] = [];
  const ecart = (a: Position, b: Position) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const themes = melanger(THEMES, alea);
  for (const c of melanger(cellules, alea)) {
    if (salles.length >= voulu) break;
    if (ecart(c, depart) < CONFIG_JEU.distanceMinSalles || ecart(c, sortie) < 2) continue;
    if (salles.some((s) => ecart(s, c) < CONFIG_JEU.distanceMinSalles)) continue;
    salles.push({ ...c, utilisee: false, theme: themes[salles.length % themes.length] });
  }

  return { grille, depart, sortie, salles, largeur: colonnes, hauteur: lignes, degats: {} };
}

/** Parcours en largeur sur les passages : -1 = inaccessible. */
export function distancesDepuis(grille: number[][], depart: Position): number[][] {
  const distances = grille.map((ligne) => ligne.map(() => -1));
  distances[depart.y][depart.x] = 0;
  const file = [depart];
  for (let i = 0; i < file.length; i += 1) {
    const c = file[i];
    for (const d of DIRECTIONS) {
      const x = c.x + d.x;
      const y = c.y + d.y;
      if (grille[y]?.[x] === PASSAGE && distances[y][x] === -1) {
        distances[y][x] = distances[c.y][c.x] + 1;
        file.push({ x, y });
      }
    }
  }
  return distances;
}

/** Vrai si tous les passages sont reliés au départ. */
export function estConnexe(laby: Labyrinthe): boolean {
  const distances = distancesDepuis(laby.grille, laby.depart);
  return laby.grille.every((ligne, y) => ligne.every((c, x) => c !== PASSAGE || distances[y][x] >= 0));
}

export function estSolide(laby: Labyrinthe, colonne: number, ligne: number): boolean {
  return laby.grille[ligne]?.[colonne] !== PASSAGE;
}

export type GenreMur = keyof typeof CONFIG_JEU.murs;

export function estBordure(laby: Labyrinthe, x: number, y: number): boolean {
  return x === 0 || y === 0 || x === laby.largeur - 1 || y === laby.hauteur - 1;
}

export function genreMur(laby: Labyrinthe, x: number, y: number): GenreMur {
  if (estBordure(laby, x, y)) return "bordure";
  const type = laby.grille[y][x];
  return type === FRAGILE ? "fragile" : type === PIEGE ? "piege" : type === TRESOR ? "tresor" : "normal";
}

/** Tous les murs sont cassables, sauf les indestructibles. Retourne le genre si le mur cède, null sinon. */
export function endommager(laby: Labyrinthe, x: number, y: number, force: number): GenreMur | null {
  const type = laby.grille[y]?.[x];
  if (type === undefined || type === PASSAGE || type === INDESTRUCTIBLE) return null;
  const genre = genreMur(laby, x, y);
  const index = y * laby.largeur + x;
  const total = (laby.degats[index] ?? 0) + force;
  if (total < CONFIG_JEU.murs[genre].resistance) {
    laby.degats[index] = total;
    return null;
  }
  delete laby.degats[index];
  laby.grille[y][x] = PASSAGE;
  return genre;
}
