/**
 * Simulation complète d'une partie, sans DOM ni React.
 * Même seed + mêmes entrées = même résultat.
 */
import { CONFIG_JEU } from "../config";
import { ACCESSOIRES, TIRS, type IdAccessoire, type IdTir } from "../donnees/accessoires";
import type { EffetPorte, Mode, Theme } from "../donnees/types";
import { AMELIORATIONS, type IdAmelioration } from "../donnees/ameliorations";
import { SEQUENCES } from "../donnees/sequences";
import { choisir, creerAleatoire, melanger } from "./aleatoire";
import { avancerOmbre, creerOmbre, placerObjectifs, type Ombre } from "./objectifs";
import { avancerBots, creerBot, PROFILS, toucheCercle, type Bot } from "./bots";
import { attirer, dorer, eriger, EVENEMENTS_MONDE, pluie, secouer, type IdEvenement, type Meteore } from "./monde";
import { GestionnaireEffets } from "./effets/gestionnaire";
import { EFFETS, type ContexteEffet } from "./effets/registre";
import type { Entrees } from "./entrees";
import { peutPasser, type Etat } from "./etat";
import { Emetteur } from "./evenements";
import { caseDe, centreCase, deplacer } from "./joueur";
import { endommager, estBordure, estConnexe, genererLabyrinthe, PASSAGE, type GenreMur, type Labyrinthe, type Position } from "./labyrinthe";
import { ajouterAuScore, appliquerModificateurs, bonusSortie, multiplicateurCombo, SANS_MODIFICATEUR } from "./scoring";
import { tirerPortes, type Proposition } from "./salles";
import { detecterSequences, type EntreeHistorique } from "./sequences";
import { statsVides } from "./stats";
import { resoudreTir } from "./tirs";
import { estEclaire } from "./visibilite";

export interface Trace {
  de: Position;
  a: Position;
  restant: number;
  ennemi: boolean;
}

export class Partie {
  etat: Etat = "ACCUEIL";
  niveau = 1;
  laby: Labyrinthe;
  joueur = { x: 0, y: 0, angle: 0, vx: 0, vy: 0 };
  tempsRestant: number;
  ecoule = 0;
  decompte: number = CONFIG_JEU.dureeDecompte;
  etourdi = 0;
  recharge = 0;
  score = 0;
  stats = statsVides();
  effets: GestionnaireEffets;
  accessoires: IdAccessoire[] = [];
  historique: EntreeHistorique[] = [];
  bots: Bot[] = [];
  traces: Trace[] = [];
  propositions: Proposition[] | null = null;
  /** Choix d'amélioration en attente entre deux niveaux. */
  ameliorations: IdAmelioration[] | null = null;
  acquises: IdAmelioration[] = [];
  fragments: Position[] = [];
  orbes: Position[] = [];
  ombre: Ombre | null = null;
  tempsNiveau = 0;
  serie = 0;
  serieRestante = 0;
  victoire = false;
  surchauffe = 0;
  gele = 0;
  rivaux: number[] = PROFILS.map(() => 0);
  meteores: Meteore[] = [];
  alerte: { id: IdEvenement; dans: number } | null = null;
  demolition = 0;
  demolitionRestante = 0;
  themeSalle: Theme | null = null;
  private prochainSignal = 0;
  private enVue = new Set<object>();
  private prochainEvenement: number = CONFIG_JEU.monde.premier;
  private morts: { id: number; dans: number }[] = [];
  private bruit = false;
  private differes: { effet: EffetPorte; dans: number }[] = [];
  delaiChoix = 0;
  /** Dernier message à afficher (porte, séquence, pénalité). */
  message = "";

  private alea: () => number;
  private combo = 0;
  private dernierePorte = -Infinity;
  private pariCollectif = false;
  private revelationEnAttente = false;
  private dernierEffet: EffetPorte | null = null;
  /** La salle sur laquelle on se trouve ne se redéclenche pas tant qu'on y reste. */
  private profondeur = 0;
  private konamiFait = false;

  constructor(
    readonly mode: Mode,
    readonly seed: number,
    readonly evenements = new Emetteur(),
  ) {
    this.alea = creerAleatoire(seed ^ 0x9e3779b9);
    this.tempsRestant = CONFIG_JEU.modes[mode].duree;
    this.effets = new GestionnaireEffets((type) => this.evenements.emettre("effetTermine", { type }));
    this.laby = this.nouveauLabyrinthe(seed);
    this.installerNiveau();
  }

  passer(vers: Etat): boolean {
    if (!peutPasser(this.etat, vers)) return false;
    this.etat = vers;
    return true;
  }

  demarrer(): void {
    this.passer("DECOMPTE");
  }

