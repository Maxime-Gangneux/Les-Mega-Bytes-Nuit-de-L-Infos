"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { dessinerPlan, lireDirect, listerDirects, type Instantane } from "../moteur/direct";
import { textes } from "../textes";
import { chrono } from "./hud";

/** Écran spectateur, en lecture seule. */
export function VueVisiteur({ code, quitter }: { code: string; quitter: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vue, setVue] = useState<Instantane | null>(null);
  const [perdu, setPerdu] = useState(false);

  useEffect(() => {
    let actif = true;
    let minuteur = 0;
    const sonder = async () => {
      const recu = await lireDirect(code);
      if (!actif) return;
      if (recu) setVue(recu);
      setPerdu(!recu);
      minuteur = window.setTimeout(sonder, 300);
    };
    void sonder();
    return () => {
      actif = false;
      window.clearTimeout(minuteur);
    };
  }, [code]);

  useEffect(() => {
    const c = canvasRef.current?.getContext("2d");
    if (!c || !vue) return;
    c.canvas.width = vue.largeur * 18;
    c.canvas.height = vue.hauteur * 18;
    dessinerPlan(c, vue, 18);
  }, [vue]);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <h2 className="text-xl font-black tracking-widest uppercase">{textes.visiteur} · {code}</h2>
      {perdu && <p className="text-sm text-rose-300">{textes.visiteurAbsent}</p>}
      {vue && (
        <>
          <p className="font-bold tabular-nums">{vue.pseudo} · ⭐ {vue.score} · ⏳ {chrono(vue.temps)} · Niveau {vue.niveau} · 🚪 {vue.portes}{vue.fini ? " · Terminé" : ""}</p>
          <canvas ref={canvasRef} aria-label="Plan de la partie suivie" className="h-auto max-h-[60vh] w-auto max-w-full rounded-lg border border-cyan-400/40" />
          <p className="min-h-5 text-sm">{vue.message}</p>
        </>
      )}
      <Button variant="outline" onClick={quitter}>{textes.menu}</Button>
    </div>
  );
}

export function PartiesEnDirect({ regarder }: { regarder: (code: string) => void }) {
  const [liste, setListe] = useState<Awaited<ReturnType<typeof listerDirects>>>([]);
  useEffect(() => {
    let actif = true;
    const charger = () => void listerDirects().then((l) => actif && setListe(l));
    charger();
    const minuteur = window.setInterval(charger, 3000);
    return () => {
      actif = false;
      window.clearInterval(minuteur);
    };
  }, []);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">🔴 {textes.enDirect}</h2>
      {liste.length === 0 && <p className="text-sm text-slate-400">{textes.personne}</p>}
      <div className="flex flex-wrap gap-2">
        {liste.map((p) => (
          <Button key={p.code} size="sm" variant="outline" onClick={() => regarder(p.code)}>👁️ {p.pseudo} · {p.score} pts · niv. {p.niveau}</Button>
        ))}
      </div>
    </section>
  );
}
