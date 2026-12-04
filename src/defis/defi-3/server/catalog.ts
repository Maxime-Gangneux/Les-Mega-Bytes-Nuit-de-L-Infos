// Fiches du « Musée des Étoiles », le jeu 3D de l'équipe thème (src/theme/jeu/).
// Copie résumée des fiches que Bip présente dans le jeu (rooms/Museum.js, Casino.js, Surveillance.js) :
// si l'équipe thème ajoute une œuvre, l'ajouter ici aussi.
//
// L'id d'une fiche = le titre de l'objet dans le jeu, en minuscules sans accents (cf. slugJeu()).
// Le jeu publie ses objets sous l'id « jeu-objet-<slug> » et ses salles sous « jeu-salle-<id> » :
// c'est ce qui permet à Bip de t'y emmener.

export type SalleJeu = "musee" | "casino" | "surveillance" | "bonus"

export type Exhibit = {
  id: string
  title: string
  room: SalleJeu
  /** Où la trouver dans la salle (pour guider à l'oral). */
  zone: string
  category: string
  minutes: number
  summary: string
  /** Fiche incomplète : Bip doit le dire (« Réponse partielle »). */
  partial?: boolean
  /** false : pas d'objet nommé dans le jeu, Bip ne peut pas y guider ni téléporter (accueil, zones…). */
  cible?: false
}

export const SALLES: Record<SalleJeu, { nom: string; description: string }> = {
  musee: {
    nom: "Musée des Étoiles",
    description:
      "Le hall principal, un musée de 2046 qui flotte dans l'espace. Exposition « Objets du quotidien, futur en devenir » : au centre, la rotonde avec dix objets de 2006–2026 autour d'un satellite ; dans les niches du fond, le robot réparateur et la serre urbaine ; de part et d'autre de l'aile mystère, l'écran du climat et la caisse « Seconde vie ». Des tableaux cosmiques sur les murs, l'accueil au sud-ouest (il offre 30 jetons), le coin lecture au sud-est. Les arches mènent aux autres salles (rouge à gauche : casino, bleue à droite : surveillance, verte au fond : salle bonus).",
  },
  casino: {
    nom: "Casino Chronos",
    description:
      "Un casino spatial figé dans le temps à 23:59:59, au moment exact d'un jackpot. Au centre, quatre bornes font jouer pour de vrai aux jeux du défi 1 (Black Hole Crash, Course de l'IA, Roulette, Musée Jackpot) avec des jetons fictifs ; autour, des machines à 5 jetons et des personnages figés. La caissière dépanne quand on n'a plus de jetons.",
  },
  surveillance: {
    nom: "Salle de surveillance",
    description:
      "La salle de contrôle de la station : mur d'écrans, postes opérateurs, poste de supervision, baie de serveurs. Elle diffusera le labyrinthe du Laser Game (défi 2).",
  },
  bonus: {
    nom: "Salle bonus",
    description: "L'aile mystère, derrière l'arche verte. Salle provisoire, encore en construction : on ne sait presque rien de ce qu'elle contiendra.",
  },
}

const Q = "Quotidien 2006–2026"
const C = "Objet connecté"
const F = "Futur en devenir"