  /** Un pas de simulation de durée fixe. */
  avancer(e: Entrees, delta: number = CONFIG_JEU.pas): void {
    if (this.etat === "DECOMPTE") {
      this.decompte -= delta;
      if (this.decompte <= 0) this.passer("EN_JEU");
      return;
    }
    if (this.etat === "POPUP_PORTE") {
      this.delaiChoix -= delta;
      if (this.delaiChoix <= 0) {
        const index = Math.floor(this.alea() * 3);
        if (this.ameliorations) this.choisirAmelioration(index, false);
        else this.choisirPorte(index, false);
      }
      return;
    }
    if (this.etat !== "EN_JEU") return;

    this.ecoule += delta;
    this.tempsRestant -= delta;
    this.recharge = Math.max(0, this.recharge - delta);
    this.etourdi = Math.max(0, this.etourdi - delta);
    this.effets.avancer(delta);
    this.surchauffe = Math.max(0, this.surchauffe - delta);
    const prets: EffetPorte[] = [];
    this.differes = this.differes.filter((d) => {
      if ((d.dans -= delta) > 0) return true;
      prets.push(d.effet);
      return false;
    });
    prets.forEach((p) => this.appliquerEffet({ ...p, delai: undefined }));
    this.traces = this.traces.filter((t) => (t.restant -= delta) > 0);
    if (this.tempsRestant <= 0) {
      this.terminer();
      return;
    }

    if (e.konami && !this.konamiFait) {
      this.konamiFait = true;
      this.declencherSequence("konami");
    }
    this.deplacerJoueur(e, delta);
    if (e.tirer) this.tirer();
    if (e.accessoire) this.utiliserAccessoire();

    this.demolitionRestante = Math.max(0, this.demolitionRestante - delta);
    if (this.demolitionRestante === 0) this.demolition = 0;
    this.animerMonde(delta);
    this.gele = Math.max(0, this.gele - delta);
    if (this.gele === 0) this.animerBots(delta);
    this.signalerEnnemis(delta);

    this.ramasser(delta);
    this.traquer(delta);
    if (this.etat !== "EN_JEU") return;
    this.verifierSortie();
    if (this.etat === "EN_JEU") this.verifierSalle();
  }

  private panoramique(p: Position): number {
    return Math.max(-1, Math.min(1, (p.x - this.joueur.x) / 250));
  }

  private animerBots(delta: number): void {
    this.morts = this.morts.filter((m) => {
      if ((m.dans -= delta) > 0) return true;
      this.bots.push(creerBot(this.laby, m.id, this.joueur, this.alea));
      return false;
    });
    const bilan = avancerBots(this.laby, this.bots, { joueur: this.joueur, orbes: this.orbes, bruit: this.bruit, alea: this.alea, niveau: this.niveau }, delta);
    this.bruit = false;
    for (const bot of bilan.alertes) this.evenements.emettre("botAlerte", { pan: this.panoramique(bot) });
    for (const [de, a] of bilan.tirs) {
      this.traces.push({ de, a, restant: 0.2, ennemi: true });
      const d = Math.hypot(de.x - this.joueur.x, de.y - this.joueur.y);
      this.evenements.emettre("botTir", { pan: this.panoramique(de), volume: Math.max(0.1, 1 - d / 500) });
    }
    for (const { bot, orbe } of bilan.pilles) {
      this.orbes = this.orbes.filter((o) => o !== orbe);
      this.rivaux[bot.id] += 15;
    }
    for (const mur of bilan.mursCasses) this.evenements.emettre("explosion", { x: (mur.x + 0.5) * 28, y: (mur.y + 0.5) * 28 });
    if (this.surchauffe > 0) {
      for (const b of [...this.bots]) {
        if (Math.hypot(b.x - this.joueur.x, b.y - this.joueur.y) <= 20) this.abattre(b, CONFIG_JEU.surchauffe.bot);
      }
    } else if (bilan.touches.length > 0) {
      for (const b of bilan.touches) this.rivaux[b.id] += 60;
      this.blesser(CONFIG_JEU.bots.etourdissement, `${PROFILS[bilan.touches[0].id].nom} t'a touché !`);
    }
  }

  /** Radar sonore : bips de plus en plus rapprochés, et alarme quand un ennemi entre dans la lumière. */
  private signalerEnnemis(delta: number): void {
    const ennemis: Position[] = this.ombre ? [...this.bots, this.ombre] : this.bots;
    const distance = (p: Position) => Math.hypot(p.x - this.joueur.x, p.y - this.joueur.y);
    const { angle, portee } = CONFIG_JEU.lampe;
    let apparu: Position | null = null;
    for (const e of ennemis) {
      const vu = estEclaire(this.laby, this.joueur, this.joueur.angle, angle, portee, e);
      if (vu && !this.enVue.has(e)) apparu = e;
      if (vu) this.enVue.add(e);
      else this.enVue.delete(e);
    }
    if (apparu) this.evenements.emettre("ennemiEnVue", { pan: this.panoramique(apparu), ombre: apparu === this.ombre });
    this.prochainSignal -= delta;
    const proche = [...ennemis].sort((a, b) => distance(a) - distance(b))[0];
    if (!proche || distance(proche) > CONFIG_JEU.radarSonore.portee || this.prochainSignal > 0) return;
    const proximite = 1 - distance(proche) / CONFIG_JEU.radarSonore.portee;
    this.prochainSignal = 1.2 - proximite;
    this.evenements.emettre("ennemiProche", { pan: this.panoramique(proche), proximite, ombre: proche === this.ombre });
  }

