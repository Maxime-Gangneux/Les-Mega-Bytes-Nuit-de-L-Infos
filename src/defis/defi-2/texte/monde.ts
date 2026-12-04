/** Données du dédale textuel : salles, passages, énigmes et créatures. */
export type Direction = "nord" | "sud" | "est" | "ouest";

export type IdSalle =
  | "hall" | "serre" | "observatoire" | "horlogerie" | "atelier" | "bibliotheque"
  | "galerie" | "planetarium" | "reserve" | "antichambre" | "sortie";

export type Objet = "lampe" | "plan" | "lentille" | "clochette" | "fusible" | "cle" | "sablier";

export const OBJETS: Record<Objet, string> = {
  lampe: "lampe à dynamo",
  plan: "plan déchiré",
  lentille: "lentille de télescope",
  clochette: "clochette",
  fusible: "fusible",
  cle: "clé de cuivre",
  sablier: "sablier",
};

export interface Salle {
  nom: string;
  description: string;
  passages: Partial<Record<Direction, IdSalle>>;
  /** Ce que révèle la fouille (une seule fois). */
  fouille?: { objet?: Objet; texte: string };
  /** Indice visible tant que la salle n'a pas été fouillée. */
  detail?: string;
  enigme?: { question: string; reponses: string[]; objet?: Objet; minutes?: number; reussite: string };
  /** Piège mineur : fait perdre du temps à la première entrée (réarmé après une capture). */
  piege?: { texte: string; minutes: number };
}

export const SALLES: Record<IdSalle, Salle> = {
  hall: {
    nom: "Le Hall d'entrée",
    description: "Une rotonde de marbre. La fresque des constellations perd ses étoiles une à une. Un guide holographique bégaie : « La sortie se trouve… la sortie se trouve… »",
    passages: { nord: "horlogerie", est: "observatoire", ouest: "serre" },
    detail: "Le socle du guide comporte une petite trappe.",
    fouille: { objet: "plan", texte: "La trappe cède : un plan déchiré. Une note dit : « La grande porte veut du courant ET du cuivre. »" },
  },
  serre: {
    nom: "La Serre des murmures",
    description: "Le lierre a mangé les vitrines. Les feuilles chuchotent les prénoms de jardiniers oubliés, et l'air sent la terre mouillée.",
    passages: { est: "hall", nord: "bibliotheque" },
    piege: { texte: "Des ronces s'enroulent autour de vos chevilles. Le temps de vous dégager…", minutes: 2 },
    detail: "Quelque chose tinte au fond d'un arrosoir.",
    fouille: { objet: "clochette", texte: "Dans l'arrosoir : une clochette au son très clair. Les créatures semblent détester cela." },
  },
  observatoire: {
    nom: "L'Observatoire bleu",
    description: "Une coupole ouverte sur un ciel peint. Un télescope géant pointe vers une tache noire cerclée d'orange.",
    passages: { ouest: "hall", nord: "atelier" },
    enigme: {
      question: "Une plaque demande : « En quelle année l'humanité a-t-elle montré la première image d'un trou noir ? »",
      reponses: ["2019"],
      objet: "lentille",
      reussite: "Le télescope s'incline et vous offre sa lentille.",
    },
  },
  horlogerie: {
    nom: "L'Horlogerie",
    description: "Des centaines d'horloges battent à contretemps. Un automate de cuivre, assis sur un tabouret, lève lentement la tête.",
    passages: { sud: "hall", est: "atelier", nord: "galerie" },
    enigme: {
      question: "L'automate demande : « J'avance sans jambes, on me perd sans me voir, et nul ne me rattrape. Qui suis-je ? »",
      reponses: ["temps", "le temps"],
      objet: "cle",
      reussite: "L'automate sourit et ouvre sa poitrine : une clé de cuivre.",
    },
  },
  atelier: {
    nom: "L'Atelier des inventions",
    description: "Établis encombrés, ressorts, parapluie à hélice. Une ampoule pend, éteinte, au bout d'un fil tressé.",
    passages: { ouest: "horlogerie", sud: "observatoire", nord: "planetarium" },
    detail: "Un tiroir étiqueté « Électricité » est coincé.",
    fouille: { objet: "fusible", texte: "Le tiroir cède d'un coup sec : un fusible intact." },
  },
  bibliotheque: {
    nom: "La Bibliothèque pâlie",
    description: "Les titres s'effacent sur les dos des livres. Un pupitre garde une page encore lisible.",
    passages: { sud: "serre", nord: "reserve" },
    enigme: {
      question: "La page demande : « Plus on m'enlève de matière, plus je deviens grand. Qui suis-je ? »",
      reponses: ["trou", "un trou", "le trou"],
      minutes: 5,
      reussite: "Les lettres redeviennent noires et une chaleur vous traverse : le temps recule de 5 minutes.",
    },
  },
  galerie: {
    nom: "La Galerie des portraits",
    description: "De longs murs de portraits sans visage. Vos pas résonnent deux fois, comme si quelqu'un vous imitait.",
    passages: { sud: "horlogerie", est: "planetarium", ouest: "reserve", nord: "antichambre" },
  },
  planetarium: {
    nom: "Le Planétarium",
    description: "Des planètes de laiton immobiles flottent sur leurs tiges. Au mur, un coffret électrique bâille, un emplacement vide en son centre.",
    passages: { ouest: "galerie", sud: "atelier" },
  },
  reserve: {
    nom: "La Réserve",
    description: "Des caisses empilées jusqu'au plafond, couvertes de draps. Une odeur de cire et de vieux carton.",
    passages: { est: "galerie", sud: "bibliotheque" },
    detail: "Un drap recouvre un objet en forme de huit.",
    fouille: { objet: "sablier", texte: "Sous le drap : un sablier dont le sable remonte. « Utiliser sablier » rendra du temps." },
  },
  antichambre: {
    nom: "L'Antichambre de la grande porte",
    description: "Une porte monumentale occupe tout le mur nord, avec une serrure de cuivre et une rangée de voyants.",
    passages: { sud: "galerie", nord: "sortie" },
  },
  sortie: { nom: "La Sortie", description: "L'air frais de la nuit.", passages: {} },
};

export const CREATURES = [
  { nom: "le Froisseur", signe: "un bruit de papier froissé", portrait: "une haute silhouette de vieilles affiches", ronde: ["galerie", "planetarium", "atelier", "horlogerie"] as IdSalle[] },
  { nom: "la Gomme", signe: "un frottement doux et patient", portrait: "une masse pâle qui efface ses propres traces", ronde: ["reserve", "bibliotheque", "serre", "bibliotheque"] as IdSalle[] },
];

export const TEMPS_INITIAL = 40;
/** Quand il reste ce temps, un éboulement ouvre un nouveau passage. */
export const SEUIL_EBOULEMENT = 20;
