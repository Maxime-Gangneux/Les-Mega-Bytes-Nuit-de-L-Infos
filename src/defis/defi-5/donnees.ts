/** Contenu de la page GreenSkill. Les chiffres viennent de RAPPORT-PROJET-NATIONAL.md (mesurés le 04/12/2026). */

export const DEPOT = "https://github.com/Maxime-Gangneux/Les-Mega-Bytes-Nuit-de-L-Infos"

export const SKILLS = [
  {
    nom: "greenskill-analyser",
    commande: "/greenskill-analyser",
    role: "Diagnostic : détecte les structures qui surconsomment (CPU, mémoire, E/S, réseau, base de données, GPU), les classe par impact réel et estime le retour sur investissement, sans toucher au code.",
    contenu: "Scanner statique de ~70 motifs en 10 langages, fiches de règles par langage, outils de mesure et de bilan, exemples et autotest.",
    fichier: "/defi-5/greenskill-analyser.skill",
    taille: "61 Ko",
  },
  {
    nom: "greenskill-corriger",
    commande: "/greenskill-corriger",
    role: "Correction : applique les correctifs sans changer le comportement, vérifie, mesure le gain avant/après et le compare au coût en tokens.",
    contenu: "Méthode de correction priorisée (fort gain et faible risque d'abord). S'appuie sur les outils de greenskill-analyser : installer les deux.",
    fichier: "/defi-5/greenskill-corriger.skill",
    taille: "2 Ko",
  },
] as const

export const DECLENCHEURS = [
  "« Réduis la consommation de src/lib/export.ts »",
  "« Rends ce code plus sobre »",
  "« Trouve ce qui consomme dans ce dossier »",
  "/greenskill-analyser src/",
] as const

export const ETAPES = [
  { titre: "Cadrer", texte: "Périmètre, langage et surtout contexte d'exécution : le même défaut est critique dans une boucle de rendu et négligeable dans un script mensuel." },
  { titre: "Pré-filtrer", texte: "Le scanner Python repère les motifs connus et sait s'ils sont dans une boucle ou une boucle de rendu. Zéro token d'IA." },
  { titre: "Qualifier", texte: "L'IA ne lit que ±15 lignes autour de chaque constat et écarte les faux positifs." },
  { titre: "Prioriser", texte: "Impact = coût unitaire × fréquence × volume, et estimation du retour sur investissement avant de corriger." },
  { titre: "Corriger", texte: "Comportement identique, diff minimal, aucune dépendance ajoutée, qualité perçue préservée." },
  { titre: "Mesurer", texte: "Temps, CPU, mémoire et énergie avant/après (RAPL si disponible, sinon estimation)." },
  { titre: "Bilan", texte: "Coût de l'analyse en tokens, en dollars et en Wh, comparé au gain : seuil de rentabilité." },
] as const

export const SCAN = [
  { valeur: "315", libelle: "fichiers analysés" },
  { valeur: "39 762", libelle: "lignes de code" },
  { valeur: "47", libelle: "constats, dont 10 hauts" },
  { valeur: "3,6 %", libelle: "du code relu par l'IA" },
] as const

export const QUALIFICATION = [
  { constat: "Croupier IA de la roulette : recherche linéaire dans 250 000 tours simulés", verdict: "Corrigé", detail: "Chemin chaud, sur le fil principal du navigateur." },
  { constat: "Bornes, coffre, distributeur : un Vector3 alloué à chaque image", verdict: "Non corrigé", detail: "Gain négligeable ; imposerait de recompiler le bundle 3D partagé." },
  { constat: "Sons et modèles 3D : fetch ou await dans une boucle", verdict: "Faux positif", detail: "Chargement unique et parallèle, ou séquentiel exprès pour ménager le réseau." },
  { constat: "28 recherches linéaires, 3 JSON.parse en boucle", verdict: "Faux positif", detail: "Collections de moins de 40 éléments, ou lecture d'un flux NDJSON." },
] as const

export const MESURES = [
  { mesure: "Temps d'une analyse", avant: "11,45 ms", apres: "1,59 ms", gain: "−86 %" },
  { mesure: "CPU (processus complet)", avant: "315,5 ms", apres: "91,7 ms", gain: "−71 %" },
  { mesure: "Mémoire max", avant: "67,0 Mo", apres: "60,2 Mo", gain: "−10 %" },
  { mesure: "Énergie (estimée)", avant: "3,155 J", apres: "0,917 J", gain: "−71 %" },
] as const

/**
 * Deuxième projet open source : eShopOnWeb (Microsoft, C# / ASP.NET Core 8).
 * Chiffres de .claude/skills/greenskill-analyser/evaluations/eshoponweb/RAPPORT.md (benchmark reproductible fourni).
 */
export const OSS = {
  nom: "eShopOnWeb",
  projet: "https://github.com/dotnet-architecture/eShopOnWeb",
  description: "L'application de référence de Microsoft pour ASP.NET Core (EF Core, Blazor, API), commit 4da8212.",
  scan: [
    { valeur: "10 047", libelle: "lignes de C# analysées" },
    { valeur: "−96 %", libelle: "de code à relire grâce au pré-filtre" },
    { valeur: "7 / 7", libelle: "vrais positifs après affinage des règles" },
    { valeur: "74 / 74", libelle: "tests verts après correctifs" },
  ],
  mesures: [
    { mesure: "Connexions TCP pour 500 vérifications de santé", avant: "500", apres: "5", gain: "−99 %" },
    { mesure: "CPU (500 vérifications)", avant: "435,8 ms", apres: "282,5 ms", gain: "−35 %" },
    { mesure: "Association marque/type, 1 000 articles", avant: "1 217 µs", apres: "44 µs", gain: "×28" },
  ],
} as const