  private abattre(bot: Bot, points: number): void {
    this.bots = this.bots.filter((b) => b !== bot);
    this.morts.push({ id: bot.id, dans: CONFIG_JEU.bots.reapparition });
    this.rivaux[bot.id] = Math.max(0, this.rivaux[bot.id] - 30);
    this.stats.botsTouches += 1;
    this.appliquerPoints("bot", points);
    this.evenements.emettre("botDetruit", { x: bot.x, y: bot.y });
    this.message = `${PROFILS[bot.id].nom} pulvérisé !`;
  }

  private blesser(etourdissement: number, message: string): void {
    if (this.surchauffe > 0) return;
    this.etourdi = Math.max(this.etourdi, etourdissement);
    this.message = message;
    this.appliquerPoints("bot", CONFIG_JEU.points.joueurTouche);
    this.evenements.emettre("joueurTouche", {});
  }

  /** Annonce puis déclenche les événements du labyrinthe. */
  private animerMonde(delta: number): void {
    if (this.alerte && (this.alerte.dans -= delta) <= 0) {
      const { id } = this.alerte;
      this.alerte = null;
      this.declencherEvenement(id);
    }
    if ((this.prochainEvenement -= delta) <= 0) {
      this.prochainEvenement = CONFIG_JEU.monde.intervalle;
      this.annoncer(choisir(Object.keys(EVENEMENTS_MONDE) as IdEvenement[], this.alea));
    }
    this.meteores = this.meteores.filter((m) => {
      if ((m.dans -= delta) > 0) return true;
      this.evenements.emettre("explosion", { x: m.x, y: m.y });
      const c = caseDe(m);
      for (let ox = -1; ox <= 1; ox += 1) {
        for (let oy = -1; oy <= 1; oy += 1) {
          if (!estBordure(this.laby, c.x + ox, c.y + oy)) endommager(this.laby, c.x + ox, c.y + oy, 3);
        }
      }
      for (const b of [...this.bots]) if (Math.hypot(b.x - m.x, b.y - m.y) < 45) this.abattre(b, 25);
      if (Math.hypot(this.joueur.x - m.x, this.joueur.y - m.y) < 40) this.blesser(1, "Touché par un météore !");
      return false;
    });
  }

  annoncer(id: IdEvenement): void {
    if (this.alerte) this.declencherEvenement(this.alerte.id);
    this.alerte = { id, dans: CONFIG_JEU.monde.alerte };
    this.evenements.emettre("alerteMonde", { id, nom: EVENEMENTS_MONDE[id].nom });
  }

  private declencherEvenement(id: IdEvenement): void {
    this.message = `${EVENEMENTS_MONDE[id].nom} : ${EVENEMENTS_MONDE[id].sous}`;
    if (id === "gel") {
      this.gele = 7;
      if (this.ombre) this.ombre.gel = 7;
    }
    if (id === "magnetique") {
      this.orbes = attirer(this.laby, this.orbes, this.joueur);
      this.appliquerEffet({ type: "commandes-inversees", cible: "monde", duree: 5 });
    }
    if (id === "seisme") secouer(this.laby, this.alea);
    if (id === "ruee") dorer(this.laby, this.joueur, this.alea);
    if (id === "murailles") eriger(this.laby, [this.joueur, ...this.bots], this.joueur, this.alea);
    if (id === "meteores") this.meteores.push(...pluie(this.joueur, this.alea));
    if (id === "panne") this.appliquerEffet({ type: "lampe-faible", cible: "monde", duree: 9 });
    if (id === "invasion") {
      const absents = PROFILS.map((_, i) => i).filter((i) => !this.bots.some((b) => b.id === i)).slice(0, 2);
      this.morts = this.morts.filter((m) => !absents.includes(m.id));
      for (const i of absents) this.bots.push({ ...creerBot(this.laby, i, this.joueur, this.alea), recharge: 1.5, alerte: 12, memoire: { x: this.joueur.x, y: this.joueur.y } });
    }
    this.evenements.emettre("evenementMonde", { id });
  }

