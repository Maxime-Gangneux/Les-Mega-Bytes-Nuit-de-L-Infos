// Ce que Bip sait des autres défis du site.
//
// La liste vient du client (registre des défis : nom, description, état actif). Quand un manifeste n'est pas
// encore rempli (« Défi 1 », « Description courte du défi… »), Bip complète avec ce qu'on sait de ce défi
// et de son lien avec le jeu 3D, au lieu de réciter un texte d'exemple.
// Aucun import des autres défis : seulement du texte (règle « un défi n'importe jamais un autre défi »).
import type { DefiResume } from "./dto"

const CONNUS: Record<string, { nom: string; description: string; dansLeJeu?: string }> = {
  "defi-1": {
    nom: "Casino",
    description:
      "Quatre jeux de casino avec un solde commun de jetons fictifs : Black Hole Crash (encaisser avant l'effondrement du trou noir), Course de l'IA (deviner le cheval vainqueur), Roulette, Musée Jackpot (machine à sous).",
    dansLeJeu: "jouables sur les quatre bornes au centre du Casino Chronos (s'installer avec E)",
  },
  "defi-2": {
    nom: "Laser Game",
    description: "Explorer un labyrinthe obscur, trouver la sortie et découvrir les portes mystérieuses.",
    dansLeJeu: "la partie s'affichera sur le mur d'écrans de la salle de surveillance",
  },
  "defi-3": {
    nom: "Bip, copilote IA",
    description: "Moi ! La discussion avec Bip : visites, réponses sur les œuvres, téléportation et guidage dans le jeu.",
  },
  "defi-4": {
    nom: "Bip, la mascotte",
    description: "Moi aussi, en compagnon d'interface sur toutes les pages : je montre les éléments et je me tais sur demande.",
  },
}

const PROVISOIRE = /^description courte|^à compléter|^$/i

/** Remplace les textes d'exemple par ce que Bip sait du défi, et ajoute son lien avec le jeu. */
export function completerDefi(d: DefiResume): DefiResume {
  const connu = CONNUS[d.id]
  if (!connu) return PROVISOIRE.test(d.description) ? { ...d, description: "Pas encore décrit par son équipe." } : d
  const nom = /^d[ée]fi \d$/i.test(d.nom) ? connu.nom : d.nom
  const description = PROVISOIRE.test(d.description) ? connu.description : d.description
  return { ...d, nom, description: connu.dansLeJeu ? `${description} Dans le jeu 3D : ${connu.dansLeJeu}.` : description }
}
