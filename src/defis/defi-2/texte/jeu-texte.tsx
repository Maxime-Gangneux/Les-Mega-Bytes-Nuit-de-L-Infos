"use client";

import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { OBJETS, SALLES } from "./monde";
import { executer, menaces, nouvellePartie, passages, type Etat } from "./moteur";

const FLECHES = { nord: "⬆️", sud: "⬇️", est: "➡️", ouest: "⬅️" } as const;

export default function JeuTexte() {
  const [etat, setEtat] = useState<Etat>(nouvellePartie);
  const [saisie, setSaisie] = useState("");
  const haut = useRef<HTMLDivElement>(null);
  const salle = SALLES[etat.salle];
  const dangers = etat.fin ? [] : menaces(etat);
  const enigme = salle.enigme && !etat.resolues.includes(etat.salle) ? salle.enigme : null;
  const jouer = (commande: string) => {
    setEtat((e) => executer(e, commande));
    setSaisie("");
  };

  useEffect(() => {
    if (etat.tour > 1) haut.current?.scrollIntoView({ block: "nearest" });
  }, [etat.tour]);

  return (
    <section ref={haut} className="dark flex flex-col gap-4 rounded-2xl border border-amber-400/30 bg-slate-950 p-5 text-slate-100 shadow-[0_0_60px_-20px_#f59e0b]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-black text-amber-200">Tour {etat.tour} · {salle.nom}</h2>
        <p className={`text-xl font-black tabular-nums ${etat.temps <= 10 ? "text-rose-400" : "text-cyan-300"}`}>⏳ {etat.temps} min</p>
      </div>

      <div aria-live="polite" className="flex flex-col gap-3">
        {etat.recit.map((ligne, i) => (
          <p key={`${etat.tour}-${i}`} className="border-l-2 border-amber-400 pl-3 text-amber-100">{ligne}</p>
        ))}
        {!etat.fin && (
          <>
            <p className="leading-relaxed">{salle.description}</p>
            {salle.detail && !etat.fouillees.includes(etat.salle) && <p className="text-fuchsia-300">✨ {salle.detail}</p>}
            {enigme && <p className="rounded-lg border border-cyan-400/40 bg-cyan-400/10 p-3">❓ {enigme.question}</p>}
            <p className={dangers.length ? "font-semibold text-rose-300" : "text-slate-400"}>
              {dangers.length ? `⚠️ ${dangers.join(" ")}` : "Aucune menace à proximité."}
            </p>
          </>
        )}
      </div>

      {etat.fin ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-2xl font-black">{etat.fin === "victoire" ? "🏆 Victoire" : "🌑 Défaite"}</p>
          <p className="text-sm text-slate-300">
            {etat.tour - 1} actions · {etat.temps} min restantes · {etat.visitees.length} salles découvertes · {etat.captures} capture(s)
          </p>
          <Button onClick={() => setEtat(nouvellePartie())}>Rejouer</Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {Object.entries(passages(etat)).map(([d, cible]) => (
              <Button key={d} variant="outline" onClick={() => jouer(d)}>
                {FLECHES[d as keyof typeof FLECHES]} {d} · {etat.visitees.includes(cible) ? SALLES[cible].nom : "inconnu"} (2 min)
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => jouer("fouiller")}>🔍 Fouiller (2)</Button>
            <Button size="sm" variant="secondary" onClick={() => jouer("écouter")}>👂 Écouter (1)</Button>
            <Button size="sm" variant="secondary" onClick={() => jouer("attendre")}>⏸️ Attendre (1)</Button>
            <Button size="sm" variant="secondary" onClick={() => jouer("se cacher")}>🫥 Se cacher (2)</Button>
            {etat.inventaire.map((o) => (
              <Button key={o} size="sm" variant="secondary" onClick={() => jouer(`utiliser ${OBJETS[o]}`)}>🎒 Utiliser : {OBJETS[o]}</Button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); jouer(saisie); }}>
            <label htmlFor="action-texte" className="sr-only">Votre action</label>
            <input id="action-texte" value={saisie} maxLength={60} autoComplete="off" onChange={(e) => setSaisie(e.target.value)}
              placeholder={enigme ? "Votre réponse ou une action…" : "Que faites-vous ? (aide)"}
              className="min-w-0 flex-1 rounded-md border border-white/20 bg-slate-900 px-3 py-2 text-sm" />
            <Button type="submit">Agir</Button>
          </form>
        </>
      )}

      <div className="flex flex-wrap gap-1">
        <Badge className="bg-white/10 text-white">🗺️ {etat.visitees.length} / {Object.keys(SALLES).length - 1} salles</Badge>
        {etat.inventaire.map((o) => <Badge key={o} className="bg-amber-400 text-slate-900">{OBJETS[o]}</Badge>)}
      </div>
    </section>
  );
}