  private deplacerJoueur(e: Entrees, delta: number): void {
    const j = this.joueur;
    if (e.visee !== null) j.angle = e.visee;
    let { dx, dy } = e;
    if (this.effets.actif("commandes-inversees")) {
      dx = -dx;
      dy = -dy;
    }
    if (this.effets.actif("pilote-fou")) {
      dx = Math.cos(this.ecoule * 4.3);
      dy = Math.sin(this.ecoule * 2.9);
    }
    const longueur = Math.hypot(dx, dy);
    if (longueur > 0) {
      dx /= longueur;
      dy /= longueur;
      if (e.visee === null) j.angle = Math.atan2(dy, dx);
    }
    if (this.etourdi > 0) {
      j.vx = j.vy = 0;
      return;
    }
    let vitesse: number = CONFIG_JEU.vitesseJoueur;
    if (this.effets.actif("vitesse")) vitesse *= 1.5;
    if (this.effets.actif("lenteur")) vitesse *= 0.55;
    vitesse *= 1 + 0.12 * this.nombre("reacteurs");
    if (this.surchauffe > 0) vitesse *= CONFIG_JEU.surchauffe.vitesse;
    // Sol glissant : la vitesse rejoint lentement la consigne.
    const adherence = this.effets.actif("glissade") ? Math.min(1, delta * 3) : 1;
    j.vx += (dx * vitesse - j.vx) * adherence;
    j.vy += (dy * vitesse - j.vy) * adherence;
    deplacer(this.laby, j, j.vx * delta, j.vy * delta, CONFIG_JEU.rayonJoueur);
  }

  typeTir(): IdTir {
    const demande = this.effets.trouver("tir-different")?.effet.params?.tir;
    return typeof demande === "string" && demande in TIRS ? (demande as IdTir) : "laser";
  }

  private tirer(): void {
    this.stats.clics += 1;
    if (this.etourdi > 0 || this.recharge > 0) return;
    const id = this.typeTir();
    const type = TIRS[id];
    this.recharge = type.cadence * 0.8 ** this.nombre("gachette") * (this.surchauffe > 0 ? 0.5 : 1);
    this.bruit = true;
    this.evenements.emettre("tir", { type: id });
    let reussi = false;
    let bloque = false;
    for (let i = 0; i < type.projectiles; i += 1) {
      const ecart = type.dispersion ? (this.alea() - 0.5) * 2 * type.dispersion : 0;
      const resultat = resoudreTir(this.laby, { x: this.joueur.x, y: this.joueur.y }, this.joueur.angle + ecart, type);
      for (const [de, a] of resultat.segments) {
        this.traces.push({ de, a, restant: 0.15, ennemi: false });
        const longueur = Math.hypot(a.x - de.x, a.y - de.y);
        const angle = Math.atan2(a.y - de.y, a.x - de.x);
        if (this.ombre && toucheCercle(de, angle, longueur, this.ombre, 12)) {
          this.ombre.gel = CONFIG_JEU.ombre.gel;
          this.evenements.emettre("ramasse", { x: this.ombre.x, y: this.ombre.y, texte: "FIGÉ !", couleur: "#e879f9" });
          reussi = true;
        }
        for (const b of [...this.bots]) {
          if (!toucheCercle(de, angle, longueur, b, 11)) continue;
          reussi = true;
          this.abattre(b, CONFIG_JEU.points.botTouche);
        }
      }
      for (const point of resultat.touches) this.evenements.emettre("murTouche", point);
      for (const mur of resultat.detruits) this.murDetruit(mur, mur.genre);
      if (resultat.detruits.length > 0 || resultat.touches.length > 0) reussi = true;
      if (resultat.indestructible) bloque = true;
    }
    this.stats.tirs += 1;
    if (reussi) this.stats.tirsReussis += 1;
    // Une seule pénalité par tir, même en rafale.
    if (bloque && this.surchauffe === 0) {
      const regle = CONFIG_JEU.indestructibles;
      this.tempsRestant -= regle.temps;
      this.etourdi = Math.max(this.etourdi, regle.etourdissement);
      this.demolition = 0;
      this.appliquerPoints("mur", regle.points);
      this.message = `Mur indestructible ! −${regle.temps} s`;
      this.evenements.emettre("murIndestructible", {});
    }
  }

