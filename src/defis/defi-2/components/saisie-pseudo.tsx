"use client";

import { textes } from "../textes";

export function SaisiePseudo({ valeur, changer }: { valeur: string; changer: (v: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <label htmlFor="pseudo-laser" className="text-sm font-medium">{textes.pseudo}</label>
      <input
        id="pseudo-laser"
        value={valeur}
        maxLength={12}
        autoComplete="off"
        onChange={(e) => changer(e.target.value)}
        className="w-60 rounded-md border bg-background px-3 py-2 text-sm"
      />
      <p className="text-xs text-muted-foreground">{textes.aidePseudo}</p>
    </div>
  );
}
