/**
 * Bots rivaux (ils remplacent le multijoueur) : ils pillent les orbes, voient et entendent
 * le joueur, le traquent par le plus court chemin, anticipent ses mouvements et cassent les murs.
 */
import { CONFIG_JEU } from "../config";
import { choisir } from "./aleatoire";
import { centreCase, caseDe } from "./joueur";
import { DIRECTIONS, distancesDepuis, endommager, estBordure, PASSAGE, type Labyrinthe, type Position } from "./labyrinthe";
import { lancerRayon } from "./tirs";

export type Role = "traqueur" | "pilleur" | "demolisseur";

export const PROFILS: { nom: string; role: Role; couleur: string }[] = [
  { nom: "VIPER", role: "traqueur", couleur: "#f43f5e" },
  { nom: "MIDAS", role: "pilleur", couleur: "#f59e0b" },
  { nom: "BRUTUS", role: "demolisseur", couleur: "#a3e635" },
  { nom: "NOVA", role: "traqueur", couleur: "#fb7185" },
  { nom: "PIXEL", role: "pilleur", couleur: "#fde047" },
  { nom: "TITAN", role: "demolisseur", couleur: "#4ade80" },
];

export interface Bot {
  /** Indice dans PROFILS. */
  id: number;
  x: number;
  y: number;
  cible: Position;
  recharge: number;
  /** Temps restant avant le tir ; 0 = ne vise pas. */
  preavis: number;
  angle: number;
  alerte: number;
  memoire: Position;
}

export function creerBot(laby: Labyrinthe, id: number, joueur: Position, alea: () => number): Bot {
  const libres: Position[] = [];
  for (let y = 1; y < laby.hauteur; y += 2) {
    for (let x = 1; x < laby.largeur; x += 2) {
      const c = centreCase({ x, y });
      if (Math.hypot(c.x - joueur.x, c.y - joueur.y) > 260) libres.push({ x, y });
    }
  }
  const c = libres.length > 0 ? choisir(libres, alea) : { x: laby.largeur - 2, y: laby.hauteur - 2 };
  return { id, ...centreCase(c), cible: c, recharge: CONFIG_JEU.bots.repit, preavis: 0, angle: 0, alerte: 0, memoire: joueur };
}

/** Première case du plus court chemin de `de` vers l'une des destinations. */
function prochaineCase(laby: Labyrinthe, de: Position, vers: Position): Position {
  if (laby.grille[vers.y]?.[vers.x] !== PASSAGE) return de;
  const d = distancesDepuis(laby.grille, vers);
  let meilleur = de;
  for (const k of DIRECTIONS) {
    const v = d[de.y + k.y]?.[de.x + k.x];
    if (v !== undefined && v >= 0 && (d[meilleur.y][meilleur.x] < 0 || v < d[meilleur.y][meilleur.x])) meilleur = { x: de.x + k.x, y: de.y + k.y };
  }
  return meilleur;
}

export interface Monde {
  joueur: Position & { vx: number; vy: number };
  orbes: Position[];
  /** true si le joueur vient de tirer (les bots proches l'entendent). */
  bruit: boolean;
  alea: () => number;
  niveau: number;
}

export interface BilanBots {
  tirs: [Position, Position][];
  touches: Bot[];
  alertes: Bot[];
  pilles: { bot: Bot; orbe: Position }[];
  mursCasses: Position[];
}

