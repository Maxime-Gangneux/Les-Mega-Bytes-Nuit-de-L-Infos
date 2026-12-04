/** Rendu canvas « néon » : tout est dessiné par code, sans image. */
import { CONFIG_JEU } from "../config";
import { salleDuNiveau } from "../donnees/salles-musee";
import { STYLES_SALLES } from "../donnees/styles-salles";
import type { Theme } from "../donnees/types";
import { centreCase } from "./joueur";
import { DIRECTIONS, INDESTRUCTIBLE, estBordure, FRAGILE, genreMur, PASSAGE, PIEGE, TRESOR, type Position } from "./labyrinthe";
import { PROFILS } from "./bots";
import type { EffetsVisuels } from "./particules";
import type { Partie } from "./partie";
import { estEclaire, polygoneLumiere } from "./visibilite";
import { lancerRayon } from "./tirs";

type Ctx = CanvasRenderingContext2D;
/** Hauteur apparente des murs (effet de perspective). */
const RELIEF = 0.085;

export function lampe(partie: Partie) {
  let { angle: ouverture, portee }: { angle: number; portee: number } = CONFIG_JEU.lampe;
  portee *= 1 + 0.2 * partie.nombre("optique");
  if (partie.effets.actif("lampe-faible")) {
    ouverture *= 0.7;
    portee *= 0.5;
  }
  if (partie.effets.actif("lampe-puissante")) {
    ouverture *= 1.6;
    portee *= 1.5;
  }
  // Clignotement lent (moins de 2 éclats par seconde).
  if (partie.effets.actif("lampe-clignotante") && partie.ecoule % 0.8 > 0.5) portee = 0;
  return { ouverture, portee };
}

function disque(c: Ctx, p: Position, rayon: number, couleur: string) {
  c.fillStyle = couleur;
  c.beginPath();
  c.arc(p.x, p.y, rayon, 0, Math.PI * 2);
  c.fill();
}

/** Halo lumineux (moins coûteux que shadowBlur). */
function lueur(c: Ctx, p: Position, rayon: number, couleur: string, alpha = 1) {
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rayon);
  g.addColorStop(0, couleur);
  g.addColorStop(1, "transparent");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = alpha;
  disque(c, p, rayon, "transparent");
  c.fillStyle = g;
  c.fill();
  c.restore();
}

function polygone(c: Ctx, p: Position, rayon: number, cotes: number, angle: number) {
  c.beginPath();
  for (let i = 0; i < cotes; i += 1) {
    const a = angle + (i * Math.PI * 2) / cotes;
    c.lineTo(p.x + Math.cos(a) * rayon, p.y + Math.sin(a) * rayon);
  }
  c.closePath();
}

function sol(c: Ctx, partie: Partie, teinte: number) {
  const t = CONFIG_JEU.tailleCase;
  const { laby } = partie;
  c.fillStyle = "#070b18";
  c.fillRect(0, 0, laby.largeur * t, laby.hauteur * t);
  c.strokeStyle = `hsla(${teinte},80%,60%,0.09)`;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x < laby.largeur; x += 1) {
    for (let y = 0; y < laby.hauteur; y += 1) {
      if (laby.grille[y][x] === PASSAGE) c.rect(x * t + 3.5, y * t + 3.5, t - 7, t - 7);
    }
  }
  c.stroke();
}

