/** Auto-tests sans dépendance et « soak test », lancés depuis la page avec ?debug=1. */
import { CONFIG_JEU } from "../config";
import { PORTES } from "../donnees/portes";
import { SEQUENCES } from "../donnees/sequences";
import type { Mode } from "../donnees/types";
import { creerAleatoire } from "./aleatoire";
import { validerScore } from "./classement-commun";
import { GestionnaireEffets } from "./effets/gestionnaire";
import { EFFETS } from "./effets/registre";
import { entreesVides } from "./entrees";
import { endommager, INDESTRUCTIBLE, estSolide, estConnexe, FRAGILE, genererLabyrinthe, PASSAGE } from "./labyrinthe";
import { Partie } from "./partie";
import { choisirVariante } from "./salles";
import { ajouterAuScore, appliquerModificateurs, SANS_MODIFICATEUR } from "./scoring";
import { detecterSequences, type EntreeHistorique } from "./sequences";
import { caseDe } from "./joueur";
import { validerInstantane } from "./direct";

export interface Test {
  nom: string;
  ok: boolean;
}

const h = (id: string, points = 10): EntreeHistorique => {
  const p = PORTES.find((x) => x.id === id)!;
  return { id, theme: p.theme, apparence: p.apparence, annee: p.annee, points };
};
const trouve = (liste: EntreeHistorique[], id: string) => detecterSequences(liste).some((s) => s.id === id);

export function lancerTests(): Test[] {
  const a = genererLabyrinthe(25, 19, 7);
  const casse = genererLabyrinthe(25, 19, 7);
  casse.grille.forEach((l) => l.forEach((c, x) => c === FRAGILE && (l[x] = PASSAGE)));
  const gestion = new GestionnaireEffets();
  for (const type of ["vitesse", "points-double", "radar", "glissade", "carte-revelee", "carte-revelee"]) {
    gestion.ajouter({ type, cible: "soi", duree: 999 });
  }
  const foret = PORTES.find((p) => p.id === "arn")!;
  const effetsConnus = [...PORTES.flatMap((p) => p.variantes.flatMap((v) => v.effets)), ...SEQUENCES.flatMap((s) => s.effets)];

  return [
    { nom: "Même seed → même labyrinthe", ok: JSON.stringify(a) === JSON.stringify(genererLabyrinthe(25, 19, 7)) },
    { nom: "Connexe avant et après destruction", ok: estConnexe(a) && estConnexe(casse) },
    { nom: "Murs cassables, sauf les indestructibles", ok: genererLabyrinthe(25, 19, 3).grille.every((l, y) => l.every((c, x) => c === PASSAGE || (endommager(genererLabyrinthe(25, 19, 3), x, y, 9) === null) === (c === INDESTRUCTIBLE))) },
    { nom: "Ordre des modificateurs", ok: appliquerModificateurs(10, { ...SANS_MODIFICATEUR, combo: 1.5, double: true, inversion: true }) === -30 },
    { nom: "Score plancher à 0", ok: ajouterAuScore(5, -50) === 0 },
    { nom: "Séquence Tempête d'oubli", ok: trouve([h("grand-oubli"), h("pluie"), h("archive")], "tempete-oubli") },
    { nom: "Séquence Écho", ok: trouve([h("arn"), h("foret"), h("arn")], "echo") && !trouve([h("arn"), h("arn"), h("arn")], "echo") },
    { nom: "Séquence Fil du temps", ok: trouve([h("higgs"), h("trou-noir"), h("arn")], "fil-du-temps") },
    { nom: "Séquence Rédemption", ok: trouve([h("arn", -1), h("lune", -2), h("foret", -3)], "redemption") },
    { nom: "Variantes selon les conditions", ok: choisirVariante(foret, { portesFranchies: 0, secondes: 0, sequences: [] }).points === 30 && choisirVariante(foret, { portesFranchies: 9, secondes: 0, sequences: [] }).points === 60 },
    { nom: "Plafonds d'effets", ok: gestion.actifs.length === CONFIG_JEU.effets.maxSimultanes && gestion.actifs.every((e) => e.restant <= CONFIG_JEU.effets.dureeMax) },
    { nom: "Tous les effets existent", ok: effetsConnus.every((e) => e.type in EFFETS) },
    { nom: "Instantané invalide refusé", ok: validerInstantane({ code: "x" }) === null },
    { nom: "Score invalide refusé", ok: validerScore({ pseudo: "<script>", score: 1e12 }) === null },
  ];
}

/** Un bot aléatoire joue des parties accélérées sans rendu ; aucune ne doit rester bloquée. */
export function soakTest(parties = 100): Test {
  const modes: Mode[] = ["classique", "sprint", "chaos", "survie"];
  let echecs = 0;
  for (let i = 0; i < parties; i += 1) {
    try {
      const alea = creerAleatoire(i + 1);
      const partie = new Partie(modes[i % modes.length], i);
      partie.demarrer();
      const e = entreesVides();
      let pas = 0;
      while (partie.etat !== "FIN" && pas < 120_000) {
        pas += 1;
        if (pas % 30 === 0) {
          e.dx = Math.floor(alea() * 3) - 1;
          e.dy = Math.floor(alea() * 3) - 1;
        }
        e.tirer = alea() < 0.02;
        e.accessoire = alea() < 0.01;
        if (pas % 400 === 0) partie.ouvrirSalle();
        if (partie.etat === "POPUP_PORTE" && alea() < 0.2) partie.choisirPorte(Math.floor(alea() * 3));
        partie.avancer(e);
        const c = caseDe(partie.joueur);
        if (estSolide(partie.laby, c.x, c.y) || partie.score < 0) throw new Error("État incohérent");
        // Borne la durée des modes où le temps se recharge.
        if (pas === 60_000) partie.terminer();
      }
      if (partie.etat !== "FIN") echecs += 1;
    } catch (erreur) {
      console.error(`Partie ${i}`, erreur);
      echecs += 1;
    }
  }
  return { nom: `Soak test : ${parties} parties, ${echecs} échec(s)`, ok: echecs === 0 };
}