export const EXHIBITS: Exhibit[] = [
  // ---- Musée : la rotonde, dix objets du quotidien autour du satellite ----
  { id: "satellite-d-observation", title: "Satellite d'observation", room: "musee", zone: "au centre de la rotonde", category: "Espace", minutes: 1,
    summary: "Des milliers de satellites tournaient autour de la Terre (GPS, météo, internet). Celui-ci surveillait le climat ; il est revenu en un seul morceau, une chance : beaucoup sont restés là-haut en débris." },
  { id: "smartphone-fissure-2026", title: "Smartphone fissuré, 2026", room: "musee", zone: "rotonde", category: Q, minutes: 1,
    summary: "Presque tout le monde en avait un, consulté des dizaines de fois par jour et changé tous les deux ou trois ans, souvent pour une vitre cassée. Ses métaux rares venaient de l'autre bout du monde." },
  { id: "gobelet-jetable", title: "Gobelet jetable", room: "musee", zone: "rotonde", category: Q, minutes: 1,
    summary: "Un café bu en dix minutes, un gobelet jeté pour des siècles. Doublé de plastique, il était presque impossible à recycler." },
  { id: "sac-plastique", title: "Sac plastique", room: "musee", zone: "rotonde", category: Q, minutes: 1,
    summary: "Utilisé une vingtaine de minutes, il mettait des centaines d'années à disparaître ; on en a retrouvé au fond des océans. Interdit petit à petit, pays après pays." },
  { id: "plan-de-ville-en-papier", title: "Plan de ville en papier", room: "musee", zone: "rotonde", category: Q, minutes: 1,
    summary: "Avant le GPS dans la poche, on dépliait ce grand papier au coin des rues ; le replier était un vrai défi. Certaines rues n'existent même plus." },
  { id: "piece-de-bitcoin", title: "Pièce de bitcoin", room: "musee", zone: "rotonde", category: Q, minutes: 1,
    summary: "Une monnaie qui n'existait que dans les ordinateurs : cette pièce dorée n'est qu'un symbole. Le réseau consommait autant d'électricité que certains pays." },
  { id: "lunettes-connectees", title: "Lunettes connectées", room: "musee", zone: "rotonde", category: C, minutes: 1,
    summary: "Elles affichaient des informations devant les yeux et pouvaient filmer tout ce qu'on regardait. Pratique pour les uns, inquiétant pour les autres : qui regardait qui ?" },
  { id: "casque-de-realite-virtuelle", title: "Casque de réalité virtuelle", room: "musee", zone: "rotonde", category: C, minutes: 1,
    summary: "Pour voyager sans bouger : concerts, jeux, visites de musées virtuels. Un demi-kilo sur le visage, et parfois le mal de mer." },
  { id: "drone-de-livraison", title: "Drone de livraison", room: "musee", zone: "rotonde", category: C, minutes: 1,
    summary: "Ces petits engins volants filmaient, surveillaient les champs et livraient des colis. Celui-ci a fait plus de mille vols avant sa retraite." },
  { id: "gourde-connectee", title: "Gourde connectée", room: "musee", zone: "rotonde", category: F, minutes: 1,
    summary: "Elle rappelait de boire et comptait chaque gorgée. Réutilisable, elle a remplacé des milliers de bouteilles en plastique." },
  { id: "casque-neuronal", title: "Casque neuronal", room: "musee", zone: "rotonde", category: F, minutes: 1,
    summary: "Il captait l'activité du cerveau pour piloter des machines par la pensée ; il a d'abord aidé des personnes paralysées à écrire et communiquer." },

  // ---- Musée : le futur en devenir (niches du fond, abords de l'aile mystère) ----
  { id: "robot-reparateur", title: "Robot réparateur", room: "musee", zone: "niche du fond, à gauche", category: F, minutes: 1,
    summary: "Sa mission : réparer plutôt que jeter. Il démontait, soudait et remettait en marche les appareils en panne. Le cousin bricoleur de Bip." },
  { id: "serre-urbaine-sous-cloche", title: "Serre urbaine sous cloche", room: "musee", zone: "niche du fond, à droite", category: F, minutes: 1,
    summary: "Une graine, un peu de terre et une ville en hologramme : des villes où chaque toit et chaque balcon font pousser leurs légumes." },
  { id: "ecran-du-climat", title: "Écran du climat", room: "musee", zone: "à gauche de l'aile mystère", category: F, minutes: 1,
    summary: "Il affiche +1,8 °C, le réchauffement par rapport à l'époque d'avant les usines. Chaque dixième de degré comptait." },
  { id: "caisse-seconde-vie", title: "Caisse « Seconde vie »", room: "musee", zone: "à droite de l'aile mystère", category: F, minutes: 1,
    summary: "On y déposait téléphones, câbles et petits appareils : réparés, reconditionnés ou recyclés. Un objet a plusieurs vies." },

  // ---- Musée : tableaux aux murs ----
  { id: "la-nebuleuse-du-chat", title: "La Nébuleuse du Chat", room: "musee", zone: "mur gauche (ouest)", category: "Peinture", minutes: 1,
    summary: "Peinte depuis une station orbitale : un chat géant de gaz et de poussière d'étoiles, qui fait la sieste depuis deux millions d'années." },
  { id: "portrait-de-rouille", title: "Portrait de Rouillé", room: "musee", zone: "mur gauche (ouest)", category: "Peinture", minutes: 1,
    summary: "Rouillé a posé onze jours sans bouger pour ce portrait ; pour un robot c'était facile, il s'était mis en veille." },
  { id: "aurore-sur-cephee", title: "Aurore sur Céphée", room: "musee", zone: "mur droit (est)", category: "Peinture", minutes: 1,
    summary: "Sur Céphée, les aurores sont si fortes qu'on peut lire la nuit à leur lumière : « les rideaux du ciel »." },
  { id: "note-sur-fond-bicolore", title: "Note sur fond bicolore", room: "musee", zone: "mur droit (est)", category: "Peinture", minutes: 1,
    summary: "Une œuvre venue de la Terre : un simple papier entre deux couleurs. Les critiques robots en débattent encore." },
  { id: "le-systeme-doux", title: "Le Système Doux", room: "musee", zone: "mur du fond (nord)", category: "Peinture", minutes: 1,
    summary: "Le plus petit système solaire connu : cinq planètes autour d'un soleil si doux qu'on peut le regarder sans lunettes." },
  { id: "le-trou-noir-amoureux", title: "Le Trou Noir amoureux", room: "musee", zone: "mur du fond (nord)", category: "Peinture", minutes: 1,
    summary: "Ce trou noir attire tout… sauf la tristesse. Les astronomes l'ont surnommé « le câlin cosmique »." },
  { id: "constellation-de-bip", title: "Constellation de Bip", room: "musee", zone: "petit panneau du hall", category: "Peinture", minutes: 1,
    summary: "Quinze étoiles qui dessinent un petit robot ; le jour où Bip a été allumé, elles ont brillé plus fort. Enfin, c'est Bip qui le raconte." },

  // ---- Musée : autres lieux ----
  { id: "les-carnets-de-bord", title: "Les carnets de bord", room: "musee", zone: "coin lecture, au sud-est", category: "Archives", minutes: 1,
    summary: "Les journaux des pionniers du musée flottant. Le premier commence par : « Jour 1. Le musée flotte. Personne ne sait pourquoi. On reste quand même. »" },
  { id: "billetterie-du-musee", title: "Billetterie du musée", room: "musee", zone: "accueil, au sud-ouest", category: "Accueil", minutes: 1,
    summary: "L'entrée est gratuite pour les robots et leurs amis ; l'accueil offre 30 jetons pour le casino à qui n'en a plus. Un plan « Où aller ? » est affiché juste à côté.", cible: false },
  { id: "galerie-haute", title: "Galerie haute", room: "musee", zone: "escaliers du fond", category: "Fermée", minutes: 1, partial: true,
    summary: "La galerie des Anciens est fermée pour restauration : on y nettoie des tableaux vieux de mille ans. Date de réouverture inconnue.", cible: false },

  // ---- Casino Chronos : les bornes du défi 1 (on y joue pour de vrai, jetons fictifs) ----
  // Les 4 bornes partagent un solde de 1 000 jetons fictifs au départ (distinct des jetons du HUD du jeu 3D).
  { id: "black-hole-crash", title: "Black Hole Crash", room: "casino", zone: "borne est, au centre", category: "Borne de jeu (défi 1)", minutes: 3,
    summary: "Jeu de « crash » : tu mises, un multiplicateur grimpe pendant que le trou noir grossit, et tu dois encaisser avant l'effondrement. Trop tard, la mise est perdue. Le moment de l'effondrement est tiré au hasard : aucune stratégie ne le prévoit." },
  { id: "course-de-l-ia", title: "Course de l'IA", room: "casino", zone: "borne ouest, au centre", category: "Borne de jeu (défi 1)", minutes: 3,
    summary: "Six chevaux, six cotes (de ×1 à ×20) calculées en simulant 5 000 courses. Tu choisis un cheval et une mise (10, 50, 100, 500 ou tapis) ; s'il gagne, tu touches mise × cote. Les jockeys rivaux surveillent les chevaux que tu joues souvent." },
  { id: "roulette", title: "Roulette", room: "casino", zone: "borne nord, au centre", category: "Borne de jeu (défi 1)", minutes: 3,
    summary: "Roulette américaine : 38 cases (1 à 36, 0 et 00). Plein ×36 (2,6 % de chances), douzaine ×3 (31,6 %), rouge/noir ×2 (47,4 %). Le 0 et le 00 donnent l'avantage à la banque (retour ≈ 95 %). Un croupier-statisticien explique que le hasard n'a pas de mémoire." },
  { id: "musee-jackpot", title: "Musée Jackpot", room: "casino", zone: "borne sud, devant le jackpot figé", category: "Borne de jeu (défi 1)", minutes: 3,
    summary: "Machine à sous à 3 rouleaux, symboles de trésors du musée et joker. Mode Normal (jusqu'à ×60) ou Booster (gains plus rares, jusqu'à ×350), retour ≈ 95 % dans les deux. Le bouton « Ne pas appuyer » déclenche 5 secondes de folie." },

  // ---- Casino Chronos ----
  { id: "le-gagnant-eternel", title: "Le gagnant éternel", room: "casino", zone: "machine sud, au centre", category: "Figé à 23:59:59", minutes: 1,
    summary: "Il a décroché le Grand Jackpot à la dernière seconde de la journée et le temps s'est arrêté net : ses billets flottent sans retomber." },
  { id: "la-joueuse-patiente", title: "La joueuse patiente", room: "casino", zone: "machines du centre", category: "Figée à 23:59:59", minutes: 1,
    summary: "Elle attend que les rouleaux s'arrêtent ; ils tournent depuis trois siècles, à la vitesse d'un escargot cosmique." },
  { id: "le-malchanceux", title: "Le malchanceux", room: "casino", zone: "machines du centre", category: "Figé à 23:59:59", minutes: 1,
    summary: "Il venait de perdre sa dernière mise ; quand le temps hoquette, on l'entend soupirer… puis le soupir rembobine." },
  { id: "la-caissiere-du-temps", title: "La caissière du temps", room: "casino", zone: "caisse, au nord", category: "Personnel", minutes: 1,
    summary: "Elle tape la même ligne depuis l'arrêt du temps. Sans jetons, parle-lui : elle en glisse 30 entre deux secondes." },
  { id: "le-vigile-immobile", title: "Le vigile immobile", room: "casino", zone: "entrée", category: "Sécurité", minutes: 1,
    summary: "Il surveille l'entrée depuis 23:59:59. Rien ne lui échappe, sauf peut-être la minuit." },
  { id: "l-applaudissement-suspendu", title: "L'applaudissement suspendu", room: "casino", zone: "scène", category: "Spectacle", minutes: 1,
    summary: "Ses mains ne se sont jamais rejointes ; le jour où elles le feront, le temps repartira peut-être." },
  { id: "machines-a-sous", title: "Machines à sous", room: "casino", zone: "rangées est et ouest", category: "Jeu", minutes: 1,
    summary: "Les machines libres des rangées se jouent pour 5 jetons. Le temps est figé : quand on perd, la machine rembobine la mise… mais pas les jetons.", cible: false },

  // ---- Salle de surveillance ----
  { id: "labyrinthe-vue-generale", title: "Labyrinthe · vue générale", room: "surveillance", zone: "mur d'écrans", category: "Mur d'écrans", minutes: 1, partial: true,
    summary: "C'est ici que s'affichera en direct la partie de Laser Game / Escape Game du labyrinthe. Le signal n'est pas encore branché." },
  { id: "postes-operateurs", title: "Postes opérateurs", room: "surveillance", zone: "bureaux", category: "Poste opérateur", minutes: 1,
    summary: "Quatre postes : caméras de l'entrée, capteurs laser, contrôle des accès, réseau. La caméra 6 ne répond plus depuis ce matin.", cible: false },
  { id: "supervision", title: "Supervision", room: "surveillance", zone: "poste superviseur", category: "Poste superviseur", minutes: 1,
    summary: "D'ici on suit toute la station : la ronde du robot, les alertes, et une assiette de donuts qui ne restera pas pleine longtemps." },
  { id: "baie-de-serveurs", title: "Baie de serveurs", room: "surveillance", zone: "fond de la salle", category: "Équipement", minutes: 1,
    summary: "Ces machines enregistrent toutes les caméras de la station et diffuseront bientôt le labyrinthe." },

  // ---- Salle bonus ----
  { id: "aile-mystere", title: "Aile mystère", room: "bonus", zone: "derrière l'arche verte", category: "En construction", minutes: 1, partial: true,
    summary: "Salle encore en construction. Même Bip, le guide, ne sait pas ce qu'elle contiendra.", cible: false },
]

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")

