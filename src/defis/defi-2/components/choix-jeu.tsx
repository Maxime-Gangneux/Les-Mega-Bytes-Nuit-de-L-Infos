"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { textes } from "../textes";
import JeuTexte from "../texte/jeu-texte";
import JeuLaserGame from "./jeu-laser-game";

/** Choix entre le labyrinthe en 2D et sa version en texte interactif. */
export function ChoixJeu() {
  const [version, setVersion] = useState<"laser" | "texte">("laser");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {(["laser", "texte"] as const).map((v) => (
          <Button key={v} variant={v === version ? "default" : "outline"} aria-pressed={v === version} onClick={() => setVersion(v)}>
            {textes.versions[v]}
          </Button>
        ))}
      </div>
      {version === "laser" ? <JeuLaserGame /> : <JeuTexte />}
    </div>
  );
}
