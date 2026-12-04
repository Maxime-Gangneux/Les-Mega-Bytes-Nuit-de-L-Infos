/** Noms provisoires des niveaux : les salles du musée (2006-2046). */
export const SALLES_MUSEE = [
  { nom: "Les premières lueurs", periode: "2006 – 2014", teinte: 190 },
  { nom: "L'œil grand ouvert", periode: "2015 – 2022", teinte: 262 },
  { nom: "Les mains jointes", periode: "2023 – 2030", teinte: 150 },
  { nom: "La fabrique des rêves", periode: "2031 – 2038", teinte: 315 },
  { nom: "Face au Grand Oubli", periode: "2039 – 2046", teinte: 22 },
];
export const salleDuNiveau = (niveau: number) => SALLES_MUSEE[(niveau - 1) % SALLES_MUSEE.length];