/** Même règle que le pont côté jeu : « Cristal d'aurore » → « cristal-d-aurore ». */
export const slugJeu = (titre: string) =>
  norm(titre)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

// Mots vides : sans ça, « visite de 15 min SUR les tableaux » trouvait tout ce qui contient « sur »
const STOP = new Set([
  "les", "des", "une", "sur", "pour", "par", "avec", "dans", "que", "qui", "quoi", "est", "son", "ses", "aux",
  "pas", "plus", "moi", "toi", "mon", "ton", "visite", "minute", "min", "salle", "musee", "expo", "exposition",
  "compose", "propose", "veux", "voudrais", "explique", "parle", "cette", "cet", "ces", "tout", "tres", "bip",
  "montre", "emmene", "aller", "voir", "ici",
])
// Synonymes utiles pour le mode sans IA
const SYNONYMES: Record<string, string> = {
  tresor: "rotonde", peinture: "tableau", toile: "tableau", jackpot: "casino", jeton: "casino",
  borne: "casino", camera: "surveillance", laser: "surveillance", mystere: "bonus", objet: "quotidien",
  telephone: "smartphone", portable: "smartphone", ecologie: "climat", recyclage: "seconde",
}
const tokens = (s: string) =>
  norm(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3)
    .map((t) => t.replace(/s$/, ""))
    .map((t) => SYNONYMES[t] ?? t)
    .filter((t) => !STOP.has(t))

