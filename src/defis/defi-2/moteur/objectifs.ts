/** Placement des fragments et des orbes, et déplacement du chasseur « l'Oubli ». */
import { CONFIG_JEU } from "../config";
import { melanger } from "./aleatoire";
import { caseDe, centreCase } from "./joueur";
import { DIRECTIONS, distancesDepuis, type Labyrinthe, type Position } from "./labyrinthe";

export function cellulesLibres(laby: Labyrinthe): Position[] {
  const liste: Position[] = [];
  for (let y = 1; y < laby.hauteur; y += 2) {
    for (let x = 1; x < laby.largeur; x += 2) {
      const prise =
        (x === laby.depart.x && y === laby.depart.y) ||
        (x === laby.sortie.x && y === laby.sortie.y) ||
        laby.salles.some((s) => s.x === x && s.y === y);
      if (!prise) liste.push({ x, y });
    }
  }
  return liste;
}

/** Fragments éloignés les uns des autres, orbes dans une partie des cellules restantes. */
export function placerObjectifs(laby: Labyrinthe, nombre: number, alea: () => number) {
  const libres = melanger(cellulesLibres(laby), alea);
  const fragments: Position[] = [];
  const reperes = [laby.depart];
  while (fragments.length < nombre && libres.length > 0) {
    const ecart = (c: Position) => Math.min(...reperes.map((r) => Math.abs(r.x - c.x) + Math.abs(r.y - c.y)));
    let meilleur = 0;
    libres.forEach((c, i) => {
      if (ecart(c) > ecart(libres[meilleur])) meilleur = i;
    });
    const [choisi] = libres.splice(meilleur, 1);
    fragments.push(choisi);
    reperes.push(choisi);
  }
  const orbes = libres.slice(0, Math.round(libres.length * CONFIG_JEU.orbes.proportion));
  return { fragments, orbes };
}

export interface Ombre {
  x: number;
  y: number;
  cible: Position;
  gel: number;
}

export function creerOmbre(laby: Labyrinthe, joueur: Position): Ombre {
  const loin = cellulesLibres(laby).sort((a, b) => {
    const d = (c: Position) => Math.hypot(centreCase(c).x - joueur.x, centreCase(c).y - joueur.y);
    return d(b) - d(a);
  })[0];
  return { ...centreCase(loin), cible: loin, gel: 1 };
}

/** Suit le plus court chemin vers le joueur, de case en case. */
export function avancerOmbre(laby: Labyrinthe, o: Ombre, joueur: Position, vitesse: number, delta: number): void {
  if (o.gel > 0) {
    o.gel -= delta;
    return;
  }
  const but = centreCase(o.cible);
  const reste = Math.hypot(but.x - o.x, but.y - o.y);
  const pas = vitesse * delta;
  if (reste > pas) {
    o.x += ((but.x - o.x) / reste) * pas;
    o.y += ((but.y - o.y) / reste) * pas;
    return;
  }
  o.x = but.x;
  o.y = but.y;
  const ici = caseDe(but);
  const distances = distancesDepuis(laby.grille, caseDe(joueur));
  let suivant = ici;
  for (const d of DIRECTIONS) {
    const v = distances[ici.y + d.y]?.[ici.x + d.x];
    if (v !== undefined && v >= 0 && v < distances[suivant.y][suivant.x]) suivant = { x: ici.x + d.x, y: ici.y + d.y };
  }
  o.cible = suivant;
}