  /** Cœur du jeu : chaque mur abattu coûte du temps, mais ouvre un chemin et fait monter la démolition. */
  private murDetruit(mur: Position, genre: GenreMur): void {
    const regle = CONFIG_JEU.murs[genre];
    const d = CONFIG_JEU.demolition;
    const gratuit = this.surchauffe > 0;
    this.stats.mursDetruits += 1;
    if (!gratuit) this.tempsRestant -= regle.temps;
    this.demolition += 1;
    this.demolitionRestante = d.fenetre;
    const multiplicateur = Math.min(d.multiplicateurMax, 1 + Math.floor(this.demolition / d.parPalier));
    this.appliquerPoints("mur", regle.points > 0 ? regle.points * multiplicateur : regle.points);
    this.evenements.emettre("murDetruit", { ...mur, genre });
    const centre = { x: (mur.x + 0.5) * 28, y: (mur.y + 0.5) * 28 };
    const dire = (texte: string, couleur: string) => this.evenements.emettre("ramasse", { ...centre, texte, couleur });
    if (!gratuit) dire(`−${regle.temps} s`, "#fb7185");
    if (genre === "piege" && !gratuit) {
      this.demolition = 0;
      this.blesser(CONFIG_JEU.etourdissementPiege, "Mur piégé !");
    }
    if (genre === "tresor") {
      const tirage = this.alea();
      if (tirage < 0.45) {
        this.tempsRestant += d.tempsTresor;
        this.message = `Trésor : +${d.tempsTresor} s !`;
      } else if (tirage < 0.75) {
        this.appliquerPoints("fragment", d.pointsTresor);
        this.message = `Trésor : +${d.pointsTresor} pts !`;
      } else {
        const id = choisir(Object.keys(ACCESSOIRES), this.alea) as IdAccessoire;
        this.donnerAccessoire(id);
        this.message = `${ACCESSOIRES[id].icone} Trésor : ${ACCESSOIRES[id].nom} !`;
      }
    }
    if (genre === "bordure") {
      this.message = "Brèche dans l'enceinte… quelque chose arrive !";
      const libre = PROFILS.findIndex((_, i) => !this.bots.some((b) => b.id === i));
      if (libre >= 0) {
        this.morts = this.morts.filter((m) => m.id !== libre);
        this.bots.push({ ...creerBot(this.laby, libre, this.joueur, this.alea), recharge: 2, alerte: 10, memoire: { x: this.joueur.x, y: this.joueur.y } });
      }
    }
    if (this.demolition % d.surcharge === 0 && this.demolition > 0) {
      this.appliquerEffet({ type: "tir-different", cible: "soi", duree: d.dureeSurcharge, params: { tir: "large" } });
      this.message = "DÉMOLISSEUR ! Canon large activé !";
    }
  }

  /** SEULE porte d'entrée pour modifier le score. */
  appliquerPoints(source: "porte" | "mur" | "bot" | "sequence" | "sortie" | "vol" | "orbe" | "fragment" | "ombre", valeur: number, combo = 1): number {
    const modificateurs =
      source === "sortie" || source === "vol"
        ? SANS_MODIFICATEUR
        : {
            combo,
            double: this.effets.actif("points-double"),
            triple: this.effets.actif("points-triple"),
            aimant: this.effets.actif("aimant"),
            inversion: this.effets.actif("points-inverses"),
          };
    let delta = appliquerModificateurs(valeur, modificateurs);
    const bouclier = this.accessoires.indexOf("bouclier");
    if (delta < 0 && bouclier >= 0) {
      this.accessoires.splice(bouclier, 1);
      this.message = "Le bouclier absorbe la pénalité.";
      delta = 0;
    }
    const avant = this.score;
    this.score = ajouterAuScore(this.score, delta);
    this.evenements.emettre("scoreChange", { source, delta: this.score - avant, score: this.score });
    return delta;
  }

  private verifierSalle(): void {
    const ici = caseDe(this.joueur);
    const salle = this.laby.salles.find((s) => !s.utilisee && s.x === ici.x && s.y === ici.y);
    if (salle) {
      salle.utilisee = true;
      this.ouvrirSalle(salle.theme);
    }
  }

  ouvrirSalle(theme?: Theme): void {
    if (!this.passer("POPUP_PORTE")) return;
    this.themeSalle = theme ?? null;
    const forcee = this.revelationEnAttente ? "claire" : CONFIG_JEU.modes[this.mode].toutMystere ? "mystere" : null;
    this.revelationEnAttente = false;
    this.propositions = tirerPortes(
      this.alea,
      { portesFranchies: this.stats.portes, secondes: this.ecoule, sequences: this.stats.sequences },
      forcee,
      theme,
    );
    this.delaiChoix = CONFIG_JEU.delaiChoixPorte;
  }

  choisirPorte(index: number, clic = true): void {
    if (this.ameliorations) {
      this.choisirAmelioration(index, clic);
      return;
    }
    const choix = this.propositions?.[index];
    if (!choix || !this.passer("EN_JEU")) return;
    this.propositions = null;
    this.joueur.vx = this.joueur.vy = 0;
    if (clic) this.stats.clics += 1;
    this.franchir(choix);
    // Chaque salle provoque aussi un événement au hasard dans le labyrinthe.
    this.annoncer(choisir(Object.keys(EVENEMENTS_MONDE) as IdEvenement[], this.alea));
  }

  nombre(id: IdAmelioration): number {
    return this.acquises.filter((a) => a === id).length;
  }

  choisirAmelioration(index: number, clic = true): void {
    const id = this.ameliorations?.[index];
    if (!id || !this.passer("EN_JEU")) return;
    this.ameliorations = null;
    if (clic) this.stats.clics += 1;
    this.acquises.push(id);
    if (id === "sablier") this.tempsRestant += 40;
    if (id === "egide") this.donnerAccessoire("bouclier");
    this.message = `${AMELIORATIONS[id].icone} ${AMELIORATIONS[id].nom} acquis !`;
  }

