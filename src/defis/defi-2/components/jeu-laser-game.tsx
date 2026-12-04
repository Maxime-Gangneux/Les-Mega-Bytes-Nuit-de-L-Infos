"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { Mode, Theme } from "../donnees/types";
import { lancerBoucle } from "../moteur/boucle";
import { nettoyerPseudo } from "../moteur/classement-commun";
import { evenementsJeu } from "../moteur/evenements";
import { Partie } from "../moteur/partie";
import type { Proposition } from "../moteur/salles";
import { enregistrer } from "../moteur/scores";
import { precision } from "../moteur/stats";
import { lireLocal } from "../moteur/scores";
import type { IdAmelioration } from "../donnees/ameliorations";
import { CONFIG_JEU } from "../config";
import { salleDuNiveau } from "../donnees/salles-musee";
import { diffuser, photographierDirect } from "../moteur/direct";
import { EffetsVisuels } from "../moteur/particules";
import { BandeSon } from "../moteur/son";
import { PartiesEnDirect, VueVisiteur } from "./vue-visiteur";
import { textes } from "../textes";
import { Classements } from "./classements";
import { chrono, Hud, type Vue } from "./hud";
import { PanneauDebug } from "./panneau-debug";
import { PopupPortes } from "./popup-portes";
import { SaisiePseudo } from "./saisie-pseudo";

interface Affichage extends Vue {
  etat: Partie["etat"];
  decompte: number;
  propositions: Proposition[] | null;
  ameliorations: IdAmelioration[] | null;
  themeSalle: Theme | null;
  message: string;
  delai: number;
  fps: number;
}

function photographier(p: Partie, fps: number, record: number): Affichage {
  return {
    etat: p.etat, decompte: p.decompte, propositions: p.propositions, delai: p.delaiChoix, fps,
    ameliorations: p.ameliorations, mode: p.mode, record, fragments: p.fragments.length, serie: p.serie, serieRestante: p.serieRestante,
    salles: { restantes: p.laby.salles.filter((s) => !s.utilisee).length, total: p.laby.salles.length }, themeSalle: p.themeSalle,
    demolition: p.demolition, rivaux: [...new Set(p.bots.map((b) => b.id))].map((id) => ({ id, score: p.rivaux[id] })),
    acquises: [...p.acquises], temps: Math.max(0, p.tempsRestant), score: p.score, niveau: p.niveau, portes: p.stats.portes,
    tir: p.typeTir(), accessoires: [...p.accessoires],
    effets: p.effets.actifs.map((a) => ({ ...a })), message: p.message,
  };
}

