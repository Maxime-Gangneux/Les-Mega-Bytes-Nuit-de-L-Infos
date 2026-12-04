/** Toutes les constantes de gameplay et d'équilibrage du Laser Game. */
export const CONFIG_JEU = {
  /** Pas de temps fixe de la simulation (60 pas par seconde). */
  pas: 1 / 60,
  tailleCase: 28,
  /** Taille de la grille au niveau 1 (nombres impairs) et agrandissement. */
  largeur: 25,
  hauteur: 19,
  agrandissement: 4,
  largeurMax: 41,
  hauteurMax: 31,

  vitesseJoueur: 130,
  rayonJoueur: 8,
  dureeDecompte: 3,

  /** Une salle pour N cellules du labyrinthe, espacées d'au moins N cases. */
  cellulesParSalle: 18,
  distanceMinSalles: 5,
  delaiChoixPorte: 15,

  proportionFragiles: 0.15,
  fauxFragilesMin: 2,
  fauxFragilesMax: 3,
  /** Démolition : tirs nécessaires, temps perdu et points gagnés par type de mur. */
  murs: {
    normal: { resistance: 2, temps: 2, points: 12 },
    fragile: { resistance: 1, temps: 1, points: 8 },
    piege: { resistance: 1, temps: 4, points: -15 },
    tresor: { resistance: 2, temps: 2, points: 60 },
    bordure: { resistance: 5, temps: 6, points: 20 },
  },
  proportionTresors: 0.05,
  /** Faux murs fragiles : indestructibles, tirer dessus fait perdre du temps. */
  indestructibles: { nombre: 4, temps: 2, points: -3, etourdissement: 0.8 },
  etourdissementPiege: 0.8,
  demolition: { fenetre: 4, parPalier: 3, multiplicateurMax: 5, surcharge: 8, dureeSurcharge: 8, tempsTresor: 10, pointsTresor: 150 },
  radarSonore: { portee: 300 },
  /** Événements qui frappent le labyrinthe. */
  monde: { premier: 15, intervalle: 30, alerte: 2.5 },
  porteeLaser: 700,

  /** Vision de base élargie (simplification) : cône plus ouvert, plus long, halo autour du joueur plus grand. */
  lampe: { angle: Math.PI / 2.4, portee: 320, rayons: 130, halo: 64 },

  points: {
    sortieParNiveau: 200,
    parSecondeRestante: 10,
    bonusNiveau: 100,
    botTouche: 25,
    joueurTouche: -10,
  },
  fenetreCombo: 30,
  multiplicateursCombo: [1, 1.2, 1.5, 2],

  effets: { dureeMax: 30, maxSimultanes: 4 },
  emplacementsAccessoires: 2,
  /** Surchauffe : déclenchée tous les N orbes enchaînés. */
  surchauffe: { serie: 12, duree: 8, vitesse: 1.35, bot: 50, ombre: 150 },
  camera: { largeur: 840, hauteur: 560, zoom: 1.45 },

  /** Objectif : réunir les fragments pour ouvrir la sortie. */
  fragments: { requis: 3, points: 50, temps: 10 },
  /** Orbes à enchaîner : la série fait monter le multiplicateur. */
  orbes: { proportion: 0.4, points: 5, fenetre: 3, parPalier: 4, multiplicateurMax: 5 },
  /** L'Oubli : un chasseur qui traque le joueur. */
  ombre: { delai: 35, vitesse: 50, parNiveau: 5, perteTemps: 10, points: -20, gel: 3.5, repit: 10 },
  /** Mode classique : sortir de ce niveau = victoire. */
  victoire: { niveau: 5, points: 2000, tempsParNiveau: 60 },

  bots: { vitesse: 58, vitesseChasse: 84, portee: 230, preavis: 0.9, recharge: 2.4, etourdissement: 0.8, maximum: 6, repit: 5, memoire: 6, ouie: 230, reapparition: 9 },

  modes: {
    classique: { duree: 300, niveauxEnchaines: true, premierNiveauBots: 1, toutMystere: false },
    sprint: { duree: 300, niveauxEnchaines: false, premierNiveauBots: 1, toutMystere: false },
    chaos: { duree: 240, niveauxEnchaines: true, premierNiveauBots: 1, toutMystere: true },
    survie: { duree: 90, niveauxEnchaines: true, premierNiveauBots: 1, toutMystere: false },
  },
  survie: { tempsParPorte: 12, tempsParNiveau: 30 },
} as const;