  private ramasser(delta: number): void {
    const c = CONFIG_JEU.orbes;
    this.serieRestante = Math.max(0, this.serieRestante - delta);
    if (this.serieRestante === 0) this.serie = 0;
    const proche = (p: Position, rayon: number) => {
      const q = centreCase(p);
      return Math.hypot(q.x - this.joueur.x, q.y - this.joueur.y) < rayon;
    };
    const portee = 16 + 14 * this.nombre("collecteur");
    this.orbes = this.orbes.filter((orbe) => {
      if (!proche(orbe, portee)) return true;
      this.serie += 1;
      this.serieRestante = c.fenetre;
      if (this.serie % CONFIG_JEU.surchauffe.serie === 0) {
        this.surchauffe = CONFIG_JEU.surchauffe.duree;
        this.etourdi = 0;
        this.message = "SURCHAUFFE ! Invincible : fonce sur tout ce qui bouge !";
        this.evenements.emettre("surchauffe", {});
      }
      const multiplicateur = Math.min(c.multiplicateurMax, 1 + Math.floor(this.serie / c.parPalier));
      const gain = this.appliquerPoints("orbe", c.points * multiplicateur * (1 + 0.5 * this.nombre("collecteur")));
      this.evenements.emettre("ramasse", { ...centreCase(orbe), texte: `+${gain}`, couleur: "#22d3ee" });
      return false;
    });
    this.fragments = this.fragments.filter((fragment) => {
      if (!proche(fragment, 18)) return true;
      this.appliquerPoints("fragment", CONFIG_JEU.fragments.points * this.niveau);
      this.tempsRestant += CONFIG_JEU.fragments.temps;
      this.message = this.fragments.length === 1 ? "Sortie ouverte ! Fonce !" : `Fragment récupéré (+${CONFIG_JEU.fragments.temps} s)`;
      this.evenements.emettre("ramasse", { ...centreCase(fragment), texte: "FRAGMENT !", couleur: "#fbbf24" });
      return false;
    });
  }

  private traquer(delta: number): void {
    if (this.mode === "sprint") return;
    const c = CONFIG_JEU.ombre;
    this.tempsNiveau += delta;
    if (!this.ombre) {
      if (this.tempsNiveau < c.delai) return;
      this.ombre = creerOmbre(this.laby, this.joueur);
      this.message = "L'Oubli s'est réveillé… tire dessus pour le figer.";
    }
    avancerOmbre(this.laby, this.ombre, this.joueur, c.vitesse + c.parNiveau * (this.niveau - 1), delta);
    if (Math.hypot(this.ombre.x - this.joueur.x, this.ombre.y - this.joueur.y) > 18) return;
    if (this.surchauffe > 0) {
      this.appliquerPoints("bot", CONFIG_JEU.surchauffe.ombre);
      this.evenements.emettre("botDetruit", { x: this.ombre.x, y: this.ombre.y });
      this.ombre = { ...creerOmbre(this.laby, this.joueur), gel: c.repit };
      return;
    }
    if (this.ombre.gel > 0) return;
    this.tempsRestant -= c.perteTemps;
    this.serie = 0;
    this.appliquerPoints("ombre", c.points);
    this.message = `L'Oubli t'a rattrapé : -${c.perteTemps} s`;
    this.evenements.emettre("joueurTouche", {});
    this.ombre = { ...creerOmbre(this.laby, this.joueur), gel: c.repit };
  }

  franchir({ porte, apparence, variante }: Proposition): void {
    this.stats.portes += 1;
    this.combo = this.ecoule - this.dernierePorte < CONFIG_JEU.fenetreCombo ? this.combo + 1 : 1;
    this.dernierePorte = this.ecoule;
    this.stats.plusLongCombo = Math.max(this.stats.plusLongCombo, this.combo);

    let base = variante.points;
    if (this.pariCollectif) {
      if (porte.theme === "collectif" && base > 0) base *= 2;
      this.pariCollectif = false;
    }
    const gain = this.appliquerPoints("porte", base, multiplicateurCombo(this.combo));
    this.message = `${porte.titre} : ${gain >= 0 ? "+" : ""}${gain} pts`;
    this.evenements.emettre("porteOuverte", { id: porte.id, titre: porte.titre, points: gain });

    for (const effet of variante.effets) this.appliquerEffet(effet);
    if (variante.accessoire) this.donnerAccessoire(variante.accessoire);
    if (this.mode === "survie") this.tempsRestant += CONFIG_JEU.survie.tempsParPorte;

    this.historique.push({ id: porte.id, theme: porte.theme, apparence, annee: porte.annee, points: variante.points });
    for (const sequence of detecterSequences(this.historique)) this.declencherSequence(sequence.id);
  }

