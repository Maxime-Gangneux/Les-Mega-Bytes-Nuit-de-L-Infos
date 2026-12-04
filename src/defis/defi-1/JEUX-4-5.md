# JEUX-4-5.md — Jeu 4 (Roulette) et Jeu 5 (Machine à sous)

Document d'alignement entre les deux développeurs et leurs deux instances de Claude Code. **Aucun code n'est écrit tant que les fiches ne sont pas validées** (règle de `DEFI1.md` §4). Tout ce qui est chiffré est un **point de départ**, à ajuster en testant.

**Sommaire** : 1. Qui fait quoi · 2. Règles communes · 3. Jeu 4 : Roulette · 4. Jeu 5 : Machine à sous · 5. Points à trancher ensemble · 6. Suivi

Ce fichier complète [`DEFI1.md`](./DEFI1.md) (qui reste la référence) et n'en change aucune règle, sauf celles listées en 2.4. Les jeux 1 et 3 existent déjà : voir `jeu1_black_hole/` et `jeu3_course_ia/NOTES.md`.

---

## 1. Qui fait quoi

| Jeu | Identifiant | Dossier | Assets | Développeur |
|---|---|---|---|---|
| 4 : Roulette | `roulette` | `src/defis/defi-1/jeu4_roulette/` | `public/defi-1/jeu4-roulette/` | Dev du jeu 1 (toi) |
| 5 : Machine à sous | `machine-a-sous` | `src/defis/defi-1/jeu5_machine_a_sous/` | `public/defi-1/jeu5-machine-a-sous/` | Dev du jeu 3 (ton pote) |

- Chacun ne touche **que son dossier**. Jamais d'import d'un jeu vers un autre. Si deux jeux ont besoin de la même chose, ça monte dans `src/defis/defi-1/components/` (comme `jeton.tsx`, `jetons-jetes.tsx`, `pile.ts`), en prévenant l'autre.
- `page.tsx` (page de démonstration) est partagé : chacun n'y ajoute que **son bloc** (un import + un `<div>`), et on se prévient avant de pousser.
- Git : gestion manuelle par les humains (GitHub Desktop), jamais par Claude.

---

## 2. Règles communes

### 2.1 Reprises de `DEFI1.md` (rappel, non négociables)

| Sujet | Règle |
|---|---|
| Jetons | Entiers fictifs, **aucun argent réel**. Solde de départ 1000, mise min 10, recharge gratuite de 500 sous 10 jetons. |
| Retour théorique | `RETOUR = 0,95` annoncé dans les règles. Gain versé `Math.floor(mise × cote)`, mise comprise ; `variationJetons = gain − mise`. |
| Aléa | Générateur à graine (`lib/aleatoire.ts`, type `Alea`), graine de chaque manche tirée par `crypto.getRandomValues`. |
| Tirage | Fait dans la **logique** (`lib/`) **avant** l'animation, qui ne fait que l'illustrer. |
| Crédit | Mise débitée au lancement, gain crédité **une seule fois** (double clic, double montage). |
| Démontage | Manche en cours enregistrée et réglée au montage suivant ; minuteries, écouteurs, sons et ressources 3D libérés. |
| Contrat musée | Composant client, export nommé, **aucune prop obligatoire**, remplit son conteneur (`w-full h-full`), pas de `fixed`, pas d'écoute clavier sur `window`, plusieurs montages possibles. |
| Props | `JeuProps` : `className`, `onPartieTerminee`, `onQuitter`. |
| IA | Algorithme **local**, sans modèle externe ni clé (E4). Adaptatif, calculé, **visible** et **honnête** (ne triche jamais, ne prétend pas être un LLM). |
| Accessibilité | Clavier complet, `aria-live` pour les résultats, rien par la couleur seule, `prefers-reduced-motion`, **aucun clignotement > 3 par seconde**, utilisable dès 360 px. |
| Logique | Fonctions pures dans `lib/`, aléa injectable, vérifiée contre un grand nombre de manches simulées. |

### 2.2 Ce que les deux jeux partagent déjà (à réutiliser, pas à recréer)

