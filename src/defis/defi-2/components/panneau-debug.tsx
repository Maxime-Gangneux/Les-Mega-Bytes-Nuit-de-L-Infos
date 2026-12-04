"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { PORTES } from "../donnees/portes";
import { SEQUENCES } from "../donnees/sequences";
import { lancerTests, soakTest, type Test } from "../moteur/debug";
import { EFFETS } from "../moteur/effets/registre";
import { EVENEMENTS_MONDE, type IdEvenement } from "../moteur/monde";
import type { Partie } from "../moteur/partie";
import { choisirVariante } from "../moteur/salles";

export function PanneauDebug({ partie, fps }: { partie: Partie | null; fps: number }) {
  const [tests, setTests] = useState<Test[]>([]);
  const enJeu = () => partie?.etat === "EN_JEU";

  return (
    <aside className="flex flex-col gap-2 rounded-lg border border-dashed p-3 text-xs">
      <p>
        Debug · seed {partie?.seed ?? "-"} · {Math.round(fps)} images/s · historique : {partie?.historique.map((h) => h.id).join(" → ") || "vide"}
      </p>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="outline" onClick={() => setTests(lancerTests())}>Auto-tests</Button>
        <Button size="sm" variant="outline" onClick={() => setTests([...lancerTests(), soakTest()])}>Tests + soak</Button>
        <Button size="sm" variant="outline" onClick={() => partie?.ouvrirSalle()}>Ouvrir une salle</Button>
      </div>
      {tests.map((t) => <p key={t.nom} className={t.ok ? "text-emerald-600" : "font-semibold text-destructive"}>{t.ok ? "✓ réussi" : "✗ échec"} · {t.nom}</p>)}
      <div className="flex flex-wrap gap-1">
        {Object.keys(EVENEMENTS_MONDE).map((k) => <Button key={k} size="sm" variant="outline" onClick={() => enJeu() && partie?.annoncer(k as IdEvenement)}>{k}</Button>)}
      </div>
      <select aria-label="Déclencher un effet" className="rounded border bg-background p-1" value="" onChange={(e) => enJeu() && partie?.appliquerEffet({ type: e.target.value, cible: "soi", duree: 10, params: { tir: "rebond", secondes: 30, montant: 20 } })}>
        <option value="">Effet…</option>
        {Object.keys(EFFETS).map((k) => <option key={k}>{k}</option>)}
      </select>
      <select aria-label="Franchir une porte" className="rounded border bg-background p-1" value="" onChange={(e) => {
        const porte = PORTES.find((p) => p.id === e.target.value);
        if (porte && partie && enJeu()) {
          partie.franchir({ porte, apparence: porte.apparence, variante: choisirVariante(porte, { portesFranchies: partie.stats.portes, secondes: partie.ecoule, sequences: partie.stats.sequences }) });
        }
      }}>
        <option value="">Porte…</option>
        {PORTES.map((p) => <option key={p.id}>{p.id}</option>)}
      </select>
      <select aria-label="Déclencher une séquence" className="rounded border bg-background p-1" value="" onChange={(e) => enJeu() && partie?.declencherSequence(e.target.value)}>
        <option value="">Séquence…</option>
        {SEQUENCES.map((s) => <option key={s.id}>{s.id}</option>)}
      </select>
    </aside>
  );
}