/** Motif de sol propre à chaque type de salle. */
function motif(c: Ctx, theme: Theme, x: number, y: number, t: number) {
  const m = t / 2;
  c.beginPath();
  if (theme === "decouverte") {
    c.arc(x + m, y + m, 4, 0, Math.PI * 2);
    c.moveTo(x + m + 10, y + m);
    c.arc(x + m, y + m, 10, 0, Math.PI * 2);
  } else if (theme === "invention") {
    for (let k = 7; k < t; k += 7) {
      c.moveTo(x + k, y); c.lineTo(x + k, y + t);
      c.moveTo(x, y + k); c.lineTo(x + t, y + k);
    }
  } else if (theme === "hasard") {
    for (let k = 0; k < 16; k += 1) if ((k + Math.floor(k / 4)) % 2 === 0) c.rect(x + (k % 4) * (t / 4) + 1, y + Math.floor(k / 4) * (t / 4) + 1, t / 4 - 2, t / 4 - 2);
  } else if (theme === "collectif") {
    for (const [ox, oy] of [[7, 7], [21, 7], [14, 20]]) { c.moveTo(x + ox + 5, y + oy); c.arc(x + ox, y + oy, 5, 0, Math.PI * 2); }
    c.moveTo(x + 7, y + 7); c.lineTo(x + 21, y + 7); c.lineTo(x + 14, y + 20); c.closePath();
  } else if (theme === "aventure") {
    for (let k = 4; k < t; k += 9) { c.moveTo(x + 4, y + k + 5); c.lineTo(x + m, y + k); c.lineTo(x + t - 4, y + k + 5); }
  } else {
    for (let k = 4; k < t * 2; k += 8) { c.moveTo(x + Math.min(k, t), y + Math.max(0, k - t)); c.lineTo(x + Math.max(0, k - t), y + Math.min(k, t)); }
  }
  c.stroke();
}

/** Chaque salle colore le sol autour d'elle (jusqu'à deux cases de couloir). */
function solDesSalles(c: Ctx, partie: Partie) {
  const t = CONFIG_JEU.tailleCase;
  const { laby } = partie;
  for (const salle of laby.salles) {
    const { couleur } = STYLES_SALLES[salle.theme];
    const zone = [{ x: salle.x, y: salle.y }];
    for (let i = 0, fin = 1, pas = 0; pas < 2; pas += 1, fin = zone.length) {
      for (; i < fin; i += 1) {
        for (const d of DIRECTIONS) {
          const x = zone[i].x + d.x;
          const y = zone[i].y + d.y;
          if (laby.grille[y]?.[x] === PASSAGE && !zone.some((z) => z.x === x && z.y === y)) zone.push({ x, y });
        }
      }
    }
    c.save();
    c.fillStyle = couleur;
    c.strokeStyle = couleur;
    c.lineWidth = 1.5;
    for (const z of zone) {
      c.globalAlpha = salle.utilisee ? 0.08 : 0.42;
      c.fillRect(z.x * t, z.y * t, t, t);
      c.globalAlpha = salle.utilisee ? 0.2 : 0.8;
      motif(c, salle.theme, z.x * t, z.y * t, t);
    }
    c.restore();
  }
}

