/** Polygone éclairé par la lampe : les murs bloquent la lumière. */
import { CONFIG_JEU } from "../config";
import type { Labyrinthe, Position } from "./labyrinthe";
import { lancerRayon } from "./tirs";

export function polygoneLumiere(
  laby: Labyrinthe,
  centre: Position,
  angle: number,
  ouverture: number,
  portee: number,
): Position[] {
  const points: Position[] = [centre];
  const n = CONFIG_JEU.lampe.rayons;
  for (let i = 0; i <= n; i += 1) {
    const a = angle - ouverture / 2 + (ouverture * i) / n;
    const impact = lancerRayon(laby, centre, a, portee);
    // On déborde un peu dans le mur pour qu'il soit visible.
    const d = impact.mur ? impact.distance + 15 : impact.distance;
    points.push({ x: centre.x + Math.cos(a) * d, y: centre.y + Math.sin(a) * d });
  }
  return points;
}

/** Un point est-il dans le cône (ou le halo) sans mur entre les deux ? */
export function estEclaire(
  laby: Labyrinthe,
  centre: Position,
  angle: number,
  ouverture: number,
  portee: number,
  cible: Position,
): boolean {
  const distance = Math.hypot(cible.x - centre.x, cible.y - centre.y);
  // Petit cercle autour du joueur : les murs le bloquent aussi.
  if (distance <= CONFIG_JEU.lampe.halo) {
    return lancerRayon(laby, centre, Math.atan2(cible.y - centre.y, cible.x - centre.x), distance).distance >= distance;
  }
  if (distance > portee) return false;
  const direction = Math.atan2(cible.y - centre.y, cible.x - centre.x);
  const ecart = Math.atan2(Math.sin(direction - angle), Math.cos(direction - angle));
  if (Math.abs(ecart) > ouverture / 2) return false;
  return lancerRayon(laby, centre, direction, distance).distance >= distance;
}
