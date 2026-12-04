// Fiches du « Musée des Étoiles », le jeu 3D de l'équipe thème (src/theme/jeu/).
// Copie résumée des fiches que Bip présente dans le jeu (rooms/Museum.js, rooms/musee/quotidien.js,
// Casino.js, Surveillance.js) : si l'équipe thème ajoute une œuvre, l'ajouter ici aussi.
// Exposition du musée : « Musée 2046 — Les archives de notre civilisation » (15 objets, 3 collections).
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
      "Le hall principal, qui flotte au milieu des étoiles. Il présente l'exposition « Musée 2046 — Les archives de notre civilisation » : 15 objets numérotés de N° 001 à N° 015, en trois collections (01 les reliques de 2026, 02 les inventions imaginées de 2046, 03 une pièce spéciale). Au centre, la rotonde chronologique avec le satellite qui flotte au milieu ; au fond, deux niches et deux pièces sous cordon ; sur les murs, les panneaux de l'exposition. Chaque objet a un cartel et une archive audio (témoignage fictif). Devise : « Hier était notre quotidien. Demain sera votre héritage. » L'accueil est au sud-ouest (il offre 30 jetons pour le casino), la salle des archives au sud-est. Les arches mènent aux autres salles (rouge à gauche : casino, bleue à droite : surveillance, verte au fond : salle bonus).",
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

