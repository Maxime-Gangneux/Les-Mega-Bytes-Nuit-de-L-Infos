/** Moteur pur du dédale textuel : (état, commande) → nouvel état. */
import { CREATURES, OBJETS, SALLES, SEUIL_EBOULEMENT, TEMPS_INITIAL, type Direction, type IdSalle, type Objet } from "./monde";

export interface Etat {
  salle: IdSalle;
  temps: number;
  tour: number;
  inventaire: Objet[];
  visitees: IdSalle[];
  fouillees: IdSalle[];
  resolues: IdSalle[];
  pieges: IdSalle[];
  courant: boolean;
  deverrouillee: boolean;
  eboulement: boolean;
  /** Position de chaque créature dans sa ronde, et tours d'immobilité restants. */
  creatures: { pas: number; gel: number }[];
  captures: number;
  recit: string[];
  fin: "victoire" | "defaite" | null;
}

export function nouvellePartie(): Etat {
  return {
    salle: "hall", temps: TEMPS_INITIAL, tour: 1, inventaire: ["lampe"], visitees: ["hall"], fouillees: [], resolues: [], pieges: [],
    courant: false, deverrouillee: false, eboulement: false, creatures: CREATURES.map(() => ({ pas: 0, gel: 0 })), captures: 0,
    recit: ["Le musée a sombré dans le noir. Trouvez la sortie avant que le Grand Oubli n'efface tout."], fin: null,
  };
}

export function passages(e: Etat, salle: IdSalle = e.salle): Partial<Record<Direction, IdSalle>> {
  const p = { ...SALLES[salle].passages };
  if (e.eboulement && salle === "horlogerie") p.ouest = "bibliotheque";
  if (e.eboulement && salle === "bibliotheque") p.est = "horlogerie";
  return p;
}

const positionDe = (e: Etat, i: number) => CREATURES[i].ronde[e.creatures[i].pas % CREATURES[i].ronde.length];

export function menaces(e: Etat): string[] {
  const voisines = Object.values(passages(e));
  return CREATURES.flatMap((c, i) => {
    const ou = positionDe(e, i);
    if (ou === e.salle) return [`${c.nom} est ici, mais ne bouge pas : ${c.portrait}.`];
    const direction = Object.entries(passages(e)).find(([, s]) => s === ou)?.[0];
    return voisines.includes(ou) ? [`Tout près (${direction}) : ${c.signe}.`] : [];
  });
}

export function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

function capturer(e: Etat, i: number): void {
  const c = CREATURES[i];
  e.captures += 1;
  e.temps -= 3;
  e.salle = "hall";
  e.pieges = [];
  e.recit.push(`${c.nom.toUpperCase()} vous enveloppe : ${c.portrait}. Un grand blanc… Vous vous réveillez au Hall d'entrée. Vos objets et votre carte sont intacts (−3 min).`);
}

/** Les créatures avancent d'un pas. `cache` : le joueur est invisible ce tour. */
function animer(e: Etat, cache: boolean, depart: IdSalle): void {
  for (let i = 0; i < CREATURES.length; i += 1) {
    const etat = e.creatures[i];
    if (etat.gel > 0) {
      etat.gel -= 1;
      continue;
    }
    const avant = positionDe(e, i);
    etat.pas += 1;
    const apres = positionDe(e, i);
    const croisement = apres === depart && avant === e.salle && depart !== e.salle;
    if (apres !== e.salle && !croisement) continue;
    if (cache) e.recit.push(`Vous retenez votre souffle : ${CREATURES[i].nom} passe tout près sans vous voir.`);
    else capturer(e, i);
  }
}

function aller(e: Etat, direction: Direction): void {
  const cible = passages(e)[direction];
  if (!cible) {
    e.recit.push("Un mur. Aucun passage de ce côté.");
    return;
  }
  if (cible === "sortie" && !(e.courant && e.deverrouillee)) {
    e.recit.push(`La grande porte reste close. ${e.courant ? "Les voyants brillent" : "Les voyants sont éteints (courant manquant)"} ; ${e.deverrouillee ? "la serrure est ouverte." : "la serrure de cuivre est fermée."}`);
    return;
  }
  const depart = e.salle;
  e.salle = cible;
  e.temps -= 2;
  if (cible === "sortie") {
    e.fin = "victoire";
    e.recit.push("La grande porte s'ouvre sur la nuit. Derrière vous, les étoiles de la fresque se rallument. VOUS ÊTES SORTI !");
    return;
  }
  if (!e.visitees.includes(cible)) e.visitees.push(cible);
  const piege = SALLES[cible].piege;
  if (piege && !e.pieges.includes(cible)) {
    e.pieges.push(cible);
    e.temps -= piege.minutes;
    e.recit.push(`${piege.texte} (−${piege.minutes} min)`);
  }
  const attend = CREATURES.findIndex((_, i) => positionDe(e, i) === cible && e.creatures[i].gel === 0);
  if (attend >= 0) capturer(e, attend);
  else animer(e, false, depart);
}

function fouiller(e: Etat): void {
  const f = SALLES[e.salle].fouille;
  e.temps -= 2;
  if (!f || e.fouillees.includes(e.salle)) e.recit.push("Vous fouillez avec soin, sans rien trouver de nouveau.");
  else {
    e.fouillees.push(e.salle);
    if (f.objet) e.inventaire.push(f.objet);
    e.recit.push(f.texte);
  }
  animer(e, false, e.salle);
}