- **Solde** : `localStorage["ndi:defi-1:jetons"]` (entier) + événement `ndi:defi-1:change` après chaque écriture. Écoute aussi l'événement `storage`.
- **Jeton de casino** : `components/jeton.tsx` (`Jeton`, `PileJetons`), valeurs 10 / 50 / 100 / 500.
- **Jetons jetés** : `components/jetons-jetes.tsx` (`JetonsJetes`) : animation en arc vers une cible.
- **Décomposition d'un montant en jetons** : `components/pile.ts` (`composerPile`).
- **Barre de solde** de la page : `components/barre-casino.tsx`.
- **Sons de jetons** (Kenney, CC0) : `chip-lay`, `chips-stack`, `chips-handle`, `chips-collide`, `piece-N`, `victoire`. À **copier** dans `public/defi-1/<jeu>/` de chaque jeu (pas de référence croisée entre dossiers de jeux), avec la licence.
- **3D** : `three` et `@react-three/fiber` sont déjà dans `package.json` (accord d'équipe pour le jeu 3). **Aucune nouvelle dépendance** sans accord de tout le monde.

### 2.3 Gabarit commun (pour que les jeux se ressemblent)

- En-tête : titre en `font-heading font-black uppercase italic` doré, comme « Course de l'IA » et « Black Hole Crash ».
- Mise : on **glisse ou clique des jetons** (jamais un champ de saisie comme seul moyen), les jetons sont **jetés** vers la cible au lancement, le gain fait **jaillir des jetons**.
- Résultat : texte « GAGNÉ +N » / « PERDU −N » **plus** une phrase qui explique (pas seulement des couleurs).
- Rejouer en **un clic** (ou Entrée) avec la même mise.
- Règles visibles avant la première mise, historique des dernières manches.
- Palette : fond sombre, or `amber-300/400`, texte blanc ; couleurs propres au jeu dans le composant, **jamais dans `globals.css`**.

### 2.4 Décisions récentes qui s'écartent de `DEFI1.md`

| Décision | Origine |
|---|---|
| Sons **toujours actifs, sans bouton pour les couper** ; ils démarrent au premier clic ou à la première touche dans le jeu (contrainte des navigateurs). Déroge à §11. | Demande des deux développeurs |
| Les jeux 4 et 5 suivent la même règle. | À confirmer (voir 5) |

### 2.5 Ce que nous ne faisons pas

Le musée (décor, salles, navigation), l'intégration dans le musée (faite par l'équipe musée), les autres défis, le header et le footer.

---

## 3. Jeu 4 : Roulette (`roulette`)

### 3.1 En une phrase

Une **roulette américaine 3D** (38 cases classiques), avec un **tapis 3D** sur lequel on clique ou glisse ses jetons, une bille qui se comporte « pour de vrai », le **jeton jeté sur la roue** (il retombe au hasard et cache une alvéole) et un **croupier-statisticien** qui explique honnêtement les probabilités. Comme le trou noir : **fond transparent, seulement la roue, la bille, le tapis et les jetons, aucun décor**.

### 3.2 Ce que le visiteur y gagne (E2) et lien avec le musée (E1)

- **Probabilités** : comprendre que chaque tour est indépendant, que 0 et 00 donnent l'avantage à la banque, et ce que valent vraiment ses mises sur 50 ou 100 tours.
- **Musée** : décision du 04/12 : numéros classiques, pas d'œuvres sur les cases. **Risque** : le lien avec le contenu du musée (E1) est faible. Atténuation possible plus tard, sans changer les règles : l'équipe musée habille la roue dans sa scène.

### 3.3 Déroulement d'une manche

1. Le joueur **clique ou glisse des jetons** sur le **tapis 3D** : plusieurs mises sur plusieurs emplacements en même temps.
2. Il peut ouvrir le **simulateur d'avenir** (3.7) pour voir ce que donnerait sa grille de mises sur 50 tours.
3. Il lance (« Tourner » ou Espace). Les jetons sont **jetés** sur le tapis, la mise totale est débitée, les mises sont figées.
4. Le tirage est fait dans `lib/` (une case parmi 38). La bille est **lancée dans la cuvette** : la 3D joue une trajectoire précalculée qui finit sur la case tirée (≈ 8 s), avec caméra qui suit la bille puis **ralenti** sur les dernières cases.
5. Résultat : la case s'illumine, les mises gagnantes sont payées (jetons qui jaillissent), les mises perdantes sont ramassées.
6. « Même mise » / « Doubler » / « Vider » pour la manche suivante.

### 3.4 Règles, cotes et mathématiques

Roue **américaine** : 38 cases (1 à 36, 0 et 00). Le retour théorique vaut **36/38 = 0,947 ≈ 0,95**, ce qui colle à `RETOUR`.

| Mise | Cases couvertes | Probabilité | Cote (gain total, mise comprise) |
|---|---|---|---|
| Plein | 1 | 2,63 % | ×36 |
| Cheval | 2 | 5,26 % | ×18 |
| Transversale | 3 | 7,89 % | ×12 |
| Carré | 4 | 10,5 % | ×9 |
| Sixain | 6 | 15,8 % | ×6 |
| Douzaine ou colonne | 12 | 31,6 % | ×3 |
| Simple chance (rouge/noir, pair/impair, manque/passe) | 18 | 47,4 % | ×2 |

