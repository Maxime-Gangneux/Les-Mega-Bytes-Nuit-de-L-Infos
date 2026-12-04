/** Déplacement et collisions contre la grille, axe par axe (pour glisser le long des murs). */
import { CONFIG_JEU } from "../config";
import { estSolide, type Labyrinthe, type Position } from "./labyrinthe";

export function peutOccuper(laby: Labyrinthe, x: number, y: number, rayon: number): boolean {
  const t = CONFIG_JEU.tailleCase;
  return [-rayon, rayon].every((ox) =>
    [-rayon, rayon].every((oy) => !estSolide(laby, Math.floor((x + ox) / t), Math.floor((y + oy) / t))),
  );
}

export function deplacer(laby: Labyrinthe, p: Position, dx: number, dy: number, rayon: number): void {
  // Petits sous-pas : même un grand déplacement ne traverse jamais un mur.
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  for (let i = 0; i < n; i += 1) {
    if (peutOccuper(laby, p.x + dx / n, p.y, rayon)) p.x += dx / n;
    if (peutOccuper(laby, p.x, p.y + dy / n, rayon)) p.y += dy / n;
  }
}

export function centreCase(c: Position): Position {
  const t = CONFIG_JEU.tailleCase;
  return { x: (c.x + 0.5) * t, y: (c.y + 0.5) * t };
}

export function caseDe(p: Position): Position {
  const t = CONFIG_JEU.tailleCase;
  return { x: Math.floor(p.x / t), y: Math.floor(p.y / t) };
}