  declencherSequence(id: string): void {
    const sequence = SEQUENCES.find((s) => s.id === id);
    if (!sequence) return;
    if (!this.stats.sequences.includes(id)) this.stats.sequences.push(id);
    for (const effet of sequence.effets) this.appliquerEffet(effet);
    this.appliquerPoints("sequence", sequence.points);
    this.message = `Séquence cachée : ${sequence.nom} !`;
    this.evenements.emettre("sequenceDeclenchee", { id, nom: sequence.nom, indice: sequence.indice });
  }

  appliquerEffet(effet: EffetPorte): void {
    if (effet.delai) {
      this.differes.push({ effet, dans: effet.delai });
      return;
    }
    // Un effet qui plante est journalisé et ignoré : la partie continue.
    try {
      const definition = EFFETS[effet.type];
      if (!definition) throw new Error(`Effet inconnu : ${effet.type}`);
      if (!["echo", "aleatoire", "revelation", "pari-collectif"].includes(effet.type)) this.dernierEffet = effet;
      definition.appliquer?.(this.contexte(), effet);
      this.effets.ajouter(effet);
      this.evenements.emettre("effetApplique", { type: effet.type, duree: effet.duree });
    } catch (erreur) {
      console.error("Effet ignoré", effet.type, erreur);
    }
  }

  private contexte(): ContexteEffet {
    return {
      alea: this.alea,
      teleporter: () => this.teleporter(),
      melangerLabyrinthe: () => this.melangerLabyrinthe(),
      ajouterTemps: (s) => {
        // Un malus de temps ne termine jamais la partie à lui seul.
        this.tempsRestant = s < 0 ? Math.max(Math.min(this.tempsRestant, 10), this.tempsRestant + s) : this.tempsRestant + s;
      },
      voler: (montant) => void this.appliquerPoints("vol", -montant),
      parierCollectif: () => (this.pariCollectif = true),
      reveler: () => (this.revelationEnAttente = true),
      evenementMonde: (id) => this.annoncer(id),
      rejouerDernierEffet: () => {
        if (this.dernierEffet) this.appliquerEffet(this.dernierEffet);
      },
      appliquerEffet: (e) => this.appliquerEffet(e),
    };
  }

  private teleporter(): void {
    const libres: Position[] = [];
    this.laby.grille.forEach((ligne, y) =>
      ligne.forEach((c, x) => {
        const reservee = this.laby.salles.some((s) => s.x === x && s.y === y);
        if (c === PASSAGE && !reservee && (x !== this.laby.sortie.x || y !== this.laby.sortie.y)) libres.push({ x, y });
      }),
    );
    Object.assign(this.joueur, centreCase(choisir(libres, this.alea)), { vx: 0, vy: 0 });
  }

  /** Nouvelle disposition de même taille ; le joueur reste à la même cellule, les salles ouvertes aussi. */
  private melangerLabyrinthe(): void {
    const restantes = this.laby.salles.filter((s) => !s.utilisee).length;
    const nouveau = this.nouveauLabyrinthe(Math.floor(this.alea() * 2 ** 32));
    nouveau.salles.forEach((s, i) => (s.utilisee = i >= restantes));
    this.laby = nouveau;
    const places = placerObjectifs(nouveau, this.fragments.length, this.alea);
    this.fragments = places.fragments;
    this.orbes = places.orbes.slice(0, this.orbes.length);
    this.ombre = null;
    const ici = caseDe(this.joueur);
    // Les cellules à coordonnées impaires sont toujours des passages.
    // Bornage : le joueur peut se trouver dans une brèche de l'enceinte.
    const sur = { x: Math.min(ici.x | 1, nouveau.largeur - 2), y: Math.min(ici.y | 1, nouveau.hauteur - 2) };
    const salle = nouveau.salles.find((s) => s.x === sur.x && s.y === sur.y);
    if (salle) salle.utilisee = true;
    Object.assign(this.joueur, centreCase(sur), { vx: 0, vy: 0 });
    this.bots = this.bots.map((b) => creerBot(nouveau, b.id, this.joueur, this.alea));
    this.meteores = [];
  }

  private nouveauLabyrinthe(seed: number): Labyrinthe {
    const grandir = (this.niveau - 1) * CONFIG_JEU.agrandissement;
    const laby = genererLabyrinthe(
      Math.min(CONFIG_JEU.largeur + grandir, CONFIG_JEU.largeurMax),
      Math.min(CONFIG_JEU.hauteur + grandir, CONFIG_JEU.hauteurMax),
      seed,
    );
    if (!estConnexe(laby)) throw new Error("Labyrinthe non connexe");
    return laby;
  }