- Le 0 et le 00 perdent toutes les chances simples, douzaines et colonnes (pas de « prison »).
- La « ligne de 5 numéros » (0-00-1-2-3) n'existe pas ici : elle a un moins bon retour que les autres mises.
- Le gain d'une manche est la **somme** des gains de toutes les mises ; la variation est `gains − somme des mises`.
- Mise minimale **par emplacement** : 10 ; mise totale maximale : le solde ; au plus 60 jetons posés en tout.
- **Vérification à faire** : simuler ≥ 1 million de tours et comparer les fréquences et le retour de chaque type de mise aux valeurs du tableau.

### 3.5 Fonctionnalités « cool »

Marquées **[Essentiel]** (indispensable pour valider le jeu) ou **[Bonus]** (si le temps le permet).

| Fonctionnalité | Détail | Priorité |
|---|---|---|
| **Bille physique 3D** | Cuvette, séparateurs, rebonds sur les cases, ralenti final, caméra qui suit. La trajectoire est **calculée après le tirage** pour atterrir sur la bonne case : c'est de l'illustration, pas de la physique qui décide. | Essentiel |
| **Tapis 3D cliquable** | Le tapis est dans la scène 3D. On **clique** un emplacement pour y poser le jeton sélectionné, ou on **glisse** un jeton depuis le plateau de jetons jusqu'à l'emplacement visé (sélection par lancer de rayon). Survol : l'emplacement et les cases couvertes s'allument, avec leur cote. | Essentiel |
| **Gestion des mises** | Annuler la dernière, « même mise », « doubler », « vider », retirer un jeton en cliquant dessus. Boutons HTML équivalents. | Essentiel |
| **Jeton jeté sur la roue** | Voir 3.8. Le jeton retombe au hasard sur une alvéole, la bille ne peut plus y tomber. | Essentiel (décidé) |
| **Croupier-statisticien (IA)** | Voir 3.6. | Essentiel |
| **Simulateur d'avenir (IA)** | Voir 3.7. | Essentiel |
| **Taper la roulette** | Voir 3.8b. Pendant que la bille tourne vite, un bouton la relance en sens inverse et plus fort (3 tapes max). | Essentiel (décidé) |
| **Sons** | Roue qui tourne, bille qui cliquette de plus en plus lentement, jetons (sons communs Kenney), annonce du numéro. Montée de tension avec le ralenti. | Essentiel |
| **Bille qui hésite** | Sur les deux dernières cases, la bille semble hésiter. **Purement visuel** (le tirage est déjà fait), annoncé dans les règles. | Bonus |
| **Série et records** | Série de gains, plus gros gain, numéro le plus sorti : décoratifs. | Bonus |

**Retirés (décisions du 04/12)** : œuvres du musée sur les cases et fiches d'œuvre, duel contre l'IA joueuse, pari culture.

### 3.6 Comportement intelligent n°1 : le croupier-statisticien

Un algorithme **local** qui lit l'historique du joueur (≈ 50 derniers tours, stocké dans `localStorage` sous `ndi:defi-1:roulette`) et le commente avec les **vraies** probabilités :

- Détecte les **biais courants** : « le joueur mise sur le numéro qui n'est pas sorti depuis longtemps » (erreur du joueur), **martingale** (doublement après chaque perte), **poursuite des pertes** (mises qui montent après une perte).
- Pour chacun, explique ce qui se passe réellement : « chaque tour est indépendant : le numéro 17 a 2,6 % de chances, comme avant. »
- Affiche les **numéros chauds et froids** avec la mention « le hasard n'a pas de mémoire ».
- Donne l'**espérance** de la grille de mises actuelle (toujours ≈ −5 % de la mise).
- **Ne prédit jamais** la case suivante, ne triche jamais, n'utilise pas la mise en cours pour influencer le tirage.

### 3.7 Comportement intelligent n°2 : le simulateur d'avenir

Avant de tourner, un bouton « Et sur 50 tours ? » lance une **simulation de Monte-Carlo** de la grille de mises actuelle :

- 5000 sessions de 50 tours, tirées avec des graines différentes de celle de la vraie manche, **dans un Web Worker** (état de chargement affiché).
- Résultats : solde médian, probabilité d'être en gain après 50 tours, pire cas à 5 %, meilleur cas à 5 %, et petit histogramme **avec équivalent texte** (HTML ou SVG).
- Message clair : « probabilités estimées par simulation ».
- Même règle que le jeu 3 : le simulateur utilise **exactement les mêmes cotes et le même tirage** que la vraie roulette.

