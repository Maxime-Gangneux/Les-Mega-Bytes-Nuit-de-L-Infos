/** Lancer de rayon sur la grille (algorithme DDA) : utilisé par les tirs et la lampe. */
import { CONFIG_JEU } from "../config";
import { endommager, estSolide, INDESTRUCTIBLE, type GenreMur, type Labyrinthe, type Position } from "./labyrinthe";
import type { TypeTir } from "../donnees/accessoires";

export interface Impact {
  distance: number;
  x: number;
  y: number;
  colonne: number;
  ligne: number;
  /** true si la face touchée est verticale (sert au rebond). */
  faceVerticale: boolean;
  mur: boolean;
}

export function lancerRayon(laby: Labyrinthe, depart: Position, angle: number, portee: number): Impact {
  const t = CONFIG_JEU.tailleCase;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let colonne = Math.floor(depart.x / t);
  let ligne = Math.floor(depart.y / t);
  const pasX = dx > 0 ? 1 : -1;
  const pasY = dy > 0 ? 1 : -1;
  const deltaX = Math.abs(t / (dx || 1e-9));
  const deltaY = Math.abs(t / (dy || 1e-9));
  let prochainX = ((dx > 0 ? (colonne + 1) * t - depart.x : depart.x - colonne * t) / t) * deltaX;
  let prochainY = ((dy > 0 ? (ligne + 1) * t - depart.y : depart.y - ligne * t) / t) * deltaY;

  for (;;) {
    const faceVerticale = prochainX < prochainY;
    const distance = faceVerticale ? prochainX : prochainY;
    if (distance >= portee) {
      return { distance: portee, x: depart.x + dx * portee, y: depart.y + dy * portee, colonne, ligne, faceVerticale, mur: false };
    }
    if (faceVerticale) {
      colonne += pasX;
      prochainX += deltaX;
    } else {
      ligne += pasY;
      prochainY += deltaY;
    }
    if (estSolide(laby, colonne, ligne)) {
      return { distance, x: depart.x + dx * distance, y: depart.y + dy * distance, colonne, ligne, faceVerticale, mur: true };
    }
  }
}

export interface ResultatTir {
  /** Segments dessinés à l'écran. */
  segments: [Position, Position][];
  detruits: (Position & { genre: GenreMur })[];
  /** Murs abîmés mais encore debout. */
  touches: Position[];
  /** Le rayon a fini sur un mur indestructible. */
  indestructible: boolean;
}

/** Résout un projectile instantané et modifie la grille. Le tir « lourd » frappe deux fois plus fort. */
export function resoudreTir(laby: Labyrinthe, depart: Position, angle: number, type: TypeTir): ResultatTir {
  const resultat: ResultatTir = { segments: [], detruits: [], touches: [], indestructible: false };
  let origine = depart;
  let direction = angle;
  let rebonds = type.rebonds;
  let epaisseurs = type.epaisseurs;
  const frapper = (x: number, y: number, force: number) => {
    const genre = endommager(laby, x, y, force);
    if (genre) resultat.detruits.push({ x, y, genre });
    return genre !== null;
  };

  for (;;) {
    const impact = lancerRayon(laby, origine, direction, CONFIG_JEU.porteeLaser);
    resultat.segments.push([origine, { x: impact.x, y: impact.y }]);
    if (!impact.mur || laby.grille[impact.ligne]?.[impact.colonne] === undefined) break;

    if (rebonds > 0) {
      rebonds -= 1;
      // On recule d'un cheveu pour repartir depuis le couloir.
      origine = { x: impact.x - Math.cos(direction) * 0.01, y: impact.y - Math.sin(direction) * 0.01 };
      direction = impact.faceVerticale ? Math.PI - direction : -direction;
      continue;
    }

    if (laby.grille[impact.ligne][impact.colonne] === INDESTRUCTIBLE) {
      resultat.indestructible = true;
      break;
    }

    const casse = frapper(impact.colonne, impact.ligne, type.epaisseurs);
    if (!casse) resultat.touches.push({ x: impact.x, y: impact.y });
    if (type.large) {
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) frapper(impact.colonne + ox, impact.ligne + oy, 1);
    }
    epaisseurs -= 1;
    if (!casse || epaisseurs <= 0) break;
    origine = { x: impact.x, y: impact.y };
  }
  return resultat;
}