  private installerNiveau(): void {
    Object.assign(this.joueur, centreCase(this.laby.depart), { angle: 0, vx: 0, vy: 0 });
    if (this.laby.grille[1][2] !== PASSAGE) this.joueur.angle = Math.PI / 2;
    const premier = CONFIG_JEU.modes[this.mode].premierNiveauBots;
    const nombre = Math.max(0, Math.min(this.niveau - premier + 3, CONFIG_JEU.bots.maximum));
    this.bots = Array.from({ length: nombre }, (_, i) => creerBot(this.laby, i, this.joueur, this.alea));
    this.morts = [];
    this.meteores = [];
    this.alerte = null;
    this.traces = [];
    this.differes = [];
    ({ fragments: this.fragments, orbes: this.orbes } = placerObjectifs(this.laby, CONFIG_JEU.fragments.requis, this.alea));
    this.ombre = null;
    this.tempsNiveau = 0;
  }

  private verifierSortie(): void {
    const s = centreCase(this.laby.sortie);
    if (Math.hypot(this.joueur.x - s.x, this.joueur.y - s.y) > CONFIG_JEU.tailleCase * 0.5) return;
    if (this.fragments.length > 0) {
      this.message = `Sortie verrouillée : encore ${this.fragments.length} fragment(s)`;
      return;
    }
    this.stats.niveauxTermines += 1;
    this.stats.tempsSortie ??= this.ecoule;
    const regles = CONFIG_JEU.modes[this.mode];
    this.appliquerPoints("sortie", bonusSortie(this.niveau, regles.niveauxEnchaines ? this.tempsRestant / 4 : this.tempsRestant));
    this.evenements.emettre("sortieAtteinte", { niveau: this.niveau });
    if (!regles.niveauxEnchaines) {
      this.terminer();
      return;
    }
    this.appliquerPoints("sortie", CONFIG_JEU.points.bonusNiveau);
    if (this.mode === "classique") {
      if (this.niveau >= CONFIG_JEU.victoire.niveau) {
        this.victoire = true;
        this.appliquerPoints("sortie", CONFIG_JEU.victoire.points);
        this.terminer();
        return;
      }
      this.tempsRestant += CONFIG_JEU.victoire.tempsParNiveau;
    }
    this.niveau += 1;
    if (this.mode === "survie") this.tempsRestant += CONFIG_JEU.survie.tempsParNiveau;
    this.message = `Sortie trouvée ! Niveau ${this.niveau}`;
    this.laby = this.nouveauLabyrinthe(Math.floor(this.alea() * 2 ** 32));
    this.installerNiveau();
    if (this.passer("POPUP_PORTE")) {
      this.ameliorations = melanger(Object.keys(AMELIORATIONS) as IdAmelioration[], this.alea).slice(0, 3);
      this.delaiChoix = CONFIG_JEU.delaiChoixPorte;
    }
  }

  private donnerAccessoire(id: string): void {
    if (!(id in ACCESSOIRES)) return;
    if (this.accessoires.length >= CONFIG_JEU.emplacementsAccessoires) this.accessoires.shift();
    this.accessoires.push(id as IdAccessoire);
  }

  private utiliserAccessoire(): void {
    const index = this.accessoires.findIndex((a) => !ACCESSOIRES[a].passif);
    if (index < 0 || this.etourdi > 0) return;
    const id = this.accessoires[index];
    const t = CONFIG_JEU.tailleCase;
    if (id === "radar") this.appliquerEffet({ type: "radar", cible: "soi", duree: 5 });
    if (id === "aimant") this.appliquerEffet({ type: "aimant", cible: "soi", duree: 10 });
    if (id === "dash") {
      deplacer(this.laby, this.joueur, Math.cos(this.joueur.angle) * t * 3, Math.sin(this.joueur.angle) * t * 3, CONFIG_JEU.rayonJoueur);
    }
    if (id === "bombe") {
      const ici = caseDe(this.joueur);
      for (let ox = -1; ox <= 1; ox += 1) {
        for (let oy = -1; oy <= 1; oy += 1) {
          const mur = { x: ici.x + ox, y: ici.y + oy };
          const genre = estBordure(this.laby, mur.x, mur.y) ? null : endommager(this.laby, mur.x, mur.y, 9);
          if (genre) this.murDetruit(mur, genre);
        }
      }
    }
    if (id === "cle") {
      const loin = (p: Position) => Math.hypot(centreCase(p).x - this.joueur.x, centreCase(p).y - this.joueur.y);
      // On ignore la salle sur laquelle on se tient, sinon elle se rouvrirait aussitôt.
      const salle = this.laby.salles.filter((s) => s.utilisee && loin(s) > t).sort((a, b) => loin(a) - loin(b))[0];
      if (!salle) {
        this.message = "Aucune salle à rouvrir pour l'instant.";
        return;
      }
      salle.utilisee = false;
      this.message = "Une salle se rouvre.";
    }
    this.accessoires.splice(index, 1);
  }

  terminer(): void {
    if (!this.passer("FIN")) return;
    this.tempsRestant = Math.max(0, this.tempsRestant);
    this.propositions = null;
    this.ameliorations = null;
    this.evenements.emettre("finDePartie", { score: this.score });
  }
}
