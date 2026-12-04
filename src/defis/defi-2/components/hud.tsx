"use client";

import { Badge } from "@/components/ui/badge";

import { CONFIG_JEU } from "../config";
import { ACCESSOIRES, TIRS, type IdAccessoire, type IdTir } from "../donnees/accessoires";
import { AMELIORATIONS, type IdAmelioration } from "../donnees/ameliorations";
import type { Mode } from "../donnees/types";
import { EFFETS } from "../moteur/effets/registre";
import { PROFILS } from "../moteur/bots";
import type { EffetActif } from "../moteur/effets/gestionnaire";
import { textes } from "../textes";

export interface Vue {
  mode: Mode;
  temps: number;
  score: number;
  record: number;
  niveau: number;
  fragments: number;
  serie: number;
  serieRestante: number;
  portes: number;
  tir: IdTir;
  accessoires: IdAccessoire[];
  acquises: IdAmelioration[];
  effets: EffetActif[];
  salles: { restantes: number; total: number };
  demolition: number;
  rivaux: { id: number; score: number }[];
}

export const chrono = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Case({ titre, children, className = "" }: { titre: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono ${className}`}>
      <p className="text-[10px] tracking-widest text-slate-400 uppercase">{titre}</p>
      <p className="text-xl font-black tabular-nums">{children}</p>
    </div>
  );
}

export function Hud({ vue }: { vue: Vue }) {
  const requis = CONFIG_JEU.fragments.requis;
  const obtenus = requis - vue.fragments;
  const multiplicateur = Math.min(CONFIG_JEU.orbes.multiplicateurMax, 1 + Math.floor(vue.serie / CONFIG_JEU.orbes.parPalier));
  const battu = vue.record > 0 && vue.score > vue.record;
  return (
    <div className="flex flex-col gap-2 text-sm text-white">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Case titre="Temps" className={vue.temps < 20 ? "border-rose-500 text-rose-400" : ""}>{chrono(vue.temps)}</Case>
        <Case titre={battu ? textes.nouveauRecord : `Score · ${textes.record} ${vue.record}`} className={battu ? "border-amber-400 text-amber-300" : ""}>{vue.score}</Case>
        <Case titre={`Niveau ${vue.niveau}${vue.mode === "classique" ? ` / ${CONFIG_JEU.victoire.niveau}` : ""}`}>
          <span className={obtenus === requis ? "text-emerald-300" : "text-amber-300"}>
            {obtenus === requis ? "SORTIE !" : "◆".repeat(obtenus) + "◇".repeat(vue.fragments)}
          </span>
        </Case>
        <Case titre="Salles restantes">
          <span className="text-slate-100">{vue.salles.restantes} / {vue.salles.total}</span>
        </Case>
        <Case titre={`Série ${vue.serie}`} className="relative overflow-hidden">
          <span className="text-cyan-300">×{multiplicateur}</span>
          <span className="absolute bottom-0 left-0 h-1 bg-cyan-400" style={{ width: `${(vue.serieRestante / CONFIG_JEU.orbes.fenetre) * 100}%` }} />
        </Case>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded bg-orange-500/25 px-2 py-1 text-orange-200">
          Démolition {vue.demolition} · ×{Math.min(CONFIG_JEU.demolition.multiplicateurMax, 1 + Math.floor(vue.demolition / CONFIG_JEU.demolition.parPalier))}
        </span>
        {[{ nom: "TOI", score: vue.score, couleur: "#38bdf8" }, ...vue.rivaux.map((r) => ({ ...PROFILS[r.id], score: r.score }))]
          .sort((a, b) => b.score - a.score)
          .map((r, i) => <span key={r.nom} style={{ color: r.couleur }}>{i + 1}. {r.nom} {r.score}</span>)}
      </div>
      <div className="flex min-h-6 flex-wrap items-center gap-1">
        <Badge className="bg-white/10 text-white">{TIRS[vue.tir].nom}</Badge>
        <Badge className="bg-white/10 text-white">Portes {vue.portes}</Badge>
        {vue.accessoires.map((a, i) => <Badge key={`${a}${i}`} className="bg-amber-400 text-slate-900">{ACCESSOIRES[a].icone} {ACCESSOIRES[a].nom}{ACCESSOIRES[a].passif ? "" : " (E)"}</Badge>)}
        {vue.acquises.map((a, i) => <span key={`${a}${i}`} className="text-xs text-slate-400">{AMELIORATIONS[a].nom}</span>)}
        {vue.effets.map(({ effet, restant }) => (
          <Badge key={effet.type} className="bg-fuchsia-500/30 text-white">
            {EFFETS[effet.type]?.icone} {EFFETS[effet.type]?.nom} {Math.ceil(restant)} s
          </Badge>
        ))}
      </div>
    </div>
  );
}