export const getExhibit = (id: string) => EXHIBITS.find((e) => e.id === id)

/** Recherche par mots-clés (mini-RAG + mode dégradé). */
export function searchExhibits(query: string, contexte = ""): Exhibit[] {
  // Les mots de la question comptent double par rapport au contexte (message précédent, objet proche)
  const q = tokens(query)
  const c = tokens(contexte)
  return EXHIBITS.map((e) => {
    const hay = tokens(`${e.title} ${e.category} ${e.summary} ${e.zone} ${e.room} ${SALLES[e.room].nom}`)
    // Le titre et la salle pèsent plus que le résumé (« casino » cité dans un résumé ≠ une fiche du casino)
    const fort = tokens(`${e.title} ${e.room} ${SALLES[e.room].nom}`)
    const score = (t: string) => (fort.includes(t) ? 2 : hay.includes(t) ? 1 : 0)
    return { e, score: q.reduce((s, t) => s + 2 * score(t), 0) + c.reduce((s, t) => s + score(t), 0) }
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.e)
}

const line = (e: Exhibit) =>
  `${e.id} | ${e.title} | salle ${e.room} (${e.zone}) | ${e.category} | ${e.minutes} min | ${e.summary}${e.partial ? " [FICHE PARTIELLE]" : ""}`

/**
 * Mini-RAG : on n'injecte que les fiches utiles (peu de jetons, donc sobre).
 * Les fiches trouvées d'abord, complétées par le reste jusqu'au maximum.
 */
export function catalogForPrompt(hits: Exhibit[] = [], max = 40): string {
  const picked = [...hits, ...EXHIBITS.filter((e) => !hits.includes(e))].slice(0, max)
  return picked.map(line).join("\n")
}

export function sallesForPrompt(): string {
  return (Object.keys(SALLES) as SalleJeu[]).map((id) => `- ${id} « ${SALLES[id].nom} » : ${SALLES[id].description}`).join("\n")
}

/** Les fiches dont le titre est cité dans un texte (pour retrouver les sources si le modèle les oublie). */
export function exhibitsMentioned(text: string): Exhibit[] {
  const t = norm(text)
  return EXHIBITS.filter((e) => t.includes(norm(e.title)))
}