/** Emblème et nom de chaque salle, dessinés par-dessus les murs pour rester lisibles. */
function emblemesDesSalles(c: Ctx, partie: Partie, temps: number) {
  const t = CONFIG_JEU.tailleCase;
  for (const salle of partie.laby.salles) {
    const { couleur, nom } = STYLES_SALLES[salle.theme];
    c.save();
    c.strokeStyle = couleur;
    if (!salle.utilisee) {
      const p = centreCase(salle);
      c.globalAlpha = 1;
      c.lineWidth = 3;
      c.setLineDash([8, 6]);
      c.lineDashOffset = -temps * 20;
      c.beginPath();
      c.arc(p.x, p.y, t * 0.85, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = "#020617";
      c.beginPath();
      c.arc(p.x, p.y, 12, 0, Math.PI * 2);
      c.fill();
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.save();
      c.setLineDash([]);
      c.lineWidth = 1.2;
      c.beginPath();
      c.rect(p.x - 7, p.y - 7, 14, 14);
      c.clip();
      motif(c, salle.theme, p.x - t / 2, p.y - t / 2, t);
      c.restore();
      c.fillStyle = "#fff";
      c.font = "bold 9px system-ui, sans-serif";
      c.lineWidth = 3;
      c.strokeStyle = "#020617";
      c.strokeText(nom.toUpperCase(), p.x, p.y + 24);
      c.fillText(nom.toUpperCase(), p.x, p.y + 24);
    }
    c.restore();
  }
}

/** Murs extrudés : le sommet s'écarte du centre de la caméra, ce qui donne du relief. */
function murs(c: Ctx, partie: Partie, teinte: number, centre: Position, vue: { x: number; y: number; l: number; h: number }) {
  const t = CONFIG_JEU.tailleCase;
  const { laby } = partie;
  const invisibles = partie.effets.actif("murs-invisibles");
  const blocs: { x: number; y: number; type: number; hx: number; hy: number }[] = [];
  const x0 = Math.max(0, Math.floor(vue.x / t) - 2);
  const y0 = Math.max(0, Math.floor(vue.y / t) - 2);
  const x1 = Math.min(laby.largeur, Math.ceil((vue.x + vue.l) / t) + 2);
  const y1 = Math.min(laby.hauteur, Math.ceil((vue.y + vue.h) / t) + 2);
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const type = laby.grille[y][x];
      if (type === PASSAGE || (invisibles && !estBordure(laby, x, y))) continue;
      blocs.push({ x, y, type, hx: ((x + 0.5) * t - centre.x) * RELIEF, hy: ((y + 0.5) * t - centre.y) * RELIEF });
    }
  }
  // Les plus éloignés d'abord.
  blocs.sort((a, b) => Math.hypot(b.hx, b.hy) - Math.hypot(a.hx, a.hy));
  const contour = new Path2D();
  for (const b of blocs) {
    const px = b.x * t;
    const py = b.y * t;
    const fragile = b.type === FRAGILE || b.type === PIEGE || b.type === INDESTRUCTIBLE;
    const or = b.type === TRESOR;
    const coins = [[px, py], [px + t, py], [px + t, py + t], [px, py + t]];
    for (let i = 0; i < 4; i += 1) {
      const [ax, ay] = coins[i];
      const [bx, by] = coins[(i + 1) % 4];
      c.fillStyle = or ? (i % 2 ? "#a16207" : "#854d0e") : fragile ? (i % 2 ? "#5a2c0c" : "#43210a") : `hsl(${teinte},60%,${i % 2 ? 13 : 9}%)`;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.lineTo(bx + b.hx, by + b.hy);
      c.lineTo(ax + b.hx, ay + b.hy);
      c.fill();
    }
    const sx = px + b.hx;
    const sy = py + b.hy;
    c.fillStyle = or ? "#ca8a04" : fragile ? "#7c3f12" : `hsl(${teinte},45%,19%)`;
    c.fillRect(sx, sy, t + 0.6, t + 0.6);
    if (laby.grille[b.y - 1]?.[b.x] === PASSAGE) { contour.moveTo(sx, sy); contour.lineTo(sx + t, sy); }
    if (laby.grille[b.y + 1]?.[b.x] === PASSAGE) { contour.moveTo(sx, sy + t); contour.lineTo(sx + t, sy + t); }
    if (laby.grille[b.y]?.[b.x - 1] === PASSAGE) { contour.moveTo(sx, sy); contour.lineTo(sx, sy + t); }
    if (laby.grille[b.y]?.[b.x + 1] === PASSAGE) { contour.moveTo(sx + t, sy); contour.lineTo(sx + t, sy + t); }
    if (fragile) {
      // Fissure IDENTIQUE pour les vrais et les faux murs fragiles.
      c.strokeStyle = "#fdba74";
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(sx + 7, sy + 4);
      c.lineTo(sx + 17, sy + 12);
      c.lineTo(sx + 10, sy + 17);
      c.lineTo(sx + 22, sy + 24);
      c.stroke();
    }
    if (or) {
      c.fillStyle = "#fef9c3";
      polygone(c, { x: sx + t / 2, y: sy + t / 2 }, 7, 4, 0);
      c.fill();
    }
    // Fissures qui s'aggravent à chaque impact.
    const coups = laby.degats[b.y * laby.largeur + b.x] ?? 0;
    if (coups > 0) {
      const usure = coups / CONFIG_JEU.murs[genreMur(laby, b.x, b.y)].resistance;
      c.strokeStyle = "#f8fafc";
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = 0; i < Math.ceil(usure * 6); i += 1) {
        const a = i * 2.4 + b.x;
        c.moveTo(sx + t / 2, sy + t / 2);
        c.lineTo(sx + t / 2 + Math.cos(a) * 7, sy + t / 2 + Math.sin(a + 0.5) * 7);
        c.lineTo(sx + t / 2 + Math.cos(a) * 13, sy + t / 2 + Math.sin(a) * 13);
      }
      c.stroke();
    }
  }
  return contour;
}

