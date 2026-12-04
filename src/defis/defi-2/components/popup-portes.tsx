"use client";

import { useEffect } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { ACCESSOIRES, type IdAccessoire } from "../donnees/accessoires";
import { AMELIORATIONS, type IdAmelioration } from "../donnees/ameliorations";
import { EFFETS } from "../moteur/effets/registre";
import type { Proposition } from "../moteur/salles";
import { textes } from "../textes";
import { STYLES_SALLES } from "../donnees/styles-salles";
import type { Theme } from "../donnees/types";

function details({ porte, apparence, variante }: Proposition) {
  if (apparence === "mystere") return { titre: "❓ ???", texte: textes.mystere, effets: null };
  if (apparence === "trompeuse") {
    return { titre: porte.titre, texte: porte.descriptionTrompeuse ?? porte.description, effets: null };
  }
  const liste = variante.effets.map((e) => `${EFFETS[e.type]?.icone ?? ""} ${EFFETS[e.type]?.nom ?? e.type}`);
  if (variante.accessoire) {
    const a = ACCESSOIRES[variante.accessoire as IdAccessoire];
    liste.push(`${a.icone} ${a.nom}`);
  }
  return { titre: porte.titre, texte: porte.description, effets: [`${variante.points >= 0 ? "+" : ""}${variante.points} pts`, ...liste] };
}

const CARTE = "items-start gap-2 border-0 bg-slate-900/95 px-3 text-slate-100 ring-2 transition hover:-translate-y-1 motion-reduce:transform-none";
const ICONES = { decouverte: "🔭", invention: "💡", hasard: "🎲", collectif: "🤝", aventure: "🚀", oubli: "🌫️" } as const;
const COULEURS = ["ring-cyan-400/60 shadow-[0_0_30px_-8px_#22d3ee]", "ring-fuchsia-400/60 shadow-[0_0_30px_-8px_#e879f9]", "ring-amber-400/60 shadow-[0_0_30px_-8px_#fbbf24]"];

export function PopupPortes({ theme, propositions, ameliorations, delai, choisir }: {
  theme: Theme | null;
  propositions: Proposition[] | null;
  ameliorations: IdAmelioration[] | null;
  delai: number;
  choisir: (index: number) => void;
}) {
  useEffect(() => {
    const appui = (e: KeyboardEvent) => {
      // Rangée du haut en AZERTY : on se fie aussi au code physique.
      const n = ["Digit1", "Digit2", "Digit3"].indexOf(e.code);
      const m = ["1", "2", "3"].indexOf(e.key);
      const index = n >= 0 ? n : m;
      if (index >= 0 && !e.repeat) choisir(index);
    };
    window.addEventListener("keydown", appui);
    return () => window.removeEventListener("keydown", appui);
  }, [choisir]);

  const titre = ameliorations ? textes.ameliorer : textes.choisir;
  return (
    <div role="dialog" aria-label={titre} className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 overflow-auto bg-slate-950/85 p-3 backdrop-blur-sm">
      {theme && !ameliorations && (
        <p className="rounded-full border-2 px-5 py-1 text-xl font-black uppercase" style={{ borderColor: STYLES_SALLES[theme].couleur, color: STYLES_SALLES[theme].couleur, boxShadow: `0 0 30px -6px ${STYLES_SALLES[theme].couleur}` }}>
          {STYLES_SALLES[theme].icone} {STYLES_SALLES[theme].nom}
        </p>
      )}
      <p className="text-center text-lg font-black tracking-wide text-white uppercase">{titre}</p>
      <div className="h-1.5 w-full max-w-sm overflow-hidden rounded bg-white/10">
        <div className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500" style={{ width: `${delai * 10}%` }} />
      </div>
      <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-3">
        {ameliorations?.map((id, i) => (
          <Card key={id} size="sm" className={`${CARTE} ${COULEURS[i]} items-center text-center`}>
            <span className="text-4xl">{AMELIORATIONS[id].icone}</span>
            <h3 className="text-base font-bold">{AMELIORATIONS[id].nom}</h3>
            <p className="text-slate-300">{AMELIORATIONS[id].description}</p>
            <Button className="mt-auto w-full bg-white text-slate-900 hover:bg-cyan-200" onClick={() => choisir(i)}>Prendre ({i + 1})</Button>
          </Card>
        ))}
        {propositions?.map((p, i) => {
          const d = details(p);
          return (
            <Card key={p.porte.id} size="sm" className={`${CARTE} ${COULEURS[i]} rounded-t-[5rem] motion-safe:animate-in motion-safe:slide-in-from-bottom-8`}>
              <span aria-hidden className="self-center pt-2 text-5xl">{p.apparence === "mystere" ? "❔" : ICONES[p.porte.theme]}</span>
              <Badge variant="outline" className="border-white/30 text-white">{i + 1} · {p.apparence === "mystere" ? "?" : p.porte.theme}</Badge>
              <h3 className="text-base font-bold">{d.titre}</h3>
              <p className="text-slate-300">{d.texte}</p>
              {p.apparence !== "mystere" && (
                <p className="text-xs text-slate-400">{p.porte.reel ? textes.reel : textes.fictif}{p.porte.annee ? ` · ${p.porte.annee}` : ""}</p>
              )}
              {d.effets && (
                <div className="flex flex-wrap gap-1">{d.effets.map((e, k) => <Badge key={k} className="bg-white/10 text-white">{e}</Badge>)}</div>
              )}
              <Button className="mt-auto w-full bg-white text-slate-900 hover:bg-cyan-200" onClick={() => choisir(i)}>Ouvrir ({i + 1})</Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
