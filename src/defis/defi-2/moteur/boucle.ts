/** Relie la simulation au navigateur : boucle à pas fixe, clavier, souris, nettoyage. */
import { CONFIG_JEU } from "../config";
import { CODE_KONAMI, entreesVides } from "./entrees";
import type { Partie } from "./partie";
import type { EffetsVisuels } from "./particules";
import { dessiner } from "./rendu";

const HAUT = ["z", "w", "arrowup"];
const BAS = ["s", "arrowdown"];
const GAUCHE = ["q", "a", "arrowleft"];
const DROITE = ["d", "arrowright"];
const UTILES = new Set([...HAUT, ...BAS, ...GAUCHE, ...DROITE, " ", "e"]);

/** Démarre la boucle ; retourne la fonction d'arrêt (idempotente). */
export function lancerBoucle(canvas: HTMLCanvasElement, partie: Partie, visuels: EffetsVisuels, surImage: (fps: number) => void): () => void {
  const ombre = document.createElement("canvas");
  const touches = new Set<string>();
  const saisie: string[] = [];
  let souris: { x: number; y: number } | null = null;
  let tir = false;
  let accessoire = false;
  let konami = false;
  let id = 0;
  let precedent: number | null = null;
  let accumulateur = 0;

  const position = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width) * CONFIG_JEU.camera.largeur;
    let y = ((e.clientY - r.top) / r.height) * CONFIG_JEU.camera.hauteur;
    if (partie.effets.actif("ecran-retourne")) {
      x = CONFIG_JEU.camera.largeur - x;
      y = CONFIG_JEU.camera.hauteur - y;
    }
    const zoom = visuels.camera.zoom || 1;
    return { x: x / zoom + visuels.camera.x, y: y / zoom + visuels.camera.y };
  };

  const appui = (e: KeyboardEvent) => {
    // On ne vole pas les touches d'un champ de saisie.
    if (e.target instanceof HTMLInputElement || partie.etat !== "EN_JEU") return;
    const touche = e.key.toLowerCase();
    if (UTILES.has(touche)) e.preventDefault();
    touches.add(touche);
    if (e.repeat) return;
    if (touche === " ") {
      tir = true;
      souris = null; // variante « clavier seul »
    }
    if (touche === "e") accessoire = true;
    saisie.push(touche);
    if (saisie.length > CODE_KONAMI.length) saisie.shift();
    if (CODE_KONAMI.every((k, i) => saisie[i] === k)) konami = true;
  };
  const relache = (e: KeyboardEvent) => touches.delete(e.key.toLowerCase());
  const bouge = (e: PointerEvent) => (souris = position(e));
  const clic = (e: PointerEvent) => {
    if (partie.etat !== "EN_JEU") return;
    souris = position(e);
    tir = true;
  };
  const oublier = () => {
    touches.clear();
    precedent = null; // reprise sans saut de temps
  };

  const image = (temps: number) => {
    const ecart = precedent === null ? 0 : Math.min((temps - precedent) / 1000, 0.1);
    precedent = temps;
    accumulateur += ecart;
    while (accumulateur >= CONFIG_JEU.pas) {
      accumulateur -= CONFIG_JEU.pas;
      const e = entreesVides();
      const presse = (liste: string[]) => (liste.some((k) => touches.has(k)) ? 1 : 0);
      e.dx = presse(DROITE) - presse(GAUCHE);
      e.dy = presse(BAS) - presse(HAUT);
      e.visee = souris ? Math.atan2(souris.y - partie.joueur.y, souris.x - partie.joueur.x) : null;
      e.tirer = tir;
      e.accessoire = accessoire;
      e.konami = konami;
      tir = accessoire = konami = false;
      const avant = partie.etat;
      partie.avancer(e);
      if (avant !== partie.etat) touches.clear();
    }
    visuels.avancer(partie.etat === "EN_JEU" ? ecart : 0);
    dessiner(canvas, ombre, partie, visuels);
    surImage(ecart > 0 ? 1 / ecart : 0);
    id = requestAnimationFrame(image);
  };

  window.addEventListener("keydown", appui);
  window.addEventListener("keyup", relache);
  window.addEventListener("blur", oublier);
  document.addEventListener("visibilitychange", oublier);
  canvas.addEventListener("pointermove", bouge);
  canvas.addEventListener("pointerdown", clic);
  id = requestAnimationFrame(image);

  return () => {
    cancelAnimationFrame(id);
    window.removeEventListener("keydown", appui);
    window.removeEventListener("keyup", relache);
    window.removeEventListener("blur", oublier);
    document.removeEventListener("visibilitychange", oublier);
    canvas.removeEventListener("pointermove", bouge);
    canvas.removeEventListener("pointerdown", clic);
  };
}
