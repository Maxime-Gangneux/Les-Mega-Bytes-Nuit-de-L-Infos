"use client";

import JeuLaserGame from "./jeu-laser-game";

/** Version « télé » : tout est dimensionné sur la hauteur de l'écran, sans défilement en partie. */
export function JeuTele() {
  return (
    <div tabIndex={-1} className="dark mx-auto h-full w-full max-w-[max(40rem,calc((100dvh_-_13rem)*1.5_+_2rem))] overflow-y-auto bg-slate-950 outline-none [--hauteur-jeu:calc(100dvh_-_13rem)]">
      <JeuLaserGame />
    </div>
  );
}