function utiliser(e: Etat, mot: string): void {
  const objet = e.inventaire.find((o) => normaliser(OBJETS[o]).split(" ").some((m) => m.length > 2 && mot.includes(m)) || mot.includes(o));
  if (!objet) {
    e.recit.push("Vous n'avez pas cet objet.");
    return;
  }
  const retirer = () => (e.inventaire = e.inventaire.filter((o) => o !== objet));
  if (objet === "fusible" && e.salle === "planetarium") {
    retirer();
    e.courant = true;
    e.temps -= 1;
    e.recit.push("Le fusible claque en place. Les planètes se mettent à tourner et un grondement parcourt les murs : la grande porte a du courant.");
  } else if (objet === "cle" && e.salle === "antichambre") {
    retirer();
    e.deverrouillee = true;
    e.temps -= 1;
    e.recit.push("La clé tourne trois fois. La serrure de cuivre cède.");
  } else if (objet === "clochette") {
    retirer();
    e.creatures.forEach((c) => (c.gel = 3));
    e.temps -= 1;
    e.recit.push("DING ! Le son cristallin fige toutes les créatures pour trois actions.");
  } else if (objet === "sablier") {
    retirer();
    e.temps += 5;
    e.recit.push("Le sable remonte : +5 min.");
  } else if (objet === "lentille") {
    e.temps -= 1;
    e.recit.push(`À travers la lentille, vous suivez des traces : ${CREATURES.map((c, i) => `${c.nom} se trouve dans « ${SALLES[positionDe(e, i)].nom} »`).join(" ; ")}.`);
  } else if (objet === "lampe") {
    e.temps -= 1;
    e.recit.push(`Vous remontez la dynamo. ${SALLES[e.salle].detail && !e.fouillees.includes(e.salle) ? SALLES[e.salle].detail : "Rien de particulier n'apparaît."}`);
  } else if (objet === "plan") {
    e.recit.push("Le plan indique : Atelier = électricité. Horlogerie = cuivre. La grande porte est au nord de la Galerie.");
  } else {
    e.recit.push("Cela ne sert à rien ici.");
  }
}

export function executer(avant: Etat, saisie: string): Etat {
  const commande = normaliser(saisie);
  if (!commande || avant.fin) return avant;
  const e = structuredClone(avant);
  e.recit = [];
  const direction = (["nord", "sud", "est", "ouest"] as const).find((d) => new RegExp(`^(aller |va |marcher )?(au |a l |vers le |vers l )?${d}$`).test(commande) || commande === d[0]);
  const enigme = SALLES[e.salle].enigme;

  if (direction) aller(e, direction);
  else if (/^(fouiller|chercher|examiner|ouvrir la trappe)/.test(commande)) fouiller(e);
  else if (/^(utiliser|sonner|inserer)/.test(commande)) utiliser(e, commande === "sonner" ? "clochette" : commande);
  else if (/^(ecouter|attendre)/.test(commande)) {
    e.temps -= 1;
    e.recit.push(CREATURES.map((c, i) => `Vous percevez ${c.signe} du côté de « ${SALLES[positionDe(e, i)].nom} ».`).join(" "));
    if (commande.startsWith("attendre")) animer(e, false, e.salle);
  } else if (/^(se cacher|me cacher|cacher)/.test(commande)) {
    e.temps -= 2;
    e.recit.push("Vous vous glissez dans l'ombre et attendez.");
    animer(e, true, e.salle);
  } else if (commande === "inventaire") e.recit.push(`Vous portez : ${e.inventaire.map((o) => OBJETS[o]).join(", ") || "rien"}.`);
  else if (commande === "carte") e.recit.push(`Salles découvertes : ${e.visitees.map((s) => SALLES[s].nom).join(", ")}.`);
  else if (commande === "aide") e.recit.push("Commandes : nord, sud, est, ouest, fouiller, écouter, attendre, se cacher, utiliser <objet>, répondre <réponse>, inventaire, carte.");
  else if (enigme && !e.resolues.includes(e.salle)) {
    const reponse = commande.replace(/^repondre /, "");
    e.temps -= 1;
    if (enigme.reponses.includes(reponse)) {
      e.resolues.push(e.salle);
      if (enigme.objet) e.inventaire.push(enigme.objet);
      e.temps += enigme.minutes ?? 0;
      e.recit.push(enigme.reussite);
    } else e.recit.push("Silence. Ce n'est pas la bonne réponse.");
  } else e.recit.push("Vous hésitez… (tapez « aide » pour la liste des actions).");

  e.tour += 1;
  if (!e.fin && !e.eboulement && e.temps <= SEUIL_EBOULEMENT) {
    e.eboulement = true;
    e.recit.push("Un grondement : une cloison s'effondre entre l'Horlogerie et la Bibliothèque. Un nouveau passage est ouvert !");
  }
  if (!e.fin && e.temps <= 0) {
    e.temps = 0;
    e.fin = "defaite";
    e.recit.push("La dernière étoile s'éteint. Le Grand Oubli referme doucement le musée… Il faudra recommencer.");
  }
  return e;
}