### 3.8 Jeton jeté sur la roue (idée du développeur, remplace le mode Éclair)

Le mode Éclair a été **retiré le 04/12** : ses numéros chanceux, annoncés avant les mises, donnaient une espérance d'environ 2,9 par jeton misé, soit un exploit.

**Principe.** Avant de tourner, le joueur peut **armer un jeton** (bouton « Jeter un jeton sur la roue », valeur du jeton choisi). Au clic sur « Tourner », les mises sont verrouillées, puis le jeton est **lancé sur la roue** : il vole en arc, rebondit et se pose sur une alvéole **tirée au hasard**, que le joueur **ne choisit pas**. La bille **ne peut plus y tomber**, puis elle part.

**Règles et mathématiques**
- **Un seul jeton par tour**, de n'importe quelle valeur (10, 50, 100, 500), **perdu après le tour** (débité avec les mises).
- L'alvéole est tirée **après** le verrouillage des mises, uniformément parmi les 38. Le tirage de la bille se fait ensuite sur les **37 cases restantes**.
- **Effet moyen nul** : en moyenne sur l'alvéole tirée, la probabilité de gagner de chaque mise est inchangée. Le retour reste **0,947**, moins le jeton. Le jeton ne sert donc pas à gagner de l'argent : il ajoute de la **variance** et du suspense (il peut bloquer l'un de vos numéros, ou en libérer d'autres).
- **Aucun exploit possible** : le joueur ne peut ni choisir l'alvéole ni la connaître avant de verrouiller ses mises. (Une version où l'on choisissait l'alvéole a été écartée : elle donnait jusqu'à 0,973 de retour.)
- Quand l'alvéole est bloquée, les probabilités affichées se mettent à jour (37 cases, un plein à 2,70 %).
- **Vérifié** (simulation de 2 millions de tours, un jeton jeté à chaque tour) : retour moyen 0,947 pour chaque type de mise ; alvéole bloquée uniforme ; et, pour 5 000 grilles de mises aléatoires, l'espérance moyenne avec jeton aléatoire égale celle sans jeton (écart de l'ordre de 10⁻¹³).

**Comportement intelligent lié** (croupier) : il explique honnêtement que le jeton ne change pas les chances en moyenne, ne coûte que sa valeur et ajoute de la variance.

**Visuel et accessibilité.** Le jeton 3D vole en arc depuis l'avant de la scène, rebondit puis reste posé dans l'alvéole et tourne avec la roue, jusqu'à la fin du tour. Avec « réduire les animations » : vol court, sans rebond. Équivalent accessible : section « Jeter un jeton sur la roue » de la liste des mises ; l'alvéole tirée est annoncée au lecteur d'écran.

### 3.8b Taper la roulette (idée du développeur)

