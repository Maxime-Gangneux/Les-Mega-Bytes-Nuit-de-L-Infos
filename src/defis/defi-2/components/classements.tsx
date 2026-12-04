"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { classer, CRITERES, efficacite, type Critere, type Score } from "../moteur/classement-commun";
import { lireLocal, lireServeur, viderLocal } from "../moteur/scores";
import { textes } from "../textes";
import { chrono } from "./hud";

function valeur(s: Score, critere: Critere): string {
  if (critere === "moinsClics") return `${s.clics} clics (${s.score} pts)`;
  if (critere === "portes") return `${s.portes} portes`;
  if (critere === "clics") return `${efficacite(s).toFixed(1)} (${s.clics} clics)`;
  if (critere === "sprint") return `${chrono(s.temps ?? 0)}`;
  if (critere === "sequences") return `${s.sequences} séq.`;
  if (critere === "murs") return `${s.murs} murs`;
  return `${s.score} pts`;
}

export function Classements({ version }: { version: number }) {
  const [critere, setCritere] = useState<Critere>("score");
  const [source, setSource] = useState<"local" | "serveur">("serveur");
  const [lignes, setLignes] = useState<Score[]>([]);
  const [horsLigne, setHorsLigne] = useState(false);
  const [rafraichir, setRafraichir] = useState(0);

  useEffect(() => {
    let annule = false;
    const charger = async () => {
      const distant = source === "serveur" ? await lireServeur(critere) : null;
      if (annule) return;
      setHorsLigne(source === "serveur" && distant === null);
      setLignes(distant ?? classer(lireLocal(), critere));
    };
    void charger();
    return () => {
      annule = true;
    };
  }, [critere, source, version, rafraichir]);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">{textes.classements}</h2>
      <div className="flex flex-wrap gap-1">
        {CRITERES.map((c) => (
          <Button key={c} size="sm" variant={c === critere ? "default" : "outline"} aria-pressed={c === critere} onClick={() => setCritere(c)}>
            {textes.criteres[c]}
          </Button>
        ))}
      </div>
      <div className="flex gap-1">
        {(["local", "serveur"] as const).map((s) => (
          <Button key={s} size="sm" variant={s === source ? "secondary" : "ghost"} aria-pressed={s === source} onClick={() => setSource(s)}>
            {textes[s]}
          </Button>
        ))}
      </div>
      {horsLigne && <p className="text-sm text-muted-foreground">{textes.serveurHorsLigne}</p>}
      {lignes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{textes.vide}</p>
      ) : (
        <ol className="max-h-64 list-inside list-decimal overflow-auto text-sm">
          {lignes.map((s) => (
            <li key={s.id}>{s.pseudo} : <strong>{valeur(s, critere)}</strong></li>
          ))}
        </ol>
      )}
      <Button
        size="sm"
        variant="ghost"
        className="self-start"
        onClick={() => {
          if (!window.confirm(textes.confirmerVider)) return;
          viderLocal();
          setRafraichir((n) => n + 1);
        }}
      >
        {textes.vider}
      </Button>
    </section>
  );
}
