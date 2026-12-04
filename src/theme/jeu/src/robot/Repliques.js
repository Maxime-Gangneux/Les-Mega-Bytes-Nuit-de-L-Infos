/**
 * Les répliques d'humeur de Bip, par salle et par jeu : de l'humour, pas des consignes.
 * Le Guide les dit avec parcimonie (selon le curseur de la mascotte), jamais deux fois de suite.
 * Au casino, il joue les tentateurs… puis se reprend : les jetons sont fictifs et la banque gagne toujours.
 */

/** Répliques de promenade, par identifiant de salle (SceneManager.idSalle). */
export const REPLIQUES_SALLES = {
  musee: [
    "Ce musée a un système de sécurité redoutable : moi. Je suis très fort pour regarder fixement.",
    "En 2026, les gens regardaient leur téléphone quatre heures par jour. Moi, je relis mes fiches vingt-quatre heures sur vingt-quatre.",
    "Ne touche pas aux vitrines ! Bon, il n'y a pas de vitrines. Mais l'intention compte.",
    "Un jour, moi aussi je serai exposé ici. « Robot guide, vers 2046, légèrement bavard. »",
    "Si tu trouves un objet que je n'ai pas présenté, c'est un bug. Ou de l'art conceptuel.",
  ],
  casino: [
    "Psst… tout sur le rouge. Ou le noir. Ou les deux, pour être sûr. Je suis guide, pas mathématicien.",
    "Un vrai joueur mise tout ! Enfin, c'est ce que disent les machines. Elles sont un peu payées pour ça.",
    "Le temps est figé ici : personne ne verra combien tu as perdu. Sauf moi. Je note tout.",
    "Mon antenne capte une série gagnante… Ah non, c'est le néon qui grésille.",
    "Allez, encore une petite partie ! … C'est ce que disent toutes les machines. Méfie-toi de moi aussi.",
    "Statistiquement, la banque gagne toujours. Sentimentalement, tu as le droit d'y croire.",
    "Le vigile est figé depuis des années. C'est le moment ou jamais de tenter le jackpot ! Avec des jetons fictifs, hein.",
  ],
  surveillance: [
    "Souris, tu es filmé ! Par des caméras de 2026, donc en très basse définition.",
    "Toutes ces caméras, et personne pour les regarder… à part moi. Je ne cligne jamais. Enfin, si, toutes les quatre secondes.",
    "Les opérateurs sont partis en pause café en 2026. Ils ne sont jamais revenus.",
    "D'ici, je vois tout : ta position, ton score, et la miette sur ton écran.",
  ],
  bonus: [
    "Une salle bonus ! Je ne sais pas ce qu'il y a dedans. Personne ne me dit jamais rien.",
    "On est hors du plan du musée. Si quelqu'un demande, on n'est jamais venus.",
    "Salle bonus, salle secrète. Je garde le secret. Bip bip, motus.",
  ],
}

/** Répliques des bornes du défi 1 : en s'approchant, puis au bilan quand on se lève. */
export const REPLIQUES_BORNES = {
  "trou-noir": {
    approche: "Black Hole Crash : plus tu attends, plus tu gagnes… jusqu'à ce que le trou noir dise non. Il est très susceptible.",
    gagne: "Encaissé avant l'effondrement ! Des nerfs d'acier, ou un très bon timing.",
    perdu: "Le trou noir a tout avalé. Il a toujours faim, celui-là.",
  },
  "course-agent": {
    approche: "La Course de l'IA ! Mise sur le numéro 3, il a une tête de gagnant. Je n'ai aucune information, il a juste une belle crinière.",
    gagne: "Ton cheval a gagné ! Je savais qu'il avait une tête de gagnant.",
    perdu: "Ton cheval s'est arrêté pour brouter. Ça arrive aux meilleurs.",
  },
  roulette: {
    approche: "La Roulette ! Rouge, noir, ou le zéro que personne n'aime. Moi, je mise toujours sur le zéro, par solidarité.",
    gagne: "La bille t'aime bien ce soir. Profite, elle est capricieuse.",
    perdu: "La bille a choisi la case d'à côté. Elle fait toujours ça.",
  },
  "machine-a-sous": {
    approche: "Musée Jackpot : trois symboles identiques et tu deviens une légende. Deux, et tu deviens… un habitué.",
    gagne: "Les rouleaux ont parlé ! Je vais te demander un autographe.",
    perdu: "Les rouleaux font semblant de ne pas te connaître. Classique.",
  },
}

/** Machines à sous du casino (hors bornes). */
export const REPLIQUES_MACHINES = {
  gain: ["Gagné ! Je le savais. Enfin, je l'espérais très fort.", "Ding ding ! Mes circuits applaudissent."],
  perte: [
    "Perdu ! Mais la prochaine sera… Non, j'ai promis d'arrêter de dire ça.",
    "La machine a dit non. Poliment, mais non.",
    "Encore une ? Allez, c'est pour la science. Et les jetons sont fictifs, ouf.",
  ],
}

/** Tire une réplique sans répéter la précédente de la même liste. */
const dernieres = new WeakMap()
export function tirer(liste) {
  if (!liste?.length) return null
  let i = Math.floor(Math.random() * liste.length)
  if (liste.length > 1 && i === dernieres.get(liste)) i = (i + 1) % liste.length
  dernieres.set(liste, i)
  return liste[i]
}
