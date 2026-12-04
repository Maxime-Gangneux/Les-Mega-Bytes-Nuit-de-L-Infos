export type EffetInterdit = "pluie" | "toux" | "tresor" | "chats" | "envers" | "penche" | "disco" | "sieste"

export type Evenement = { id: EffetInterdit; nom: string; message: string; chance: number; gain: number }

export const PRIX_INTERDIT = 5

/** Table affichée au joueur. Chances en %, total 100. Gain moyen : 4,75 = 0,95 × 5. */
export const EVENEMENTS: Evenement[] = [
  { id: "pluie", nom: "Pluie de jetons", message: "Le plafond fuit. Des jetons !", chance: 10, gain: 15 },
  { id: "toux", nom: "La machine tousse", message: "Kof, kof… elle recrache des jetons.", chance: 20, gain: 8 },
  { id: "tresor", nom: "Trésor sous le coussin", message: "Un vieux magot oublié !", chance: 5, gain: 33 },
  { id: "chats", nom: "Invasion féline", message: "Tous les trésors sont devenus des chats.", chance: 15, gain: 0 },
  { id: "envers", nom: "Monde à l'envers", message: "La machine fait le poirier.", chance: 15, gain: 0 },
  { id: "penche", nom: "Le sol penche", message: "Qui a bougé le musée ?", chance: 15, gain: 0 },
  { id: "disco", nom: "Minute disco", message: "Personne n'avait demandé ça.", chance: 10, gain: 0 },
  { id: "sieste", nom: "Sieste", message: "Zzz… revenez plus tard.", chance: 10, gain: 0 },
]