export const EXHIBITS: Exhibit[] = [
  // ---- Musée 2046 · Collection 01 : les reliques de 2026 (objets réels, récits fictifs) ----
  { id: "smartphone-fissure", title: "Smartphone fissuré", room: "musee", zone: "rotonde, 1re pièce", category: "Collection 01 · Relique de 2026 · N° 001", minutes: 1,
    summary: "Thème : la dépendance numérique. Un smartphone aux écrans fissurés, prolongement de la main en 2026. Retrouvé dans un ancien appartement, encore chargé de milliers de souvenirs numériques." },
  { id: "gobelet-de-cafe-jetable", title: "Gobelet de café jetable", room: "musee", zone: "rotonde, 2e pièce", category: "Collection 01 · Relique de 2026 · N° 002", minutes: 1,
    summary: "Thème : la société pressée. Un gobelet en carton jeté quelques minutes après l'achat, symbole d'une époque qui préférait la rapidité à la durabilité. Retrouvé près d'une ancienne gare." },
  { id: "sac-plastique", title: "Sac plastique", room: "musee", zone: "rotonde, 3e pièce", category: "Collection 01 · Relique de 2026 · N° 003", minutes: 1,
    summary: "Thème : la consommation jetable. Distribué par millions, parfois utilisé quelques minutes ; presque disparu des commerces en 2046. Conservé pour rappeler qu'un objet insignifiant peut avoir des conséquences considérables." },
  { id: "plan-de-ville-papier", title: "Plan de ville papier", room: "musee", zone: "rotonde, 4e pièce", category: "Collection 01 · Relique de 2026 · N° 004", minutes: 1,
    summary: "Thème : la navigation avant les assistants numériques. Une carte pliée et usée pour s'orienter sans Internet ; en 2046, symbole de l'exploration humaine et des rencontres imprévues." },
  { id: "piece-bitcoin", title: "Pièce Bitcoin", room: "musee", zone: "rotonde, 5e pièce", category: "Collection 01 · Relique de 2026 · N° 005", minutes: 1,
    summary: "Thème : la révolution numérique financière. Une pièce dorée souvenir : ce n'était pas une vraie monnaie, la révolution, elle, était numérique. Symbole d'un changement majeur de l'histoire économique." },
  { id: "casque-de-realite-virtuelle", title: "Casque de réalité virtuelle", room: "musee", zone: "rotonde, 6e pièce", category: "Collection 01 · Relique de 2026 · N° 006", minutes: 1,
    summary: "Thème : les premiers pas vers les mondes numériques. Encombrant et parfois inconfortable en 2026, il annonçait les technologies immersives bien plus légères de 2046." },
  { id: "drone-camera", title: "Drone caméra", room: "musee", zone: "rotonde, 7e pièce", category: "Collection 01 · Relique de 2026 · N° 007", minutes: 1,
    summary: "Thème : la photographie aérienne accessible à tous. Un petit appareil volant avec caméra, parmi les premiers à avoir démocratisé les prises de vues aériennes." },

  // ---- Musée 2046 · Collection 02 : les inventions imaginées de 2046 (science-fiction) ----
  { id: "bouteille-intelligente", title: "Bouteille intelligente", room: "musee", zone: "rotonde, 8e pièce", category: "Collection 02 · Invention imaginée de 2046 · N° 008", minutes: 1,
    summary: "Thème : l'eau sous surveillance intelligente. Analyse la qualité de l'eau, suit la consommation et indique la provenance ; l'un des premiers modèles distribués dans les écoles en 2041 (récit fictif)." },
  { id: "batterie-seconde-vie", title: "Batterie seconde vie", room: "musee", zone: "sous cordon, au fond à droite", category: "Collection 02 · Invention imaginée de 2046 · N° 009", minutes: 1,
    summary: "Thème : l'économie circulaire. Un module d'énergie fait de composants récupérés sur d'anciennes batteries ; issu d'un programme international imaginaire de batteries réparables lancé en 2038." },
  { id: "robot-reparateur", title: "Robot réparateur", room: "musee", zone: "niche du fond, à gauche", category: "Collection 02 · Invention imaginée de 2046 · N° 010", minutes: 1,
    summary: "Thème : réparer plutôt que remplacer. Un petit robot à outils interchangeables qui diagnostique et répare les appareils ; stations de réparation robotisées installées dans les quartiers en 2042 (récit fictif)." },
  { id: "graine-de-ville", title: "Graine de ville", room: "musee", zone: "niche du fond, à droite", category: "Collection 02 · Invention imaginée de 2046 · N° 011", minutes: 1,
    summary: "Thème : la végétalisation urbaine. Une capsule de graines, micro-capteurs et culture miniature pour végétaliser la ville ; une seule graine pouvait être le début d'un jardin collectif." },
  { id: "lunettes-connectees", title: "Lunettes connectées", room: "musee", zone: "rotonde, 9e pièce", category: "Collection 02 · Invention imaginée de 2046 · N° 012", minutes: 1,
    summary: "Thème : le monde augmenté. Traduction, navigation et identification d'objets dans le champ de vision ; légères au quotidien dès 2040 dans ce scénario fictif, elles remplacent une partie des smartphones." },
  { id: "carte-meteo-vivante", title: "Carte météo vivante", room: "musee", zone: "sous cordon, au fond à gauche", category: "Collection 02 · Invention imaginée de 2046 · N° 013", minutes: 1,
    summary: "Thème : prévoir pour mieux protéger. Un écran holographique de la planète pour anticiper fortes chaleurs, inondations et sécheresses ; adopté par des villes en 2043 dans ce futur imaginé." },
  { id: "casque-memoire", title: "Casque mémoire", room: "musee", zone: "rotonde, 10e pièce", category: "Collection 02 · Invention imaginée de 2046 · N° 014", minutes: 1,
    summary: "Thème : la mémoire numérique de l'humanité. Fait revivre une journée ordinaire de 2026 (sons des rues, villes, témoignages) ; programme de conservation des souvenirs lancé par le musée en 2045." },

  // ---- Musée 2046 · Collection 03 : une pièce spéciale ----
  { id: "satellite-de-premiere-generation", title: "Satellite de première génération", room: "musee", zone: "centre de la rotonde, en l'air", category: "Collection 03 · Pièce spéciale · N° 015", minutes: 1,
    summary: "Thème : l'exploration et la responsabilité spatiale. Satellite de 2026 (panneaux solaires, antennes, capteurs), conservé en 2046 pour rappeler qu'il faut aussi protéger l'environnement spatial des débris." },

  // ---- Musée 2046 : panneaux de l'exposition, aux murs ----
  { id: "collection-01-les-reliques-de-2026", title: "Collection 01 · Les reliques de 2026", room: "musee", zone: "mur ouest", category: "Panneau d'exposition", minutes: 1,
    summary: "Présente les sept reliques de 2026 (N° 001 à 007), inspirées d'objets réels, avec des récits fictifs." },
  { id: "frise-de-2026-a-2046", title: "Frise de 2026 à 2046", room: "musee", zone: "mur ouest", category: "Panneau d'exposition", minutes: 1,
    summary: "Les dates de l'exposition : batteries réparables (2038), lunettes connectées (2040), bouteilles dans les écoles (2041), réparation robotisée (2042), cartes météo (2043), conservation des souvenirs (2045), ouverture du musée (2046)." },
  { id: "collection-02-les-inventions-imaginees-de-2046", title: "Collection 02 · Les inventions imaginées de 2046", room: "musee", zone: "mur est", category: "Panneau d'exposition", minutes: 1,
    summary: "Présente les sept inventions imaginées de 2046 (N° 008 à 014) : des concepts de science-fiction, pas des prédictions certaines." },
  { id: "a-propos-de-l-exposition", title: "À propos de l'exposition", room: "musee", zone: "mur est", category: "Panneau d'exposition", minutes: 1,
    summary: "Objets de 2026 inspirés d'objets réels, récits fictifs ; objets de 2046 imaginés ; témoignages des archives audio reconstitués." },
  { id: "collection-03-une-piece-speciale", title: "Collection 03 · Une pièce spéciale", room: "musee", zone: "mur nord", category: "Panneau d'exposition", minutes: 1,
    summary: "Présente la pièce spéciale : le satellite de première génération (N° 015), qui flotte au centre de la rotonde." },
  { id: "archives-sonores", title: "Archives sonores", room: "musee", zone: "mur nord", category: "Panneau d'exposition", minutes: 1,
    summary: "Chaque objet a une archive audio : le témoignage reconstitué et fictif d'une personne de son époque, que Bip fait écouter à la fin du cartel." },
  { id: "la-devise-du-musee", title: "La devise du musée", room: "musee", zone: "façade de la mezzanine", category: "Panneau d'exposition", minutes: 1,
    summary: "« Hier était notre quotidien. Demain sera votre héritage. »" },

  // ---- Musée : autres pièces ----
  { id: "registre-des-inventaires", title: "Registre des inventaires", room: "musee", zone: "salle des archives, au sud-est", category: "Archives du musée", minutes: 2,
    summary: "Chaque pièce y est inscrite avec son numéro, son époque, son thème et son histoire, de N° 001 (smartphone fissuré) à N° 015 (satellite)." },
  { id: "plan-du-musee", title: "Plan du musée", room: "musee", zone: "près de l'entrée", category: "Information", minutes: 1,
    summary: "Au centre la rotonde 2026 → 2046 et le satellite ; au fond les niches et les pièces sous cordon ; à gauche l'arche rouge du Casino ; à droite l'arche bleue de la Surveillance ; au fond l'aile mystère.", cible: false },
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

/** Même règle que le pont côté jeu : « Plan de ville papier » → « plan-de-ville-papier ». */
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
  tresor: "rotonde", tableau: "panneau", peinture: "panneau", toile: "panneau", affiche: "panneau", jackpot: "casino",
  jeton: "casino", borne: "casino", camera: "surveillance", laser: "surveillance", mystere: "bonus", objet: "collection",
  telephone: "smartphone", portable: "smartphone", recyclage: "seconde", ecologie: "durabilite", climat: "meteo",
  futur: "2046", avenir: "2046", ancien: "2026", passe: "2026", temoignage: "archive", audio: "archive",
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
