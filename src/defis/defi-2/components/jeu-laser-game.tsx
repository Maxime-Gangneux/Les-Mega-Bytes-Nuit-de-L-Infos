"use client";

import { useEffect, useRef, useState } from "react";
import { CONFIG_JEU } from "../config";
import { textes } from "../textes";
import { genererLabyrinthe, type Labyrinthe } from "../moteur/labyrinthe";

interface Joueur {
  x: number;
  y: number;
}

const DIRECTIONS_CLAVIER = new Set([
  "z", "q", "s", "d",
  "w", "a",
  "arrowup", "arrowdown", "arrowleft", "arrowright",
]);

export default function JeuLaserGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed, setSeed] = useState(CONFIG_JEU.seedInitiale);
  const [termine, setTermine] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const contexte = canvas?.getContext("2d");

    if (!canvas || !contexte) return;

    const labyrinthe: Labyrinthe = genererLabyrinthe(
      CONFIG_JEU.largeur,
      CONFIG_JEU.hauteur,
      seed,
    );
    const taille = CONFIG_JEU.tailleCase;
    const largeurPixels = labyrinthe.largeur * taille;
    const hauteurPixels = labyrinthe.hauteur * taille;
    const joueur: Joueur = {
      x: (labyrinthe.depart.x + 0.5) * taille,
      y: (labyrinthe.depart.y + 0.5) * taille,
    };
    const touches = new Set<string>();
    let animationId = 0;
    let dernierTemps = 0;
    let partieTerminee = false;

    const ratio = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = largeurPixels * ratio;
    canvas.height = hauteurPixels * ratio;
    contexte.setTransform(ratio, 0, 0, ratio, 0, 0);

    const mur = (x: number, y: number): boolean => {
      const colonne = Math.floor(x / taille);
      const ligne = Math.floor(y / taille);

      if (
        colonne < 0 ||
        ligne < 0 ||
        colonne >= labyrinthe.largeur ||
        ligne >= labyrinthe.hauteur
      ) {
        return true;
      }

      return labyrinthe.grille[ligne][colonne] === 1;
    };

    const peutAvancer = (x: number, y: number): boolean => {
      const rayon = CONFIG_JEU.rayonJoueur;
      return (
        !mur(x - rayon, y - rayon) &&
        !mur(x + rayon, y - rayon) &&
        !mur(x - rayon, y + rayon) &&
        !mur(x + rayon, y + rayon)
      );
    };

    const dessiner = () => {
      contexte.clearRect(0, 0, largeurPixels, hauteurPixels);
      contexte.fillStyle = "#111827";
      contexte.fillRect(0, 0, largeurPixels, hauteurPixels);

      for (let y = 0; y < labyrinthe.hauteur; y += 1) {
        for (let x = 0; x < labyrinthe.largeur; x += 1) {
          if (labyrinthe.grille[y][x] === 1) {
            contexte.fillStyle = "#475569";
            contexte.fillRect(x * taille, y * taille, taille, taille);
          } else {
            contexte.fillStyle = "#1f2937";
            contexte.fillRect(x * taille, y * taille, taille, taille);
          }
        }
      }

      // La sortie est représentée par un carré vert.
      contexte.fillStyle = "#22c55e";
      contexte.fillRect(
        labyrinthe.sortie.x * taille + 4,
        labyrinthe.sortie.y * taille + 4,
        taille - 8,
        taille - 8,
      );

      // Le joueur est un cercle bleu.
      contexte.beginPath();
      contexte.arc(joueur.x, joueur.y, CONFIG_JEU.rayonJoueur, 0, Math.PI * 2);
      contexte.fillStyle = "#38bdf8";
      contexte.fill();
    };

    const gererClavier = (evenement: KeyboardEvent, appuyer: boolean) => {
      const touche = evenement.key.toLowerCase();

      if (DIRECTIONS_CLAVIER.has(touche)) evenement.preventDefault();
      if (appuyer) touches.add(touche);
      else touches.delete(touche);
    };

    const appuyerClavier = (evenement: KeyboardEvent) =>
      gererClavier(evenement, true);
    const relacherClavier = (evenement: KeyboardEvent) =>
      gererClavier(evenement, false);
    const perdreLeFocus = () => touches.clear();

    const mettreAJour = (delta: number) => {
      if (partieTerminee) return;

      let mouvementX = 0;
      let mouvementY = 0;

      if (touches.has("z") || touches.has("w") || touches.has("arrowup")) mouvementY -= 1;
      if (touches.has("s") || touches.has("arrowdown")) mouvementY += 1;
      if (touches.has("q") || touches.has("a") || touches.has("arrowleft")) mouvementX -= 1;
      if (touches.has("d") || touches.has("arrowright")) mouvementX += 1;

      const longueur = Math.hypot(mouvementX, mouvementY);
      if (longueur > 0) {
        mouvementX /= longueur;
        mouvementY /= longueur;
      }

      const distance = CONFIG_JEU.vitesseJoueur * delta;
      const prochainX = joueur.x + mouvementX * distance;
      const prochainY = joueur.y + mouvementY * distance;

      // Vérification séparée des axes : le joueur glisse le long des murs.
      if (peutAvancer(prochainX, joueur.y)) joueur.x = prochainX;
      if (peutAvancer(joueur.x, prochainY)) joueur.y = prochainY;

      const sortieX = (labyrinthe.sortie.x + 0.5) * taille;
      const sortieY = (labyrinthe.sortie.y + 0.5) * taille;

      if (Math.hypot(joueur.x - sortieX, joueur.y - sortieY) < taille * 0.45) {
        partieTerminee = true;
        setTermine(true);
      }
    };

    const boucle = (temps: number) => {
      const delta = dernierTemps === 0 ? 0 : Math.min((temps - dernierTemps) / 1000, 0.05);
      dernierTemps = temps;
      mettreAJour(delta);
      dessiner();
      animationId = window.requestAnimationFrame(boucle);
    };

    window.addEventListener("keydown", appuyerClavier);
    window.addEventListener("keyup", relacherClavier);
    window.addEventListener("blur", perdreLeFocus);
    animationId = window.requestAnimationFrame(boucle);
    dessiner();

    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("keydown", appuyerClavier);
      window.removeEventListener("keyup", relacherClavier);
      window.removeEventListener("blur", perdreLeFocus);
      touches.clear();
    };
  }, [seed]);

  const nouvellePartie = () => {
    setTermine(false);
    setSeed((ancienneSeed) => ancienneSeed + 1);
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>{textes.instructions}</p>
        <span className="rounded border px-2 py-1">
          {textes.seed} : {seed}
        </span>
      </div>

      <div className="w-full overflow-hidden rounded-lg border bg-slate-950 p-2">
        <canvas
          ref={canvasRef}
          aria-label="Labyrinthe du Laser Game"
          className="mx-auto block h-auto w-full max-w-[504px]"
          style={{ imageRendering: "pixelated" }}
        />
      </div>

      {termine && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <p className="font-semibold">{textes.gagne}</p>
          <button
            type="button"
            onClick={nouvellePartie}
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
          >
            {textes.rejouer}
          </button>
        </div>
      )}
    </section>
  );
}
