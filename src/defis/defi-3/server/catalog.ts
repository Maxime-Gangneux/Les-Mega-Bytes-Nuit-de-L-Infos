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
}

export const SALLES: Record<SalleJeu, { nom: string; description: string }> = {
  musee: {
    nom: "Musée des Étoiles",
    description:
      "Le hall principal, qui flotte au milieu des étoiles. Au centre, la rotonde et ses six trésors ; des tableaux sur tous les murs ; les arches mènent aux autres salles (rouge à gauche : casino, bleue à droite : surveillance, verte au fond : salle bonus).",
  },
  casino: {
    nom: "Casino Chronos",
    description:
      "Un casino spatial figé dans le temps à 23:59:59, au moment exact d'un jackpot. Les machines libres permettent de jouer 5 jetons ; la caissière dépanne quand on n'a plus de jetons.",
  },
  surveillance: {
    nom: "Salle de surveillance",
    description:
      "La salle de contrôle de la station : mur d'écrans, postes opérateurs, baie de serveurs. Elle diffusera bientôt le labyrinthe du Laser Game.",
  },
  bonus: {
    nom: "Salle bonus",
    description: "L'aile mystère, derrière l'arche verte. Elle est encore en construction : on ne sait presque rien de ce qu'elle contiendra.",
  },
}