function miniPlan(c: Ctx, partie: Partie, fx: EffetsVisuels, cone: Position[]) {
  const t = CONFIG_JEU.tailleCase;
  const { laby, joueur } = partie;
  if (fx.labyConnu !== laby) {
    fx.labyConnu = laby;
    fx.vues.clear();
  }
  const voir = (x: number, y: number) => fx.vues.add(Math.floor(y / t) * laby.largeur + Math.floor(x / t));
  voir(joueur.x, joueur.y);
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
    const r = lancerRayon(laby, joueur, a, CONFIG_JEU.lampe.halo);
    voir(r.x + Math.cos(a), r.y + Math.sin(a));
  }
  cone.forEach((p, i) => {
    if (i % 3 !== 0) return;
    for (const k of [0.35, 0.65, 0.9, 1]) voir(joueur.x + (p.x - joueur.x) * k, joueur.y + (p.y - joueur.y) * k);
  });
  const e = 4;
  const ox = CONFIG_JEU.camera.largeur - laby.largeur * e - 10;
  const oy = 10;
  c.fillStyle = "rgba(2,6,23,0.8)";
  c.fillRect(ox - 4, oy - 4, laby.largeur * e + 8, laby.hauteur * e + 8);
  c.strokeStyle = "rgba(34,211,238,0.6)";
  c.lineWidth = 1;
  c.strokeRect(ox - 4, oy - 4, laby.largeur * e + 8, laby.hauteur * e + 8);
  for (const k of fx.vues) {
    const x = k % laby.largeur;
    const y = Math.floor(k / laby.largeur);
    const type = laby.grille[y]?.[x];
    if (type === undefined) continue;
    c.fillStyle = type === PASSAGE ? "#334155" : type === 1 ? "#0f172a" : type === TRESOR ? "#ca8a04" : "#c2410c";
    c.fillRect(ox + x * e, oy + y * e, e, e);
  }
  const point = (x: number, y: number, couleur: string, r = 2.5) => disque(c, { x: ox + x * e, y: oy + y * e }, r, couleur);
  const connu = (p: Position) => fx.vues.has(p.y * laby.largeur + p.x);
  laby.salles.forEach((s) => !s.utilisee && connu(s) && point(s.x + 0.5, s.y + 0.5, STYLES_SALLES[s.theme].couleur, 3.5));
  partie.fragments.forEach((f) => connu(f) && point(f.x + 0.5, f.y + 0.5, "#fbbf24", 3));
  if (connu(laby.sortie)) point(laby.sortie.x + 0.5, laby.sortie.y + 0.5, "#34d399", 3.5);
  point(joueur.x / t, joueur.y / t, "#38bdf8", 3);
}

/** Souvenir du décor (murs et sol seulement : jamais les ennemis ni les objets). */
function brouillard(c: Ctx, partie: Partie, fx: EffetsVisuels) {
  const t = CONFIG_JEU.tailleCase;
  const { laby } = partie;
  if (fx.labyConnu !== laby) return;
  for (const k of fx.vues) {
    const x = k % laby.largeur;
    const y = Math.floor(k / laby.largeur);
    const type = laby.grille[y]?.[x];
    if (type === undefined) continue;
    c.fillStyle = type === PASSAGE ? "#070d18" : type === TRESOR ? "#2e2509" : type === 1 ? "#172a3d" : "#2c1a0e";
    c.fillRect(x * t, y * t, t + 0.6, t + 0.6);
  }
}

/** Caméra qui suit le joueur ; elle dézoome quand la carte est révélée. */
function cadrer(partie: Partie, fx: EffetsVisuels) {
  const t = CONFIG_JEU.tailleCase;
  const { largeur: L, hauteur: H, zoom } = CONFIG_JEU.camera;
  const monde = { l: partie.laby.largeur * t, h: partie.laby.hauteur * t };
  const ensemble = Math.min(L / monde.l, H / monde.h);
  const voulu = partie.effets.actif("carte-revelee") ? ensemble : zoom;
  const z = fx.camera.zoom === 0 || fx.calme ? voulu : fx.camera.zoom + (voulu - fx.camera.zoom) * 0.08;
  const borne = (v: number, vueTaille: number, max: number) => (vueTaille >= max ? (max - vueTaille) / 2 : Math.max(0, Math.min(max - vueTaille, v)));
  fx.camera = { zoom: z, x: borne(partie.joueur.x - L / z / 2, L / z, monde.l), y: borne(partie.joueur.y - H / z / 2, H / z, monde.h) };
  return { x: fx.camera.x, y: fx.camera.y, l: L / z, h: H / z, z };
}