export function avancerBots(laby: Labyrinthe, bots: Bot[], m: Monde, delta: number): BilanBots {
  const c = CONFIG_JEU.bots;
  const bilan: BilanBots = { tirs: [], touches: [], alertes: [], pilles: [], mursCasses: [] };
  const j = m.joueur;
  for (const bot of bots) {
    const profil = PROFILS[bot.id];
    bot.recharge = Math.max(0, bot.recharge - delta);
    bot.alerte = Math.max(0, bot.alerte - delta);
    const distance = Math.hypot(j.x - bot.x, j.y - bot.y);
    const versJoueur = Math.atan2(j.y - bot.y, j.x - bot.x);
    const voit = distance < c.portee && lancerRayon(laby, bot, versJoueur, distance).distance >= distance;
    if (voit || (m.bruit && distance < c.ouie)) {
      if (bot.alerte === 0) bilan.alertes.push(bot);
      bot.alerte = c.memoire;
      bot.memoire = { x: j.x, y: j.y };
    }

    if (bot.preavis > 0) {
      bot.preavis -= delta;
      if (bot.preavis <= 0) {
        bot.preavis = 0;
        bot.recharge = Math.max(0.8, c.recharge - 0.15 * m.niveau);
        const impact = lancerRayon(laby, bot, bot.angle, c.portee * 1.4);
        bilan.tirs.push([{ x: bot.x, y: bot.y }, { x: impact.x, y: impact.y }]);
        if (toucheCercle(bot, bot.angle, impact.distance, j, CONFIG_JEU.rayonJoueur + 4)) bilan.touches.push(bot);
        else if (profil.role === "demolisseur" && impact.mur && !estBordure(laby, impact.colonne, impact.ligne)) {
          if (endommager(laby, impact.colonne, impact.ligne, 2)) bilan.mursCasses.push({ x: impact.colonne, y: impact.ligne });
        }
      }
      continue;
    }

    // Tir anticipé ; le démolisseur tire aussi à travers les murs quand il sait où est sa proie.
    const aTravers = profil.role === "demolisseur" && bot.alerte > 0 && distance < 150;
    if (bot.recharge === 0 && (voit || aTravers)) {
      const avance = c.preavis * 0.7;
      bot.angle = Math.atan2(j.y + j.vy * avance - bot.y, j.x + j.vx * avance - bot.x);
      bot.preavis = c.preavis;
      continue;
    }

    const but = centreCase(bot.cible);
    const reste = Math.hypot(but.x - bot.x, but.y - bot.y);
    const pas = (bot.alerte > 0 ? c.vitesseChasse : c.vitesse) * delta;
    if (reste > pas) {
      bot.x += ((but.x - bot.x) / reste) * pas;
      bot.y += ((but.y - bot.y) / reste) * pas;
      continue;
    }
    bot.x = but.x;
    bot.y = but.y;
    const ici = caseDe(but);
    const orbe = m.orbes.find((o) => o.x === ici.x && o.y === ici.y);
    if (orbe) bilan.pilles.push({ bot, orbe });

    let objectif: Position | null = null;
    if (bot.alerte > 0 && profil.role !== "pilleur") objectif = caseDe(bot.memoire);
    // Les traqueurs flairent leur proie en permanence, même sans la voir.
    else if (profil.role === "traqueur") objectif = caseDe(j);
    else if (m.orbes.length > 0 && (profil.role === "pilleur" || m.alea() < 0.6)) {
      const ecart = (o: Position) => Math.abs(o.x - ici.x) + Math.abs(o.y - ici.y);
      objectif = m.orbes.reduce((a, b) => (ecart(b) < ecart(a) && ecart(b) > 0 ? b : a));
    }
    let suivant = objectif ? prochaineCase(laby, ici, objectif) : ici;
    if (suivant === ici) {
      const voisins = DIRECTIONS.map((d) => ({ x: ici.x + d.x, y: ici.y + d.y })).filter((v) => laby.grille[v.y]?.[v.x] === PASSAGE);
      if (voisins.length > 0) suivant = choisir(voisins, m.alea);
    }
    bot.cible = suivant;
  }
  return bilan;
}

/** Le segment parti de `o` avec cet angle passe-t-il à moins de `rayon` de la cible ? */
export function toucheCercle(o: Position, angle: number, longueur: number, cible: Position, rayon: number): boolean {
  const t = Math.max(0, Math.min(longueur, (cible.x - o.x) * Math.cos(angle) + (cible.y - o.y) * Math.sin(angle)));
  return Math.hypot(o.x + Math.cos(angle) * t - cible.x, o.y + Math.sin(angle) * t - cible.y) <= rayon;
}