export const EXHIBITS: Exhibit[] = [
  // ---- Musée : les six trésors de la rotonde ----
  { id: "equilibre", title: "Équilibre", room: "musee", zone: "rotonde", category: "Sculpture abstraite", minutes: 1,
    summary: "Cinq galets de marbre en équilibre depuis des siècles, sans colle ni magie. Le robot sculpteur n'a jamais osé éternuer depuis." },
  { id: "planete-douceane", title: "Planète Doucéane", room: "musee", zone: "rotonde", category: "Corps céleste miniature", minutes: 1,
    summary: "Une planète de poche capturée dans un champ de gravité. Ses océans sentent la menthe, sa petite lune fait le tour du socle en huit secondes." },
  { id: "rouille-modele-1", title: "Rouillé, modèle 1", room: "musee", zone: "rotonde", category: "Archives robotiques", minutes: 1,
    summary: "L'ancêtre de tous les robots du musée (et l'arrière-arrière-grand-robot de Bip). Il ne marche plus depuis 300 ans mais tourne encore la tête." },
  { id: "cristal-d-aurore", title: "Cristal d'aurore", room: "musee", zone: "rotonde", category: "Minéral stellaire", minutes: 1,
    summary: "Né au cœur d'une étoile filante, il flotte, chante doucement et change de couleur selon l'humeur des visiteurs." },
  { id: "la-pionniere", title: "La Pionnière", room: "musee", zone: "rotonde", category: "Histoire de l'exploration", minutes: 1,
    summary: "La toute première fusée à avoir atteint le musée flottant. Ses réacteurs ronronnent encore, par habitude." },
  { id: "la-nuit-des-circuits", title: "La Nuit des Circuits", room: "musee", zone: "rotonde", category: "Peinture numérique", minutes: 1,
    summary: "Un ciel tourbillonnant vu par un robot rêveur, peint avec de la poussière de condensateur. Le tableau préféré de Bip." },

  // ---- Musée : tableaux aux murs ----
  { id: "la-nebuleuse-du-chat", title: "La Nébuleuse du Chat", room: "musee", zone: "mur ouest", category: "Tableau", minutes: 1,
    summary: "Peinte depuis une station orbitale : un chat géant de gaz et de poussière d'étoiles qui fait la sieste depuis deux millions d'années." },
  { id: "portrait-de-rouille", title: "Portrait de Rouillé", room: "musee", zone: "mur ouest", category: "Tableau", minutes: 1,
    summary: "Rouillé a posé onze jours sans bouger : facile pour un robot, il s'était mis en veille." },
  { id: "aurore-sur-cephee", title: "Aurore sur Céphée", room: "musee", zone: "mur est", category: "Tableau", minutes: 1,
    summary: "Sur Céphée, les aurores sont si fortes qu'on lit la nuit à leur lumière : « les rideaux du ciel »." },
  { id: "note-sur-fond-bicolore", title: "Note sur fond bicolore", room: "musee", zone: "mur est", category: "Tableau", minutes: 1,
    summary: "Une œuvre venue de la Terre : un papier entre deux couleurs. Les critiques robots y voient l'infini, ou un pense-bête oublié." },
  { id: "le-systeme-doux", title: "Le Système Doux", room: "musee", zone: "mur nord", category: "Tableau", minutes: 1,
    summary: "Le plus petit système solaire connu : cinq planètes autour d'un soleil qu'on peut regarder sans lunettes." },
  { id: "le-trou-noir-amoureux", title: "Le Trou Noir amoureux", room: "musee", zone: "mur nord", category: "Tableau", minutes: 1,
    summary: "Un trou noir qui attire tout, sauf la tristesse : « le câlin cosmique »." },
  { id: "constellation-de-bip", title: "Constellation de Bip", room: "musee", zone: "façade de la mezzanine", category: "Tableau", minutes: 1,
    summary: "Quinze étoiles qui dessinent un petit robot. Elles auraient brillé plus fort le jour où Bip a été allumé… c'est Bip qui le raconte." },

  // ---- Musée : autres pièces ----
  { id: "le-penseur-de-silice", title: "Le Penseur de silice", room: "musee", zone: "niche", category: "Sculpture", minutes: 1,
    summary: "Il réfléchit depuis sa création à une seule question : pourquoi les étoiles clignotent-elles ?" },
  { id: "vague-de-marbre", title: "Vague de marbre", room: "musee", zone: "niche", category: "Sculpture", minutes: 1,
    summary: "Taillée dans le marbre de la lune Thétys : une vague de l'océan de Doucéane, qui sent toujours un peu la menthe." },
  { id: "la-pyramide-de-cephee", title: "La Pyramide de Céphée", room: "musee", zone: "sous cordon", category: "Archéologie spatiale", minutes: 1,
    summary: "Retrouvée sous les sables violets de Céphée ; personne ne sait qui l'a bâtie, elle pointe vers l'étoile la plus proche." },
  { id: "le-diamant-d-orion", title: "Le Diamant d'Orion", room: "musee", zone: "sous cordon", category: "Minéral précieux", minutes: 1,
    summary: "Le diamant le plus pur de la galaxie. Le Casino Chronos a proposé un million de jetons : le musée a refusé." },
  { id: "les-carnets-de-bord", title: "Les carnets de bord", room: "musee", zone: "vitrine", category: "Archives", minutes: 2,
    summary: "Les journaux des pionniers : « Jour 1. Le musée flotte. Personne ne sait pourquoi. On reste quand même. »" },
  { id: "plan-du-musee", title: "Plan du musée", room: "musee", zone: "près de l'entrée", category: "Information", minutes: 1,
    summary: "Au centre la rotonde et ses six trésors ; à gauche l'arche rouge du Casino ; à droite l'arche bleue de la Surveillance ; au fond l'aile mystère." },
  { id: "billetterie", title: "Billetterie du musée", room: "musee", zone: "accueil, au sud-ouest", category: "Accueil", minutes: 1,
    summary: "Entrée gratuite pour les robots et leurs amis. Le guichet offre 30 jetons pour le casino à qui n'en a presque plus." },
  { id: "galerie-haute", title: "Galerie haute", room: "musee", zone: "mezzanine", category: "Fermée", minutes: 1, partial: true,
    summary: "La galerie des Anciens est fermée pour restauration (tableaux vieux de mille ans). Date de réouverture inconnue." },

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
  { id: "machines-a-sous", title: "Machines à sous", room: "casino", zone: "rangées est et ouest", category: "Jeu", minutes: 2,
    summary: "Les machines libres se jouent pour 5 jetons. Le temps est figé : quand on perd, la machine rembobine la mise… mais pas les jetons." },

  // ---- Salle de surveillance ----
  { id: "labyrinthe-vue-generale", title: "Labyrinthe · vue générale", room: "surveillance", zone: "mur d'écrans", category: "Mur d'écrans", minutes: 1, partial: true,
    summary: "C'est ici que s'affichera en direct la partie de Laser Game / Escape Game du labyrinthe. Le signal n'est pas encore branché." },
  { id: "postes-operateurs", title: "Postes opérateurs", room: "surveillance", zone: "bureaux", category: "Poste opérateur", minutes: 1,
    summary: "Quatre postes : caméras de l'entrée, capteurs laser, contrôle des accès, réseau. La caméra 6 ne répond plus depuis ce matin." },
  { id: "supervision", title: "Supervision", room: "surveillance", zone: "poste superviseur", category: "Poste superviseur", minutes: 1,
    summary: "D'ici on suit toute la station : la ronde du robot, les alertes, et une assiette de donuts qui ne restera pas pleine longtemps." },
  { id: "baie-de-serveurs", title: "Baie de serveurs", room: "surveillance", zone: "fond de la salle", category: "Équipement", minutes: 1,
    summary: "Ces machines enregistrent toutes les caméras de la station et diffuseront bientôt le labyrinthe." },

  // ---- Salle bonus ----
  { id: "aile-mystere", title: "Aile mystère", room: "bonus", zone: "derrière l'arche verte", category: "En construction", minutes: 1, partial: true,
    summary: "Salle encore en construction. Même Bip, le guide, ne sait pas ce qu'elle contiendra." },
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
  tresor: "rotonde", peinture: "tableau", toile: "tableau", oeuvre: "tableau", jackpot: "casino", jeton: "casino",
  jeu: "casino", camera: "surveillance", ecran: "surveillance", laser: "surveillance", mystere: "bonus", robot: "rouille",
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