export function dessiner(canvas: HTMLCanvasElement, ombreToile: HTMLCanvasElement, partie: Partie, fx: EffetsVisuels): void {
  const t = CONFIG_JEU.tailleCase;
  const { laby, joueur, effets } = partie;
  const { largeur: L, hauteur: H } = CONFIG_JEU.camera;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  for (const toile of [canvas, ombreToile]) {
    if (toile.width !== Math.round(L * ratio) || toile.height !== Math.round(H * ratio)) {
      toile.width = Math.round(L * ratio);
      toile.height = Math.round(H * ratio);
    }
  }
  const c = canvas.getContext("2d");
  const o = ombreToile.getContext("2d");
  if (!c || !o) return;
  const temps = fx.calme ? 0 : partie.ecoule;
  const teinte = salleDuNiveau(partie.niveau).teinte;
  const vue = cadrer(partie, fx);
  const monde = (ctx: Ctx) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (effets.actif("ecran-retourne")) {
      ctx.translate(L, H);
      ctx.rotate(Math.PI);
    }
    ctx.scale(vue.z, vue.z);
    ctx.translate(-vue.x, -vue.y);
  };
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.fillStyle = "#020617";
  c.fillRect(0, 0, L, H);
  monde(c);
  if (fx.secousse > 0 && !fx.calme) c.translate((Math.random() - 0.5) * 14 * fx.secousse, (Math.random() - 0.5) * 14 * fx.secousse);

  sol(c, partie, teinte);
  solDesSalles(c, partie);

  const { ouverture, portee } = lampe(partie);
  const revelee = effets.actif("carte-revelee");
  const cone = portee > 0 ? polygoneLumiere(laby, joueur, joueur.angle, ouverture, portee) : [];
  const cercle = polygoneLumiere(laby, joueur, joueur.angle, Math.PI * 2, CONFIG_JEU.lampe.halo);
  const tracer = (ctx: Ctx, forme: Position[] = cone) => {
    ctx.beginPath();
    forme.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };

  const halo = c.createRadialGradient(joueur.x, joueur.y, 0, joueur.x, joueur.y, portee || CONFIG_JEU.lampe.portee);
  halo.addColorStop(0, "rgba(186,230,253,0.35)");
  halo.addColorStop(1, "rgba(186,230,253,0)");
  c.fillStyle = halo;
  tracer(c, cercle);
  c.fill();

  // Faisceau chaud.
  if (cone.length > 0) {
    const g = c.createRadialGradient(joueur.x, joueur.y, 0, joueur.x, joueur.y, portee);
    g.addColorStop(0, "rgba(186,230,253,0.35)");
    g.addColorStop(1, "rgba(186,230,253,0)");
    c.fillStyle = g;
    tracer(c);
    c.fill();
  }

  const centre = { x: vue.x + vue.l / 2, y: vue.y + vue.h / 2 };
  const contour = murs(c, partie, teinte, centre, vue);
  const aretes = (alpha: number) => {
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = `hsla(${teinte},100%,60%,0.3)`;
    c.lineWidth = 6;
    c.stroke(contour);
    c.strokeStyle = `hsl(${teinte},100%,72%)`;
    c.lineWidth = 1.5;
    c.stroke(contour);
    c.restore();
  };
  aretes(1);
  emblemesDesSalles(c, partie, temps);

  const visible = (p: Position) => revelee || estEclaire(laby, joueur, joueur.angle, ouverture, portee, p);
  // Objets lumineux : ils percent l'obscurité et guident le joueur.
  for (const orbe of partie.orbes) {
    const p = centreCase(orbe);
    const eclaire = visible(p);
    lueur(c, p, eclaire ? 14 : 7, "#22d3ee", eclaire ? 0.8 : 0.5);
    disque(c, p, 2.5 + Math.sin(temps * 5 + orbe.x) * 0.6, "#a5f3fc");
  }
  for (const fragment of partie.fragments) {
    const p = centreCase(fragment);
    lueur(c, p, 34 + Math.sin(temps * 3) * 8, "#f59e0b", 0.75);
    c.fillStyle = "#fde68a";
    polygone(c, p, 9, 4, -Math.PI / 2);
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 1.5;
    c.stroke();
  }
  const sortie = centreCase(laby.sortie);
  const ouverte = partie.fragments.length === 0;
  lueur(c, sortie, ouverte ? 60 : 22, ouverte ? "#34d399" : "#64748b", ouverte ? 0.9 : 0.6);
  c.strokeStyle = ouverte ? "#a7f3d0" : "#94a3b8";
  c.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    c.beginPath();
    const a = temps * (ouverte ? 4 : 1) + i * 2.1;
    c.arc(sortie.x, sortie.y, 5 + i * 3.5, a, a + 4);
    c.stroke();
  }

  const chasseur = partie.ombre;
  if (chasseur) {
    const fige = chasseur.gel > 0;
    lueur(c, chasseur, 44, fige ? "#38bdf8" : "#d946ef", 0.75);
    disque(c, chasseur, 11 + Math.sin(temps * 9) * 1.5, "#1e0525");
    c.strokeStyle = fige ? "#bae6fd" : "#f0abfc";
    c.lineWidth = 2;
    polygone(c, chasseur, 15, 7, temps * (fige ? 0 : 2.5));
    c.stroke();
    disque(c, { x: chasseur.x - 4, y: chasseur.y - 2 }, 2, "#fff");
    disque(c, { x: chasseur.x + 4, y: chasseur.y - 2 }, 2, "#fff");
  }

  for (const bot of partie.bots) {
    if (bot.preavis <= 0) continue;
    c.strokeStyle = "rgba(251,113,133,0.8)";
    c.setLineDash([6, 6]);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(bot.x, bot.y);
    c.lineTo(bot.x + Math.cos(bot.angle) * CONFIG_JEU.bots.portee, bot.y + Math.sin(bot.angle) * CONFIG_JEU.bots.portee);
    c.stroke();
    c.setLineDash([]);
    lueur(c, bot, 18, "#f43f5e");
  }

  for (const bot of partie.bots) {
    const profil = PROFILS[bot.id];
    lueur(c, bot, 28, profil.couleur, 0.75);
    c.fillStyle = profil.couleur;
    polygone(c, bot, 11, profil.role === "demolisseur" ? 4 : profil.role === "pilleur" ? 6 : 3, bot.preavis > 0 ? bot.angle : temps * 3);
    c.fill();
    disque(c, bot, 3, "#fff");
    c.font = "bold 9px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText(`${profil.nom}${bot.alerte > 0 ? " !" : ""}`, bot.x, bot.y - 15);
  }
  for (const m of partie.meteores) {
    if (m.dans > 1.4 || !visible(m)) continue;
    c.strokeStyle = "#fb7185";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(m.x, m.y, 40, 0, Math.PI * 2);
    c.stroke();
    disque(c, m, 40 * (1 - m.dans / 1.4), "rgba(244,63,94,0.4)");
  }

  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineCap = "round";
  for (const trace of partie.traces) {
    const couleur = trace.ennemi ? "244,63,94" : "34,211,238";
    for (const [epaisseur, style] of [[12, `rgba(${couleur},0.2)`], [5, `rgba(${couleur},0.8)`], [1.5, "#fff"]] as const) {
      c.strokeStyle = style;
      c.lineWidth = epaisseur;
      c.beginPath();
      c.moveTo(trace.de.x, trace.de.y);
      c.lineTo(trace.a.x, trace.a.y);
      c.stroke();
    }
    lueur(c, trace.a, 20, `rgb(${couleur})`);
  }
  for (const p of fx.particules) {
    c.globalAlpha = p.vie / p.max;
    c.fillStyle = p.couleur;
    c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  c.restore();

  // Obscurité : noir partout, avec un léger brouillard de guerre sur les zones déjà explorées.
  if (!revelee) {
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = "source-over";
    o.fillStyle = "#000";
    o.fillRect(0, 0, ombreToile.width, ombreToile.height);
    monde(o);
    brouillard(o, partie, fx);
    o.globalCompositeOperation = "destination-out";
    o.fillStyle = "#000";
    if (cone.length > 0) {
      tracer(o);
      o.fill();
    }
    tracer(o, cercle);
    o.fill();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(ombreToile, 0, 0);
    c.restore();
  }

  if (effets.actif("radar")) {
    c.strokeStyle = "#34d399";
    c.lineWidth = 3;
    for (const r of [t * 0.8, t * (1 + (partie.ecoule % 1) * 1.5)]) {
      c.beginPath();
      c.arc(sortie.x, sortie.y, r, 0, Math.PI * 2);
      c.stroke();
    }
  }

  // Joueur.
  const chaud = partie.surchauffe > 0;
  const couleur = chaud ? `hsl(${(temps * 220) % 60},100%,60%)` : partie.etourdi > 0 ? "#facc15" : "#38bdf8";
  lueur(c, joueur, chaud ? 55 : 30, couleur, chaud ? 1 : 0.7);
  if (chaud) {
    c.strokeStyle = couleur;
    c.lineWidth = 2;
    polygone(c, joueur, 19, 6, temps * 6);
    c.stroke();
  }
  c.save();
  c.translate(joueur.x, joueur.y);
  c.rotate(joueur.angle);
  c.fillStyle = couleur;
  c.strokeStyle = "#f0f9ff";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-8, 8);
  c.lineTo(-4, 0);
  c.lineTo(-8, -8);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
  if (!fx.calme && Math.hypot(joueur.vx, joueur.vy) > 40) fx.exploser(joueur.x - Math.cos(joueur.angle) * 8, joueur.y - Math.sin(joueur.angle) * 8, "#0ea5e9", 1, 18);

  c.font = "bold 13px system-ui, sans-serif";
  c.textAlign = "center";
  for (const x of fx.textes) {
    c.save();
    c.translate(x.x, x.y);
    if (effets.actif("ecran-retourne")) c.rotate(Math.PI);
    c.globalAlpha = Math.min(1, x.vie * 2);
    c.lineWidth = 3;
    c.strokeStyle = "#020617";
    c.strokeText(x.texte, 0, 0);
    c.fillStyle = x.couleur;
    c.fillText(x.texte, 0, 0);
    c.restore();
  }

  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Vignette permanente, rouge quand le danger approche.
  const proche = chasseur && chasseur.gel <= 0 ? Math.max(0, 1 - Math.hypot(chasseur.x - joueur.x, chasseur.y - joueur.y) / 220) : 0;
  const danger = Math.max(proche, partie.tempsRestant < 20 ? 0.5 : 0);
  const g = c.createRadialGradient(L / 2, H / 2, H * 0.4, L / 2, H / 2, L * 0.65);
  g.addColorStop(0, "transparent");
  g.addColorStop(1, partie.surchauffe > 0 ? "rgba(249,115,22,0.5)" : danger > 0 ? `rgba(225,29,72,${danger * 0.65})` : "rgba(0,0,0,0.55)");
  c.fillStyle = g;
  c.fillRect(0, 0, L, H);

  miniPlan(c, partie, fx, cone);

  if (fx.eclair.force > 0) {
    c.globalAlpha = fx.eclair.force * 0.6;
    c.fillStyle = fx.eclair.couleur;
    c.fillRect(0, 0, L, H);
    c.globalAlpha = 1;
  }
  if (fx.titre.vie > 0) {
    c.globalAlpha = Math.min(1, fx.titre.vie);
    c.textAlign = "center";
    c.fillStyle = "rgba(2,6,23,0.7)";
    c.fillRect(0, H * 0.3, L, 90);
    c.fillStyle = "#fde68a";
    c.font = "900 34px system-ui, sans-serif";
    c.fillText(fx.titre.texte.toUpperCase(), L / 2, H * 0.3 + 45);
    c.fillStyle = "#e2e8f0";
    c.font = "600 16px system-ui, sans-serif";
    c.fillText(fx.titre.sous, L / 2, H * 0.3 + 72);
    c.globalAlpha = 1;
  }
}
