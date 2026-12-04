import { creerAleatoire } from "./aleatoire";

export type CaseLabyrinthe = 0 | 1; // 0 = passage, 1 = mur

export interface Position {
  x: number;
  y: number;
}

export interface Labyrinthe {
  grille: CaseLabyrinthe[][];
  depart: Position;
  sortie: Position;
  largeur: number;
  hauteur: number;
}

const DIRECTIONS: Position[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/** Génère un labyrinthe parfait avec l'algorithme Recursive Backtracker. */
export function genererLabyrinthe(
  largeur: number,
  hauteur: number,
  seed: number,
): Labyrinthe {
  const colonnes = largeur % 2 === 0 ? largeur + 1 : largeur;
  const lignes = hauteur % 2 === 0 ? hauteur + 1 : hauteur;
  const grille: CaseLabyrinthe[][] = Array.from(
    { length: lignes },
    () => Array<CaseLabyrinthe>(colonnes).fill(1),
  );
  const aleatoire = creerAleatoire(seed);
  const depart = { x: 1, y: 1 };
  const pile: Position[] = [depart];

  grille[depart.y][depart.x] = 0;

  while (pile.length > 0) {
    const courant = pile[pile.length - 1];
    const voisins = DIRECTIONS
      .map((direction) => ({
        x: courant.x + direction.x * 2,
        y: courant.y + direction.y * 2,
        direction,
      }))
      .filter(
        (voisin) =>
          voisin.x > 0 &&
          voisin.y > 0 &&
          voisin.x < colonnes - 1 &&
          voisin.y < lignes - 1 &&
          grille[voisin.y][voisin.x] === 1,
      );

    if (voisins.length === 0) {
      pile.pop();
      continue;
    }

    const voisin = voisins[Math.floor(aleatoire() * voisins.length)];
    const murX = courant.x + voisin.direction.x;
    const murY = courant.y + voisin.direction.y;

    grille[murY][murX] = 0;
    grille[voisin.y][voisin.x] = 0;
    pile.push({ x: voisin.x, y: voisin.y });
  }

  const sortie = trouverCaseLaPlusEloignee(grille, depart);

  return {
    grille,
    depart,
    sortie,
    largeur: colonnes,
    hauteur: lignes,
  };
}

/** Recherche la case accessible la plus éloignée du départ (parcours en largeur). */
function trouverCaseLaPlusEloignee(
  grille: CaseLabyrinthe[][],
  depart: Position,
): Position {
  const hauteur = grille.length;
  const largeur = grille[0]?.length ?? 0;
  const file: Position[] = [depart];
  const distances = new Map<string, number>();
  distances.set(`${depart.x},${depart.y}`, 0);
  let plusLoin = depart;

  for (let index = 0; index < file.length; index += 1) {
    const courant = file[index];
    const distance = distances.get(`${courant.x},${courant.y}`) ?? 0;

    if (distance > (distances.get(`${plusLoin.x},${plusLoin.y}`) ?? 0)) {
      plusLoin = courant;
    }

    for (const direction of DIRECTIONS) {
      const x = courant.x + direction.x;
      const y = courant.y + direction.y;
      const cle = `${x},${y}`;

      if (
        x >= 0 &&
        y >= 0 &&
        x < largeur &&
        y < hauteur &&
        grille[y][x] === 0 &&
        !distances.has(cle)
      ) {
        distances.set(cle, distance + 1);
        file.push({ x, y });
      }
    }
  }

  return plusLoin;
}