export default function JeuLaserGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pseudo, setPseudo] = useState("");
  const [mode, setMode] = useState<Mode>("classique");
  const [partie, setPartie] = useState<Partie | null>(null);
  const [vue, setVue] = useState<Affichage | null>(null);
  const [version, setVersion] = useState(0);
  const [debug, setDebug] = useState(false);
  const [record, setRecord] = useState(0);
  const [visiteur, setVisiteur] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [copie, setCopie] = useState(false);
  const [muet, setMuet] = useState(false);
  const son = useRef<BandeSon | null>(null);
  const visuels = useRef<EffetsVisuels | null>(null);
  const pseudoValide = nettoyerPseudo(pseudo);
  const fini = vue?.etat === "FIN" || vue?.etat === "SCORES";

  useEffect(() => {
    const parametres = new URLSearchParams(window.location.search);
    setDebug(parametres.get("debug") === "1");
    const suivi = parametres.get("visiteur")?.toUpperCase();
    if (suivi && /^[A-Z0-9]{5}$/.test(suivi)) setVisiteur(suivi);
    // Pseudo prérempli : on peut jouer en un clic.
    let ancien: string | null = null;
    try {
      ancien = localStorage.getItem("defi-2:pseudo");
    } catch {
      ancien = null;
    }
    setPseudo(nettoyerPseudo(ancien ?? "") ?? `Pilote ${Math.floor(100 + Math.random() * 900)}`);
    const bande = new BandeSon();
    son.current = bande;
    setMuet(bande.muet);
    const debrancher = bande.brancher(evenementsJeu);
    return () => {
      debrancher();
      bande.arreterMusique();
    };
  }, []);

  // Les effets visuels suivent la partie, même quand la boucle redémarre.
  useEffect(() => {
    if (!partie) return;
    const fx = new EffetsVisuels();
    const salle = salleDuNiveau(1);
    fx.titre = { texte: salle.nom, sous: salle.periode, vie: 4 };
    visuels.current = fx;
    return fx.brancher(partie);
  }, [partie]);

  // Diffusion vers la vue visiteur, environ 3 fois par seconde.
  useEffect(() => {
    if (!partie || !pseudoValide || !code) return;
    const envoyer = () => void diffuser(photographierDirect(partie, code, pseudoValide));
    const minuteur = window.setInterval(envoyer, 330);
    return () => {
      window.clearInterval(minuteur);
      window.setTimeout(envoyer, 200);
    };
  }, [partie, code, pseudoValide]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!partie || fini || !canvas) return;
    let derniere = 0;
    const fx = visuels.current;
    if (!fx) return;
    return lancerBoucle(canvas, partie, fx, (fps) => {
      if (son.current) son.current.intensite = partie.surchauffe > 0 ? 2 : partie.ombre || partie.tempsRestant < 30 ? 1 : 0;
      const maintenant = performance.now();
      // L'interface React n'a pas besoin de 60 mises à jour par seconde.
      if (maintenant - derniere < 100 && partie.etat !== "FIN") return;
      derniere = maintenant;
      setVue(photographier(partie, fps, record));
    });
  }, [partie, fini, record]);

  const jouer = () => {
    if (!pseudoValide) return;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const nouvelle = new Partie(mode, seed, evenementsJeu);
    nouvelle.demarrer();
    son.current?.activer();
    son.current?.demarrerMusique();
    setCode(Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[n % 31]).join(""));
    setCopie(false);
    try {
      localStorage.setItem("defi-2:pseudo", pseudoValide);
    } catch {
      // Stockage indisponible.
    }
    const meilleur = Math.max(0, ...lireLocal().filter((s) => s.mode === mode).map((s) => s.score));
    setRecord(meilleur);
    (document.activeElement as HTMLElement | null)?.blur();
    setVue(photographier(nouvelle, 0, meilleur));
    setPartie(nouvelle);
  };

  // Fin de partie : le score est enregistré une seule fois grâce à la machine à états.
  useEffect(() => {
    if (!partie || vue?.etat !== "FIN" || !pseudoValide) return;
    if (!partie.passer("SCORES")) return;
    const s = partie.stats;
    void enregistrer({
      id: crypto.randomUUID?.() ?? `${Date.now()}-${partie.seed}`,
      pseudo: pseudoValide, score: partie.score, portes: s.portes, clics: s.clics,
      sequences: s.sequences.length, temps: s.tempsSortie === null ? null : Math.round(s.tempsSortie * 10) / 10,
      mode: partie.mode, date: Date.now(), murs: s.mursDetruits,
    }).then(() => setVersion((v) => v + 1));
  }, [partie, vue?.etat, pseudoValide]);

  const choisir = useCallback((i: number) => partie?.choisirPorte(i), [partie]);

  // Relance immédiate : touche R sur l'écran de fin.
  useEffect(() => {
    if (!fini) return;
    const appui = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "r" && !(e.target instanceof HTMLInputElement)) jouer();
    };
    window.addEventListener("keydown", appui);
    return () => window.removeEventListener("keydown", appui);
  });

  const quitter = () => {
    son.current?.arreterMusique();
    partie?.passer("ACCUEIL");
    setPartie(null);
    setVue(null);
  };

  const rang = !partie ? "" : partie.victoire || partie.score >= 5000 ? "S" : partie.score >= 2500 ? "A" : partie.score >= 1200 ? "B" : partie.score >= 500 ? "C" : "D";
  const NEON = "bg-gradient-to-r from-cyan-400 to-fuchsia-500 font-black text-slate-950 uppercase shadow-[0_0_30px_-5px_#d946ef] hover:brightness-110";

  return (
    <section className="dark flex flex-col gap-3 rounded-2xl border border-cyan-400/30 bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(88,28,135,0.45),transparent_60%)] p-4 text-slate-100 shadow-[0_0_60px_-15px_#7c3aed]">
      <Button variant="ghost" size="sm" className="self-end" onClick={() => { son.current?.activer(); setMuet(son.current?.basculer() ?? false); }}>
        {muet ? textes.sonNon : textes.sonOui}
      </Button>

      {visiteur && !partie && <VueVisiteur code={visiteur} quitter={() => setVisiteur(null)} />}

      {!partie && !visiteur && (
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jouer(); }}>
          <h2 className="bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 bg-clip-text text-center text-4xl font-black tracking-widest text-transparent uppercase sm:text-6xl">{textes.titre}</h2>
          <div aria-hidden className="flex justify-center gap-4">
            {["from-cyan-400 shadow-cyan-500/50", "from-fuchsia-500 shadow-fuchsia-500/50", "from-amber-400 shadow-amber-500/50"].map((c, i) => (
              <div key={c} className={`flex h-24 w-16 items-center justify-center rounded-t-full border border-white/30 bg-gradient-to-b ${c} to-slate-950 text-3xl font-black shadow-[0_0_35px_-5px] motion-safe:animate-bounce`} style={{ animationDelay: `${i * 180}ms`, animationDuration: "2s" }}>?</div>
            ))}
          </div>
          <p className="text-center font-medium text-amber-200">{textes.objectif}</p>
          <SaisiePseudo valeur={pseudo} changer={setPseudo} />
          <div className="grid gap-2 sm:grid-cols-4">
            {(Object.keys(textes.modes) as Mode[]).map((m) => (
              <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}
                className={`rounded-xl border p-3 text-left transition ${m === mode ? "border-cyan-300 bg-cyan-400/15 shadow-[0_0_25px_-8px_#22d3ee]" : "border-white/15 bg-white/5 hover:border-white/40"}`}>
                <span className="block font-bold uppercase">{textes.modes[m].nom}</span>
                <span className="text-xs text-slate-300">{textes.modes[m].description}</span>
              </button>
            ))}
          </div>
          <Button type="submit" size="lg" className={`self-center px-16 ${NEON}`} disabled={!pseudoValide}>{textes.jouer}</Button>
          <p className="text-center text-xs text-slate-400">{textes.instructions}</p>
        </form>
      )}

      {partie && vue && !fini && (
        <>
          <Hud vue={vue} />
          <div className="relative min-h-96 overflow-hidden rounded-xl border border-white/10 bg-slate-950">
            <canvas ref={canvasRef} aria-label="Labyrinthe du Laser Game" className="mx-auto block aspect-[3/2] h-auto max-h-[70vh] w-full object-contain touch-none cursor-crosshair" />
            <p role="status" className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit max-w-[95%] rounded-full bg-slate-950/80 px-4 py-1 text-center text-sm font-semibold empty:hidden">{vue.message}</p>
            {vue.etat === "DECOMPTE" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/60 p-4 text-center">
                <p className="text-8xl font-black text-white drop-shadow-[0_0_25px_#22d3ee]">{Math.ceil(vue.decompte)}</p>
                <p className="max-w-md font-semibold text-amber-200">{textes.objectif}</p>
              </div>
            )}
            {vue.etat === "POPUP_PORTE" && (
              <PopupPortes theme={vue.themeSalle} propositions={vue.propositions} ameliorations={vue.ameliorations} delai={vue.delai} choisir={choisir} />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={quitter}>{textes.abandonner}</Button>
            <Button variant="outline" size="sm" onClick={(e) => {
              e.currentTarget.blur();
              void navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}?visiteur=${code}`).then(() => setCopie(true));
            }}>
              👁️ {copie ? textes.copie : textes.partager} · {code}
            </Button>
          </div>
        </>
      )}

      {partie && fini && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-5 text-center">
          <h2 className="text-2xl font-black tracking-widest uppercase">{partie.victoire ? textes.victoire : textes.fin}</h2>
          <p className="text-8xl font-black text-amber-300 drop-shadow-[0_0_30px_#f59e0b]">{rang}</p>
          <p className="text-3xl font-black tabular-nums">{partie.score} pts</p>
          <p className="font-semibold text-cyan-300">
            {partie.score > record ? textes.nouveauRecord : `Plus que ${record - partie.score + 1} pts pour battre ton record !`}
          </p>
          <ul className="grid gap-x-6 text-left text-sm text-slate-300 sm:grid-cols-2">
            <li>Niveaux terminés : {partie.stats.niveauxTermines}{partie.mode === "classique" ? ` / ${CONFIG_JEU.victoire.niveau}` : ""}</li>
            <li>Portes franchies : {partie.stats.portes}</li>
            <li>Clics : {partie.stats.clics}</li>
            <li>Tirs : {partie.stats.tirs} (précision {precision(partie.stats)} %)</li>
            <li>Murs détruits : {partie.stats.mursDetruits}</li>
            <li>Bots touchés : {partie.stats.botsTouches}</li>
            <li>Rivaux dépassés : {partie.rivaux.filter((r) => r < partie.score).length} / {partie.rivaux.length}</li>
            <li>Séquences découvertes : {partie.stats.sequences.length} / 8</li>
            <li>Première sortie : {partie.stats.tempsSortie === null ? "jamais" : chrono(partie.stats.tempsSortie)}</li>
          </ul>
          <div className="flex gap-2">
            <Button size="lg" className={NEON} onClick={jouer}>{textes.rejouer} (R)</Button>
            <Button variant="outline" size="lg" onClick={quitter}>{textes.menu}</Button>
          </div>
        </div>
      )}

      {!partie && !visiteur && <PartiesEnDirect regarder={setVisiteur} />}
      {((!partie && !visiteur) || fini) && <Classements version={version} />}
      {debug && <PanneauDebug partie={partie} fps={vue?.fps ?? 0} />}
    </section>
  );
}