- Pendant le tour, le bouton principal devient **« Taper la roulette (3) »** (ou Espace). Un coup **relance la bille depuis sa position actuelle, dans l'autre sens et un peu plus fort** (plus de tours de piste à chaque tape), avec un son de coup sec et de souffle.
- **Limites** : 3 tapes par tour, et **seulement pendant les 45 % du début du tour** (la bille tourne encore vite sur la piste). Ensuite le bouton affiche « La bille est trop lente » ; quand la bille est arrêtée, plus rien n'est possible.
- **Équité** : chaque tape **tire à nouveau le résultat** (uniforme, jamais sur l'alvéole bloquée) et lance une nouvelle trajectoire qui finit sur la nouvelle case. Les mises sont verrouillées et, pendant la fenêtre de tape, la position de la bille ne laisse pas deviner où elle finira (le nombre de tours est aléatoire), donc **taper ne change pas les chances** : c'est de l'agency et de la tension, pas un avantage. Les règles le disent. *(Un programme qui mesurerait la vitesse de la bille pourrait la décoder : le jeu est entièrement côté client, donc trichable, ce que `DEFI1.md` §4.1 accepte pour des jetons fictifs.)*
- **Vérifié** (12 000 reprises simulées) : la bille et la roue restent continues au moment de la tape (position, rayon, vitesse de la roue), le sens relatif s'inverse à chaque fois, la bille atterrit toujours exactement dans la nouvelle case.

### 3.9 3D et visuel

- **Un seul canvas** (R3F), chargé à la demande (`next/dynamic`, `ssr: false`), boucle en pause hors écran, géométries et textures libérées au démontage.
- **Fond transparent, aucun décor** (comme le trou noir) : seuls la roue, la bille, le tapis, les jetons et la lueur du mode Éclair sont dessinés, pour s'intégrer dans la scène 3D de l'équipe musée.
- Roue : bois et laiton générés par le code (matériaux, pas de gros modèle), cuvette, séparateurs, 38 cases numérotées lisibles de loin ; rouge/noir/vert **avec un symbole** en plus de la couleur.
- **Tapis 3D** : un plan par emplacement de mise (38 pleins + chevaux, transversales, carrés, sixains, douzaines, colonnes, simples chances), sélectionnés par lancer de rayon ; clic **et** glisser-déposer des jetons. C'est la partie la plus délicate (précision au toucher, petits emplacements) : prévoir zones de clic agrandies et un zoom de la caméra sur le tapis pendant la mise.
- **Équivalent accessible obligatoire** (`DEFI1.md` §8, §11) : un panneau HTML « Liste des mises » (choisir le type de mise et la valeur, ajouter, retirer), jouable au clavier et au lecteur d'écran, qui reste synchronisé avec le tapis 3D.
- Caméra stable en vue de dessus inclinée, qui se rapproche pendant le ralenti.
- Modèles ou textures éventuels : CC0 uniquement, dans `public/defi-1/jeu4-roulette/`, avec un `CREDITS.md`.
- **Repli sans WebGL** : roue en 2D (SVG ou canvas) jouable, même logique.

### 3.10 Données nécessaires

`data/roue.ts` (ordre américain des 38 cases, couleurs, symboles) · `data/reglages.ts` (bornes de mise) · sons copiés depuis le pack Kenney.

### 3.11 Arborescence prévue

```
jeu4_roulette/
├── roulette.tsx                 # composant exporté (JeuProps)
├── types.ts
├── NOTES.md                     # fiche finale (remplace cette section une fois validée)
├── data/            roue.ts · reglages.ts
├── lib/             aleatoire.ts · emplacements.ts · mises.ts · roulette.ts · blocage.ts · simulation.ts
│                    croupier.ts (IA n°1) · futur.ts + futur.worker.ts (IA n°2) · stockage.ts · sons.ts
├── hooks/           (état de la manche, worker, environnement)
└── components/      scene/ (roue, bille, tapis 3D, jetons, caméra) · liste-mises.tsx (équivalent accessible) · croupier.tsx · futur.tsx · resultat.tsx
```

### 3.12 Décisions prises (jeu 4)

| # | Question | Décision (04/12) |
|---|---|---|
| 1 | Roue | **Américaine**, 38 cases (retour 0,947) |
| 2 | Mode Éclair | **Retiré** (exploit) et **remplacé par le jeton jeté sur la roue** (3.8) |
| 3 | Types de mises | **Tous** (plein, cheval, transversale, carré, sixain, douzaine/colonne, simple chance) |
| 4 | 0 et 00 | Perdent toutes les mises extérieures, sans « prison » |
| 5 | Identité des cases | **Numéros classiques** (ni œuvres ni pigments) |
| 6 | Périmètre visuel | **Seulement** le visuel 3D et la mécanique, fond transparent, aucun décor |
| 7 | Duel contre l'IA joueuse | **Non** |
| 8 | Pari culture | **Non** |
| 9 | Tapis | **3D**, clic et glisser-déposer ; équivalent HTML accessible conservé |

### 3.13 Points mineurs (validés le 04/12)

1. « Bille qui hésite » et « série et records » : en bonus, à faire en dernier.
2. Son de roue : silence jusqu'au lancement, la roue démarre avec la manche.
3. Mise minimale 10 par emplacement, 60 jetons posés au maximum.

---

## 4. Jeu 5 : Machine à sous (`machine-a-sous`)

> CGI prévient : « une machine à sous dans un coin du site ne suffit pas ». Cette machine doit donc avoir une **vraie mécanique en plus** (le conseiller de volatilité, la table d'événements « wtf ») et un **lien fort avec le musée**.

### 4.1 En une phrase

Une **machine à sous 3D** dont les rouleaux sont des tableaux, qui a un caractère, qui fait des choses étranges (« wtf » assumé), et qui t'explique honnêtement ce que valent ses probabilités.

### 4.2 Ce que le visiteur y gagne (E2) et lien avec le musée (E1)

- **Volatilité** : comprendre la différence entre une machine qui paie souvent peu et une qui paie rarement beaucoup, **à retour égal** (0,95).
- **Musée** : les symboles sont des œuvres ; chaque combinaison gagnante affiche la fiche de l'œuvre. Le gros lot est une œuvre emblématique.

### 4.3 Déroulement d'un tour

1. Le joueur choisit son **profil de volatilité** (calme, normale, explosive) en s'aidant du conseiller (4.6), et glisse ses jetons.
2. Il tire le **levier** (clic ou glisser, ou bouton, ou Espace). La mise est débitée, les jetons sont **jetés** dans la fente.
3. Le résultat est tiré dans `lib/`, puis les **3 rouleaux** s'arrêtent l'un après l'autre (≈ 3 s), avec un léger suspense sur le dernier.
4. Gain : jetons qui jaillissent, fiche de l'œuvre, commentaire de la machine.
5. « Même mise » / Entrée pour relancer.

### 4.4 Règles, symboles et chiffres de départ

**Structure** : 3 rouleaux, 1 ligne gagnante (la ligne centrale visible, les deux autres lignes sont décoratives). Chaque rouleau a la même bande de **20 positions** (profil « normale »).

| Symbole | Rôle | Positions par rouleau |
|---|---|---|
| A : œuvre emblématique | Gros lot | 1 |
| B | Rare | 2 |
| C | | 3 |
| D | | 4 |
| E | Commun | 6 |
| W : joker | Remplace tout sauf la case vide | 1 |
| X : case vide | Bloque le gain | 3 |

**Gains** (cote, mise comprise), le joker W remplace n'importe quel symbole sauf X :

| Combinaison | Cote profil « normale » |
|---|---|
| A A A (ou W W W) | ×100 |
| B B B | ×40 |
| C C C | ×16 |
| D D D | ×8 |
| E E E | ×4 |
| deux symboles identiques à gauche (rouleaux 1 et 2), 3ᵉ différent | A ×6 · B ×3 · C ×2 · D ×1,5 · E ×1 |

**Chiffres obtenus par énumération exacte** des 20³ = 8000 combinaisons : retour **0,948**, 24,7 % des tours paient quelque chose, dont environ 17 % avec un gain net. Le jackpot (×100) tombe **1 fois sur 1000**.

- Retour théorique **exact** (pas estimé) : c'est un avantage de la machine, on l'affiche tel quel : « retour calculé : 94,8 % ».
- Les profils « calme » et « explosive » ont **d'autres bandes et d'autres gains, calibrés pour le même retour** : à calculer par énumération avant de coder (voir 4.9). Exemple d'intention : « calme » paie ≈ 1 tour sur 3 de petits gains ; « explosive » paie ≈ 1 tour sur 10 mais jusqu'à ×500.
- Mise : 10, 50, 100, 500 (ou tapis) ; une seule mise par tour.
- **Vérification à faire** : énumération exacte **et** simulation de ≥ 1 million de tours pour chaque profil, retours comparés.

### 4.5 Fonctionnalités « wtf »

Tout ce qui est étrange est **soit purement visuel, soit payé à son juste prix** (retour inchangé). **[Essentiel]** ou **[Bonus]**.

| Idée | Description | Effet sur le retour | Priorité |
|---|---|---|---|
| **Rouleaux-tableaux vivants** | Les symboles sont des cadres 3D dont l'œuvre bouge un peu ; elle te regarde quand tu gagnes, soupire quand tu perds. | Aucun | Essentiel |
| **Le levier** | Levier 3D à tirer à la souris/au doigt ; plus on le tire fort et vite, plus la machine tremble. Équivalent bouton et clavier. | Aucun | Essentiel |
| **La machine bavarde** | Un personnage (la machine, ou un gardien de salle) commente chaque tour : taquine, fait semblant de bouder, se vante. Phrases générées par gabarits selon l'historique. | Aucun | Essentiel |
| **NE PAS APPUYER** | Un gros bouton rouge qui coûte 5 jetons et déclenche **un événement tiré au hasard** dans une table : pluie de jetons, rouleaux à l'envers, tous les symboles deviennent des chats, la machine « tousse » et recrache des jetons, le sol penche, etc. | Chaque événement est soit visuel, soit un mini-gain dont la valeur moyenne vaut **0,95 × 5** ; la table et ses probabilités sont affichées | Essentiel |
| **Gravité inversée** | Un tour sur 25 (annoncé, tirage fait avant), les symboles **montent** au lieu de descendre, sans changer le résultat. | Aucun | Bonus |
| **Rouleau rebelle** | Un rouleau tourne à l'envers et échange sa place avec un autre pendant l'arrêt. Le résultat final est déjà tiré. | Aucun | Bonus |
| **Chute du gros lot** | Au jackpot, le tableau géant tombe du plafond sur la machine, la caméra tremble, une pluie de jetons suit. | Aucun | Bonus |
| **Cagnotte du musée** | Une cagnotte fictive qui grossit avec les mises faites **sur ce navigateur**, versée par un tour spécial « cagnotte » (probabilité annoncée, retour inchangé). | Calibré | Bonus |
| **Tour fantôme** | Un tour sur 30 est « hanté » : symboles fantômes, mini-bonus à retour calibré à 0,95. | Calibré | Bonus |

Règle : tout événement **qui paie** est écrit dans la table des événements avec sa probabilité, vérifié par simulation, et le jeu ne triche jamais sur le résultat annoncé.

### 4.6 Comportement intelligent : le conseiller de volatilité

Algorithme **local**, honnête, visible, qui **recommande** (le joueur reste libre de choisir) :

- Lit le **solde**, la **mise habituelle** et l'**historique** du joueur (≈ 50 derniers tours, `localStorage` `ndi:defi-1:machine-a-sous`).
- Pour chaque profil, lance une **simulation de Monte-Carlo** (5000 sessions de 50 tours avec la mise courante, dans un **Web Worker**) et affiche : probabilité de tenir 50 tours sans être à sec, solde médian, meilleur cas à 5 %, pire cas à 5 %.
- Recommande un profil selon l'objectif choisi : « jouer longtemps » (calme), « tenter le gros lot » (explosive), « équilibré » (normale), et **explique pourquoi** avec ses chiffres.
- **Ne modifie jamais** les probabilités du tirage selon le joueur ni selon la mise en cours : les profils sont figés et le retour est **le même** dans chaque profil. L'IA n'est pas une machine qui « s'adapte pour faire perdre ».
- Montre la **bande** du profil choisi (équivalent texte) pour que le joueur voie qu'il n'y a pas de truc caché.

### 4.7 3D et visuel

- **Un seul canvas** (R3F), à la demande, boucle en pause hors écran, ressources libérées au démontage.
- Machine générée par le code (boîtier, cadre doré, 3 cylindres ou 3 bandes de cadres, levier). Modèles et textures externes : CC0 uniquement, dans `public/defi-1/jeu5-machine-a-sous/`, avec `CREDITS.md`.
- Caméra fixe face à la machine, avec légers mouvements pendant les événements « wtf ». **Aucun clignotement > 3 par seconde**, guirlande lumineuse lente, `prefers-reduced-motion` respecté (événements simplifiés).
- **Repli sans WebGL** : machine en 2D (rouleaux CSS) jouable, même logique.
- Sons : rouleaux, arrêt des rouleaux, levier, jetons (communs), musique d'ambiance courte en boucle (si du CC0 convient).

### 4.8 Données nécessaires

`data/symboles.ts` (5 œuvres + joker + case vide, avec titre, artiste, phrase) · `data/profils.ts` (3 bandes et 3 tables de gains) · `data/evenements.ts` (table « NE PAS APPUYER ») · `data/phrases.ts` (gabarits de la machine bavarde) · sons copiés depuis le pack Kenney.

### 4.9 Arborescence prévue

```
jeu5_machine_a_sous/
├── machine-a-sous.tsx           # composant exporté (JeuProps)
├── types.ts
├── NOTES.md                     # fiche finale
├── data/            symboles.ts · profils.ts · evenements.ts · phrases.ts
├── lib/             aleatoire.ts · rouleaux.ts · gains.ts · retour.ts (énumération exacte)
│                    evenements.ts · conseiller.ts + conseiller.worker.ts (IA) · bavard.ts · stockage.ts · sons.ts
├── hooks/
└── components/      scene/ (machine, rouleaux, levier) · bandeau-profils.tsx · conseiller.tsx · bouton-interdit.tsx · resultat.tsx
```

### 4.10 Questions ouvertes (jeu 5)

1. Une seule ligne gagnante (simple, retour exact) ou 3 lignes / 5 rouleaux (plus riche, plus long à calibrer) ?
2. Combien d'événements « wtf » dans la première version (3, 6, 10) ? Lesquels sont les plus drôles ?
3. Cagnotte du musée : on la garde ?
4. Symboles : mêmes œuvres que la roulette, ou d'autres ?
5. Ambiance sonore : musique d'ambiance, ou seulement des effets ?

---

## 5. Points à trancher ensemble

| # | Sujet | Proposition |
|---|---|---|
| 1 | Sons non coupables aussi pour les jeux 4 et 5 | Oui, comme les jeux 1 et 3 |
| 2 | Liste des œuvres partagée entre roulette et machine | Sans objet pour la roulette (numéros classiques) ; la machine à sous gère les siennes |
| 3 | Recharge « pari culture » | Retiré de la roulette : on ne touche pas à la recharge actuelle |
| 4 | Ordre de développement | Logique et vérifications d'abord, puis 3D, puis IA, puis finitions (comme le jeu 1) |
| 5 | Page de démonstration | Chacun ajoute son bloc à `page.tsx` ; ordre : trou noir, course, roulette, machine à sous |
| 6 | Qui prévient l'équipe musée | Un seul message commun : 4 composants à placer, avec leurs chemins d'import |
| 7 | Clé de stockage de chaque jeu | `ndi:defi-1:roulette` et `ndi:defi-1:machine-a-sous` |
| 8 | Fiche finale de chaque jeu | Chacun écrit son `NOTES.md` quand sa fiche est validée, et retire sa section de ce fichier |

---

## 6. Suivi

### Avancement

- [x] Jeu 4 : fiche validée (décisions 3.12) ; reste 3.13, mineur
- [ ] Jeu 5 : valider la fiche (questions ouvertes 4.10, géré par son développeur)
- [ ] Trancher les points du tableau 5
- [x] Jeu 4 : logique (roue, mises, cotes, jeton jeté, simulation) + vérification par simulation (1 million de tours par mode)
- [x] Jeu 4 : roue et bille 3D, caméra (validées par le développeur)
- [~] Jeu 4 : tapis 3D cliquable, jetons glissés, mises, tour complet, sons, liste des mises accessible (écrits, à valider à l'écran)
- [ ] Jeu 4 : croupier-statisticien et simulateur d'avenir (la simulation de sessions existe déjà dans `lib/simulation.ts`, reste le Web Worker et l'affichage)
- [ ] Jeu 4 : liste de mises accessible, finitions, repli sans WebGL
- [ ] Jeu 5 : logique (bandes, gains, profils) + énumération exacte du retour
- [ ] Jeu 5 : machine 3D, levier, rouleaux, sons
- [ ] Jeu 4 : logique (roue, mises, cotes, Éclair) + vérification par simulation
- [ ] Jeu 4 : tapis, bille 3D, caméra, sons
- [ ] Jeu 4 : croupier-statisticien et simulateur d'avenir
- [ ] Jeu 4 : œuvres, finitions, accessibilité, repli sans WebGL
- [x] Jeu 5 : logique (bandes, gains, profils) + énumération exacte du retour
- [x] Jeu 5 : machine 3D, levier, rouleaux, sons
- [ ] Jeu 5 : conseiller de volatilité, machine bavarde, « NE PAS APPUYER »
- [ ] Jeu 5 : œuvres, finitions, accessibilité, repli sans WebGL
- [ ] Blocs ajoutés à la page de démonstration
- [ ] Livraison à l'équipe musée

### Décisions prises

- 03/12 : jeu 4 = Roulette (développeur du jeu 1), jeu 5 = Machine à sous (développeur du jeu 3). Documentation d'abord, aucun code avant validation.
- 03/12 : roulette américaine à 38 cases comme point de départ (retour 0,947) ; machine à sous à 3 rouleaux et 1 ligne comme point de départ (retour exact 0,948).
- 04/12 : jeu 4 validé : roue américaine, mode Éclair dès la V1, toutes les mises, numéros classiques, tapis 3D cliquable et glissable, fond transparent sans décor, ni duel ni pari culture.
- 04/12 : jeu 4, logique écrite dans `jeu4_roulette/lib/` et vérifiée par simulation d'un million de tours : retour 0,947 pour les 160 emplacements, mode Éclair ≈ 0,95 sur le plein.
- 04/12 : jeu 4 : mode Éclair retiré (numéros annoncés avant les mises = espérance d'environ 2,9) ; remplacé par le blocage d'une alvéole avec un jeton (1 par tour, jeton perdu, retour max 0,973), idée du développeur, logique vérifiée par simulation.
- 04/12 : jeu 4 : le jeton jeté sur la roue retombe au hasard (le joueur ne choisit pas l'alvéole) et il est lancé après le verrouillage des mises : effet moyen nul sur les chances, aucun exploit.
- 04/12 : jeu 4 : bouton « Taper la roulette » (3 tapes par tour, pendant le début du tour seulement) qui relance la bille en sens inverse et plus fort, avec un nouveau tirage : effet neutre sur les chances.
- 04/12 : jeu 5 livré dans `jeu5_machine_a_sous/` : fiche validée avec tous les bonus **sauf le conseiller IA** (4.6) ; cotes recalibrées (retour ≈ 0,95 par profil, fantôme et cagnotte compris) ; sons toujours actifs comme les jeux 1 et 3 ; 3D et symboles générés par le code. Détail : `jeu5_machine_a_sous/NOTES.md`.
- 04/12 : jeu 5 simplifié : cagnotte supprimée, deux modes (Normal, Booster), symboles remplacés par des trésors étoilés et des déchets ; retour ≈ 0,95 conservé.
