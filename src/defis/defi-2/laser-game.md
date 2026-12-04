# Prompt : « Laser-Game » · Mécaniques de gameplay
### Projet « Les Mega Bytes » · Nuit de l'Info · Défi N : Laser-Game
**Périmètre : la carte, les systèmes de points, les portes et le multijoueur. Rien d'autre.**

---

## 0. Rôle et périmètre

Tu es un développeur web senior et un excellent pédagogue. Tu travailles **dans un projet Next.js existant** développé en parallèle par 6 personnes.

**Mon profil :** étudiant en première année de développement web. Je connais HTML, CSS et JavaScript, mais peu React/Next.js/TypeScript, le Canvas ou la programmation de jeu.

**Ce que j'attends de toi :**
- Du code **clair, commenté en français**, avec des noms explicites, et de courtes explications des concepts nouveaux.
- Une progression **par étapes jouables et testables** ; à la fin de chaque étape `npm run lint && npm run build` passe.
- **Pas de sur-ingénierie** : c'est une Nuit de l'Info. Un jeu **jouable de bout en bout** passe avant tout.

### ✅ Dans mon périmètre (je ne fais QUE ça)
1. **La carte** : génération du labyrinthe, sortie, salles, murs fragiles et faux fragiles, déplacement du joueur, collisions, tir laser (nécessaire pour détruire les murs), visibilité à la lampe torche (mécanique de vision).
2. **Les systèmes de points** : règles de score, modificateurs, statistiques, classements, pseudo.
3. **Les portes** : popups de choix, apparences, variantes qui évoluent, effets, accessoires, séquences cachées.
4. **Le multijoueur** : duo local, puis duel par seed, puis (avec accord) temps réel en ligne et vue visiteur.

### ⛔ Hors périmètre (fait par d'autres ou plus tard, **ne le fais pas**)
- Le **musée** et tout ce qui l'entoure : accueil, navigation, autres salles, collections, visites guidées, carnet de collection.
- L'**habillage** : direction artistique, thème visuel, illustrations, animations, particules, « juice ».
- La **bande son** : musique et bruitages. (Je prévois seulement des **événements** auxquels d'autres pourront brancher des sons, voir 4.3.)
- Les **assets** (images, sons, polices) : le rendu utilise des **formes simples** sur le canvas.
- Le **mode borne**, le mode attraction, le plein écran verrouillé.
- L'**écran d'aide, le mode jury, `README`/`SECRETS.md`** : je fournis seulement des **données bien structurées** (`portes.ts`, `sequences.ts`) qui permettront de les générer.
- Les **bots** : mécanique optionnelle, à ne faire que si je te le demande (étape bonus).

> Interface : seulement le **minimum fonctionnel** pour jouer (HUD brut, popup de portes, champ pseudo, tableau de classement). Composants shadcn par défaut, **aucun soin esthétique** : d'autres l'habilleront.

---

## 1. ⚠️ Règles du projet (CLAUDE.md) : non négociables

**Avant d'écrire la moindre ligne :** lis `CLAUDE.md` (racine), `ARCHITECTURE.md` et `src/defis/defi-N/CLAUDE.md` s'il existe. En cas de conflit, **ce sont eux qui gagnent**.

**Ma zone :** `src/defis/defi-N/`, `src/app/api/defi-N/<route>/route.ts`, `public/defi-N/`.

**Code commun : jamais « en passant ».** Sont communs : `src/app/layout.tsx`, `src/app/globals.css`, `src/app/defis/[id]/page.tsx`, `src/components/ui/`, `src/components/layout/`, `src/components/defis/`, `src/lib/`, `src/hooks/`, `src/defis/types.ts`, `src/defis/registry.ts`, `package.json`, `package-lock.json`, `components.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `CLAUDE.md`, `ARCHITECTURE.md`. Si une tâche semble en exiger la modification : **arrête-toi et demande-moi**, en écrivant « cette modification touche un fichier commun : `<fichier>` », après avoir proposé une alternative dans ma zone.

| Règle du projet | Ce que ça implique ici |
|---|---|
| **Aucune nouvelle dépendance npm** | ❌ Pas de Socket.IO (suggéré par le brief), Phaser, Zustand, Vitest… Uniquement React, Next et les API du navigateur (Canvas 2D, `localStorage`, `fetch`, `EventSource`). Si une dépendance semble indispensable : **demande-moi**. |
| **Pas de Docker, de base de données, d'admin** | Classement « serveur » = **route API avec état en mémoire** + repli `localStorage` (voir 7.5). |
| **`globals.css` interdit** pour les styles du défi | Classes Tailwind ou `style={{}}`. |
| **Réutiliser `src/components/ui/`** | Disponibles : `badge`, `button`, `card`, `label`, `separator`, `sheet`, `switch`. Popup de portes = `Card` + `Badge` + `Button`. Onglets de classement = groupe de `Button`. **N'ajoute aucun composant shadcn.** Pseudo = `<input>` natif stylé Tailwind. |
| **Ne jamais modifier `src/components/ui/`** | Envelopper dans un composant local. |
| **Un défi n'importe jamais le code d'un autre défi** | Aucun import depuis `src/defis/defi-X/` (X ≠ N). |
| **Server Components par défaut** | `page.tsx` reste serveur et rend le composant client du jeu. `"use client"` seulement pour canvas, événements, `localStorage`. |
| **`registry.ts` réservé au serveur** | Jamais importé dans un fichier `"use client"`. |
| **Textes de l'interface en français** | Regroupés dans `textes.ts`. |
| **Nommage** | `kebab-case.tsx`, `PascalCase`, alias `@/`, `cn()`. |
| **`npm run build` doit passer** | TypeScript strict, **pas de `any`**. |

**Activation du défi : automatique** (panneau « Défis », `localStorage`). Rien à coder. Compléter d'abord le **manifeste** `index.ts`. `widget.tsx` : `return null` (ou un lien discret), il ne doit **pas** charger le moteur.

**Git :** branche `defi-N/<sujet>`, **petits commits** (`defi-N: ajoute les murs fragiles`), `git pull --rebase origin main` souvent, jamais de `--force`, `npm run lint && npm run build` avant chaque push.

---

## 2. Brief officiel du défi (prime sur le reste)

> **Énoncé :** Dans ce labyrinthe en 2D, aux couleurs et dans le thème du défi national choisi, vous devez faire des choix : **chaque porte peut tout changer** ! Gagner ou perdre des points, accéder à un nouvel effet, gagner un accessoire… perdre les commandes ! Déplace-toi dans une carte en 2D, franchis un maximum de portes et marque le plus de points possible. Mais attention : **les effets des portes peuvent changer au fil du jeu** : commandes inversées, points inversés, sons surprenants, tirs différents, téléportation… et parfois, **leur apparence ne révèle rien** ! Les portes peuvent avoir **plusieurs effets dans le temps**, une **séquence de portes spécifiques peut déclencher un effet particulier**. Tente également de créer des **raccourcis en tirant sur des murs destructibles** (ou en perdre du temps s'ils ne le sont pas). **Joue contre la montre, saisis ton pseudo et grimpe dans un des classements du serveur.** Multijoueur (deux personnes localement ou en ligne), bots, **vue visiteur** pour suivre la progression. À toi de **trouver la sortie**… et de viser le meilleur score !

**Critères d'évaluation :** divertissement et envie de rejouer (règles simples, immersion rapide) · originalité et surprises · **gestion des classements** (score, **nombre de portes**, **nombre de clics**, autres critères mesurables) · esthétique et bande son (*pas mon périmètre*) · modes de jeu (un plus).

**Thème national** (pour info) : *« Le musée des réussites de l'Humanité (2006-2046) »*. Je ne fais **pas** le thème visuel, mais le **contenu des portes** s'en inspire : jalons réels et « souvenirs du futur » fictifs (voir 6.6). Les noms et textes sont **provisoires et faciles à remplacer**, regroupés dans `portes.ts` et `textes.ts`.

---

## 3. Concept du jeu

Un **laser-game en labyrinthe 2D, vue du dessus, plongé dans le noir**. Le joueur a une **lampe torche** (il ne voit que son cône de lumière) et un **laser** (il détruit des murs fragiles pour créer des raccourcis). Des **salles** proposent **3 portes** en popup : chacune peut donner des points, un effet, un accessoire, ou rien de bon. Les effets évoluent, et certaines **séquences** de portes déclenchent des effets cachés. Il faut **trouver la sortie** avant la fin du temps (5 min par défaut) et finir avec le meilleur score.

---

## 4. Architecture

### 4.1 Principe : moteur séparé de React
- **Moteur** : TypeScript **pur**, sans React. Il contient la logique (carte, joueur, tirs, portes, effets, score, séquences) et un rendu Canvas **minimal** (rectangles, lignes, cercles).
- **React** : interface minimale (HUD brut, popup de portes, pseudo, classements) qui **écoute des callbacks** du moteur.
- Un composant `"use client"` monte le canvas dans un `useEffect`, crée le moteur au montage et le **détruit au démontage** (`cancelAnimationFrame`, `removeEventListener`, timers).
- ⚠️ **Strict Mode** double-monte en dev : init/cleanup **idempotents**.
- ⚠️ **SSR** : pas d'accès à `window`/`localStorage`/`Math.random()` pour la seed hors des effets côté client (sinon erreurs d'hydratation).
- Le moteur n'est chargé que sur la page du jeu (`next/dynamic`, `ssr: false` si utile).

### 4.2 Simulation déterministe (utile au multijoueur)
- Le jeu avance par **pas de temps fixe** (ex. 60 pas/s) séparé du rendu. Avec la **même seed** et les **mêmes entrées**, la simulation donne **le même résultat**. Tout l'aléatoire passe par un **générateur à graine** (`mulberry32`), jamais `Math.random()` dans la logique.
- Cela facilite : duel par seed, tests automatiques, vue visiteur, validation côté serveur.

### 4.3 Événements du moteur (pour que d'autres branchent sons et habillage)
Le moteur **émet des événements typés**, sans rien jouer lui-même : `tir`, `murDetruit`, `murIndestructible`, `porteOuverte`, `effetApplique`, `effetTermine`, `sequenceDeclenchee`, `scoreChange`, `sortieAtteinte`, `finDePartie`. Interface : `moteur.on("porteOuverte", (e) => …)`.

### 4.4 Arborescence cible (dans ma zone)

```
src/defis/defi-N/
├── index.ts                  # Manifeste (à compléter en premier)
├── page.tsx                  # Server Component → rend <JeuLaserGame />
├── widget.tsx                # null
├── textes.ts                 # Textes de l'interface (français)
├── config.ts                 # Toutes les constantes de gameplay et d'équilibrage
├── donnees/
│   ├── types.ts              # Types partagés
│   ├── portes.ts             # Catalogue des portes
│   ├── sequences.ts          # Séquences cachées
│   └── accessoires.ts        # Accessoires et types de tirs
├── moteur/                   # TypeScript pur
│   ├── boucle.ts             # Pas de temps fixe
│   ├── etat.ts               # Machine à états
│   ├── aleatoire.ts          # mulberry32
│   ├── labyrinthe.ts         # Génération, sortie, murs fragiles, connexité
│   ├── joueur.ts             # Déplacements, collisions
│   ├── visibilite.ts         # Cône de lumière + raycasting
│   ├── tirs.ts               # Laser et types de tirs
│   ├── salles.ts             # Placement des salles, tirage des portes
│   ├── effets/
│   │   ├── registre.ts       # Registre des effets
│   │   └── gestionnaire.ts   # Effets actifs, durées, cumul, plafonds
│   ├── sequences.ts          # Détection des séquences
│   ├── scoring.ts            # Règles de points (fonctions pures)
│   ├── stats.ts              # Statistiques mesurées
│   ├── entrees.ts            # Entrées abstraites (clavier/souris, 2 joueurs)
│   ├── evenements.ts         # Émetteur d'événements typé
│   ├── scores.ts             # Classement local + client du classement serveur
│   ├── reseau/               # Multijoueur en ligne (paliers C et D, voir 8)
│   └── debug.ts              # Auto-tests et outils de debug (?debug=1)
└── components/               # Interface minimale
    ├── jeu-laser-game.tsx    # "use client" : monte le canvas + le moteur
    ├── hud.tsx               # Chrono, score, effets actifs, accessoire, portes
    ├── popup-portes.tsx      # Les 3 portes (Card + Badge + Button)
    ├── saisie-pseudo.tsx
    └── classements.tsx       # Onglets (groupe de Button)

src/app/api/defi-N/           # classement serveur, vue visiteur (voir 7.5 et 8)
```

> Non exhaustif : adapte-le, **mais reste dans ma zone**.

---

## 5. La carte

### 5.1 Labyrinthe, sortie, salles
- **Recursive Backtracker** (DFS) avec **seed**. Taille configurable (≈ 21×21 par défaut), grille de cellules avec murs.
- **Une sortie** (cellule éloignée du départ). Atteindre la sortie : bonus de points selon le **temps restant**, puis (mode classique) **nouveau labyrinthe plus grand** tant qu'il reste du temps (niveaux enchaînés).
- **Salles** : ≈ 1 pour 40 cellules, avec distance minimale entre elles. Une salle utilisée n'est plus rouvrable.
- `estConnexe(labyrinthe)` (parcours en largeur) : utilisée par les tests et après toute régénération.

### 5.2 Murs destructibles (cœur du gameplay)
- Après génération du labyrinthe parfait, ~15 % des murs internes sont **fragiles** : les détruire ouvre un **raccourci**.
- **Quelques « faux fragiles »** (2-3 par niveau) sont **indestructibles mais d'apparence identique** (distinction visuelle simple, ex. fissure dessinée, **identique** pour les vrais et les faux).
- Tirer sur un mur indestructible (faux fragile ou autre) **fait perdre du temps** : recul/étourdissement ~1,5 s (le joueur ne peut ni bouger ni tirer) + petit malus de points.
- **Jamais d'impasse** : le labyrinthe parfait garantit un chemin, détruire un mur n'en bloque aucun.

### 5.3 Joueur
- **ZQSD / WASD / flèches** pour bouger, **souris pour viser**, **clic = tir**. Variante **clavier seul** (la lampe pointe dans la direction du dernier déplacement, `Espace` = tir), indispensable pour le duo.
- **Collisions** avec la grille de murs, mouvement indépendant du framerate.
- **Chaque clic est compté** (tirs inclus) : c'est un critère de classement.

### 5.4 Tirs
Registre de types de tirs dans `donnees/accessoires.ts` :
- **Laser** (défaut) : rayon instantané jusqu'au premier mur ; détruit un mur fragile.
- **Rafale** : 3 tirs rapides, moins précis.
- **Rebond** : rebondit une fois sur les murs.
- **Large** : détruit plusieurs murs d'un coup, cadence lente.
- **Lourd** : détruit 2 épaisseurs.
- **Cadence** (cooldown) pour éviter le spam. Le type de tir peut **changer via les portes** (« tirs différents »).

### 5.5 Visibilité (lampe torche)
- Le labyrinthe est **sombre** : le joueur ne voit que ce que son **cône** éclaire (angle ~60°, portée ~250 px). **Les murs bloquent la lumière** (**raycasting**, polygone de visibilité). Halo d'environ 40 px autour du joueur.
- Rendu simple : dessiner le monde, puis un **masque d'obscurité** (canvas hors-écran, cône « creusé » avec `globalCompositeOperation = "destination-out"`).
- Angle, portée et intensité sont des **paramètres modifiables** par les effets.
- En multijoueur, un joueur **n'est visible que dans la lumière de l'autre**.

---

## 6. Les portes

### 6.1 Principe
À l'entrée d'une salle, la partie se **met en pause pour le joueur** et un **popup** affiche **3 portes** (`Card` navigables au clavier, touches 1-2-3). Chaque porte donne **points + effets + éventuellement un accessoire**. Le tirage est **équilibré** (1 porte « sûre », 1 « risquée », 1 « wildcard ») et utilise la **seed**. Un **délai de réflexion** (~10 s) déclenche un choix automatique aléatoire.

### 6.2 Trois niveaux d'apparence (« leur apparence ne révèle rien »)
- `claire` : titre, effets, points affichés.
- `mystere` : seuls une icône « ? » et la catégorie (ou rien) sont visibles.
- `trompeuse` : affiche une description légèrement fausse (clin d'œil drôle, jamais méchant).

### 6.3 Effets qui évoluent
Chaque porte a des **variantes**. **La première variante dont la condition est remplie s'applique** : portes déjà franchies, secondes écoulées, séquence déjà déclenchée. Le même visuel peut donc donner un résultat différent à la 2ᵉ ou 5ᵉ porte.

### 6.4 Format typé (`donnees/types.ts`)

```ts
export type Theme = "decouverte" | "invention" | "hasard" | "collectif" | "aventure" | "oubli"
export type Cible = "soi" | "adversaire" | "tous" | "monde"
export type Apparence = "claire" | "mystere" | "trompeuse"

export interface EffetPorte {
  type: string          // clé du registre d'effets
  cible: Cible
  duree?: number        // en secondes (absent = instantané)
  params?: Record<string, number | string | boolean>
}

export interface ConditionVariante {
  apresPortes?: number      // à partir de N portes franchies
  apresSecondes?: number    // à partir de N secondes écoulées
  apresSequence?: string    // id d'une séquence déjà déclenchée
}

export interface VarianteEffet {
  condition?: ConditionVariante   // absente = variante par défaut
  points: number                  // peut être négatif
  effets: EffetPorte[]
  accessoire?: string             // id d'un accessoire offert
}

export interface Porte {
  id: string
  titre: string                   // provisoire, à remplacer par l'équipe thème
  description: string
  descriptionTrompeuse?: string
  theme: Theme
  annee?: number                  // pour la séquence « Fil du temps »
  reel: boolean                   // jalon réel ou « souvenir du futur » fictif
  risque: "faible" | "moyen" | "eleve"
  apparence: Apparence
  variantes: VarianteEffet[]      // évaluées dans l'ordre
}

export interface Sequence {
  id: string
  nom: string
  motif: string[]                 // ids de portes ou "theme:oubli", dans l'ordre
  effets: EffetPorte[]
  points: number
  indice: string                  // texte pour une future aide/mode jury
}
```

### 6.5 Effets, accessoires, séquences

**Registre d'effets** : `type → { appliquer(contexte, params), retirer?(contexte) }`. Ajouter un effet = **une entrée dans le registre + une porte dans `portes.ts`**. Le **gestionnaire** gère durées, cumul/remplacement et **plafonds** (un seul effet de commandes inversées à la fois, durée maximale). **Chaque effet s'exécute dans un `try/catch`** : un effet qui plante est journalisé et ignoré.

**Catalogue d'effets** (le brief cite les cinq premiers) :
- 🔄 **Commandes inversées** · 🔁 **Points inversés** (gains ↔ pertes pendant X s) · 🔊 **Sons surprenants** (le moteur émet seulement un événement `effetApplique` de ce type : le son sera branché par d'autres) · 🔫 **Tirs différents** · 📍 **Téléportation** (cellule valide aléatoire, avec la seed).
- 🐌 Lenteur / ⚡ Vitesse · 🔦 Lampe faible / 🌟 Lampe puissante · 💡 Lampe clignotante · ⏱️ ±30 s de chrono · 💰 Points ×2 / vol de points · 🗺️ Carte révélée · 🙃 Écran retourné · 🧱 Murs invisibles (toujours solides) · 🌙 Inversion lumière/obscurité.
- 🌀 **Labyrinthe mélangé** : nouvelle seed, **connexité vérifiée**, joueur replacé sur une cellule valide, salles non utilisées conservées.

**Accessoires** (gagnés via les portes, **1 à 2 emplacements**, activés par `E`) : 🛡️ **Bouclier** (annule la prochaine pénalité), 🔭 **Radar** (révèle la sortie 5 s), 🧨 **Bombe laser** (détruit les murs fragiles proches), 💨 **Dash**, 🗝️ **Clé** (rouvre une salle déjà utilisée), 🧲 **Aimant à points** (points ×1,5 pendant 10 s).

**Séquences cachées** : le moteur garde l'**historique des portes ouvertes** et teste, à chaque ouverture, si la **fin de l'historique correspond à un motif**. Au moins **6 séquences**, dont 2 très difficiles à deviner :
- 3 portes `theme:oubli` d'affilée → **Tempête d'oubli** (labyrinthe mélangé + points ×3).
- 3 portes d'**années croissantes** → **Fil du temps** (bonus + carte révélée).
- Porte A, B, A → **Écho** (rejoue le dernier effet).
- 3 portes `mystere` d'affilée → **Révélation** (les portes de la salle suivante deviennent `claire`).
- 3 portes à points négatifs de suite → **Rédemption** (gros bonus).
- Code **Konami** tapé en jeu → bonus caché.
- Le moteur émet `sequenceDeclenchee` (nom + indice) : l'affichage et le son seront branchés par d'autres.

### 6.6 Contenu provisoire des portes
Mélange de **jalons réels (2006-2026)** et de **« souvenirs du futur » fictifs (2027-2046)**. ⚠️ **Vérifie les faits réels** et **marque les fictifs** avec `reel: false` : ne présente jamais une invention imaginaire comme vraie. Contenu **provisoire**, regroupé dans `portes.ts`, facile à remplacer.

| Porte | Catégorie | Année | Réel ? | Idée d'effet |
|---|---|---|---|---|
| Le premier cliché d'un trou noir | decouverte | 2019 | oui | Lampe puissante 20 s |
| Les vaccins à ARN messager | decouverte | 2020 | oui | + points et **bouclier** |
| Le grand télescope spatial | decouverte | 2021 | oui | Carte révélée 8 s |
| Le parapluie-éolienne (concours Lépine) | invention | 2024 | non | Vitesse ↑, **commandes inversées** |
| Le biscuit tombé dans la mauvaise tasse | hasard | 2031 | non | **Tir différent** (rebond) |
| La machine à recycler les rêves | invention | 2036 | non | Porte **mystère**, effet aléatoire |
| Le collectif de la forêt qui parle | collectif | 2038 | non | Points ×2 si la porte suivante est « collectif » |
| L'expédition lunaire citoyenne | aventure | 2042 | non | Sol « glissant » + vitesse |
| Le Grand Oubli | oubli | 2046 | non | Lampe faible + **points inversés** |
| La pluie de souvenirs | oubli | : | non | Effet « sons surprenants » |

---

## 7. Systèmes de points et classements

### 7.1 Règles de score (`moteur/scoring.ts`, **fonctions pures**, constantes dans `config.ts`)
| Source | Points (valeurs de départ à équilibrer) |
|---|---|
| Porte (variante appliquée) | valeur de la variante (peut être négative) |
| Mur fragile détruit | +5 |
| Tir sur un mur indestructible | −3 et étourdissement ~1,5 s |
| Séquence découverte | valeur de la séquence |
| **Combo de portes** : porte ouverte < 30 s après la précédente | multiplicateur croissant (×1, ×1,2, ×1,5, ×2, plafonné) |
| Sortie atteinte | 200 × niveau + 10 × secondes restantes |
| Niveau enchaîné | bonus de niveau |

- **Modificateurs actifs** (pile) : ×2, ×1,5 (aimant), **inversion** (gains ↔ pertes), vol de points. L'ordre d'application est **défini une seule fois** dans `scoring.ts` et testé.
- **Score plancher à 0** (jamais de score négatif affiché).
- Toute modification de score passe par **une seule fonction** (`appliquerPoints(source, valeur)`), qui émet `scoreChange` : traçabilité et tests faciles.

### 7.2 Statistiques mesurées (`moteur/stats.ts`)
**Score**, **portes franchies**, **clics** (tirs + clics en jeu), tirs, **précision**, murs détruits, séquences découvertes, **temps** jusqu'à la sortie, niveaux terminés, plus long combo.

### 7.3 Classements (onglets en groupe de `Button`)
1. **Meilleur score**
2. **Plus de portes franchies**
3. **Moins de clics** (efficacité : score par clic)
4. **Sortie la plus rapide** (mode sprint)
5. **Plus de séquences découvertes**

### 7.4 Pseudo
Saisi avant la partie : 3-12 caractères, lettres/chiffres/espace/tiret, **nettoyé**, **jamais injecté en HTML brut**. Message : « *Choisis un pseudo, pas ton vrai nom* ».

### 7.5 Stockage
- **Classement local** : `localStorage`, clé versionnée `defi-N:scores:v1`, tout dans un `try/catch`, **validation manuelle** des données lues, le jeu continue si le stockage échoue. Bouton « Vider le classement local » avec confirmation.
- **Classement serveur** (brief : « classements du serveur ») : **route API** `src/app/api/defi-N/classement/route.ts` (`GET` top 50 par critère, `POST` envoi d'un score) avec **état en mémoire** (`Map` au niveau du module). **Validation stricte** : types, longueurs, **plafonds plausibles** (score max, temps minimum), pseudo nettoyé, **limitation de débit**, taille bornée. **Repli automatique** sur le local si le serveur est injoignable (timeout, jamais bloquant).
- ⚠️ **Limites à me rappeler avant de coder :** l'état en mémoire est perdu au redémarrage et **ne fonctionne pas sur un hébergement serverless** (ex. Vercel). **Demande-moi où le site sera déployé** avant d'écrire cette partie. Une persistance réelle serait **une décision d'équipe**.

---

## 8. Multijoueur

> **Contraintes :** pas de dépendance (donc pas de Socket.IO sans accord), pas de serveur personnalisé (ça toucherait `package.json` / `next.config.ts`, communs). Le brief suggère Socket.IO : **ne l'installe pas, demande-moi d'abord**. Procède **par paliers, dans l'ordre**, **sans attaquer le suivant sans mon accord**.

**Palier A : duo local sur un même écran (prioritaire, 100 % client)**
- 2 joueurs, même labyrinthe, **deux lampes** : J1 = ZQSD + `Espace`, J2 = flèches + `Entrée`.
- Chacun a **son score, ses effets, son accessoire, son tir**. Les portes à cible `"adversaire"` sont des **sabotages** (commandes inversées, lampe faible, **vol de points**, ralentissement, « vol de salle » = voir l'autre quelques secondes, **piège** invisible dans un couloir).
- **Chacun ne voit l'autre que dans sa lumière.** Une salle ouverte par l'un est **grillée** pour l'autre.
- Le moteur émet un événement `sabotage` (qui, qui, quoi).
- **Équilibrage** : durées limitées, pas de cumul infini, **plafond** d'effets subis simultanément.
- Condition de fin : temps écoulé, ou un joueur atteint la sortie (bonus au premier). Les deux scores sont comparés.

**Palier B : duel asynchrone « même seed » (sans serveur)** : une seed affichée (ex. `LAB-7F3K`) ; un autre joueur rejoue la **même seed** ; classement local **par seed**.

**Palier C (uniquement si je valide) : temps réel en ligne via route handlers**
- `src/app/api/defi-N/` + **état en mémoire** + **SSE (`EventSource`)** pour recevoir, `fetch POST` pour envoyer positions et choix. **Serveur autoritaire** (score, chrono, salles, sabotages), validation stricte, nettoyage des parties orphelines, **repli propre vers le solo** si le serveur ne répond pas.
- Mêmes **limites de déploiement** qu'en 7.5 : **demande-moi avant de coder**.
- Si l'équipe valide **Socket.IO** malgré tout, c'est un **changement commun** (`package.json`, serveur personnalisé) à faire par **une seule personne dans un commit dédié** : ne le fais pas toi-même.

**Palier D (uniquement si je valide) : vue visiteur**
- Un joueur obtient un **code de partie** et un lien `/defis/defi-N?visiteur=CODE` (**paramètre de la même page**, pas de nouvelle route). Son client envoie un **instantané léger** (position, score, portes, effets, temps restant, ~4/s) ; la vue visiteur (**lecture seule**) l'affiche en direct (SSE ou sondage) avec interpolation. Aperçu simplifié : minimap + score + effets.
- Mêmes limites que ci-dessus.

---

## 9. Robustesse (limitée à la mécanique)

- **Machine à états** (`moteur/etat.ts`) : `ACCUEIL → DECOMPTE → EN_JEU → POPUP_PORTE → FIN → SCORES → ACCUEIL`. Seules les transitions autorisées sont possibles : pas de double popup, pas de double clic sur une porte, pas de relance en pleine partie.
- **Cas limites** : après « labyrinthe mélangé », **connexité vérifiée** et joueurs jamais dans un mur ; effets cumulés **plafonnés** ; **un effet qui plante ne plante pas la partie**.
- **Nettoyage complet** à chaque fin de partie : écouteurs, `requestAnimationFrame`, timers, connexions SSE.
- **Onglet masqué** → pause, reprise sans saut de temps.
- **Redimensionnement** sans casser le canvas (`devicePixelRatio`).
- **Réseau** : requêtes avec timeout, **jamais bloquantes**, repli local silencieux.
- **Tests** (sans dépendance, dans la page en `?debug=1`, `moteur/debug.ts`) : même seed → même labyrinthe ; labyrinthe **connexe** avant et après destruction de murs ; **détection des séquences** ; **variantes de portes** selon les conditions ; **calcul du score** (ordre des modificateurs, plancher à 0) ; plafonds d'effets. La logique pure ne dépend pas du DOM. Un **soak test** (bot qui joue 100 parties accélérées sans rendu) vérifie qu'aucun état n'est bloqué. Si un framework de test te semble utile : **propose-le-moi**, ne l'installe pas.
- **Mode debug** : seed, FPS, effets actifs, historique de portes, raccourcis pour déclencher une porte, un effet ou une séquence précise.

---

## 10. Plan de développement

> À la fin de chaque étape : récapitule, explique comment tester, vérifie `npm run lint && npm run build`, propose un message de commit, puis **attends ma validation**.

### 🟢 Noyau : une partie solo complète
1. **Cadrage** : lecture de `CLAUDE.md`/`ARCHITECTURE.md`, manifeste `index.ts`, `page.tsx` avec un composant client vide ; vérifier la page et l'activation/désactivation.
2. **Squelette** : canvas, boucle à pas fixe, carré qui bouge, nettoyage au démontage (Strict Mode), émetteur d'événements.
3. **Carte** : génération avec seed, sortie, salles, collisions.
4. **Visibilité** : obscurité + cône + raycasting + halo.
5. **Tir et murs** : laser, murs fragiles, faux fragiles, pénalité, compteur de clics.
6. **Portes de base** : popup de 3 portes, tirage équilibré, points, apparences `claire`/`mystere`.
7. **Effets de base** : registre + au moins 8 effets (**commandes inversées, points inversés, tir différent, téléportation**, lenteur, lampe faible, temps ±, événement « son »).
8. **Points et fin de partie** : `scoring.ts`, modificateurs, combos, sortie, chrono, machine à états, stats, pseudo, classement local.

### 🟡 Profondeur : ce qui rend le jeu rejouable
9. **Portes évolutives** (variantes selon les conditions) et **séquences cachées** (6 séquences).
10. **Accessoires** et tous les types de tirs.
11. **Classement serveur** et **classements multiples** (*demande-moi le déploiement avant*).
12. **Duo local** (palier A) avec sabotages.

### 🔴 Bonus (avec mon accord)
13. **Niveaux enchaînés** et **modes** (Sprint, Chaos : toutes les portes mystère, Survie).
14. **Duel par seed** (palier B).
15. **Temps réel en ligne** (palier C) puis **vue visiteur** (palier D).
16. **Bots** qui patrouillent et tirent (avec tir télégraphié).
17. **Auto-tests** complets et soak test.

---

## 11. Format des réponses attendues

À chaque étape :
1. **Objectif** en 1-2 phrases.
2. **Fichiers touchés**, avec **« ✅ ma zone »** ou **« ⚠️ fichier commun, validation requise »**.
3. **Concept clé** expliqué simplement.
4. **Code complet** des fichiers créés/modifiés (avec chemin).
5. **Comment tester** (commande, URL, ce que je dois voir).
6. **Checklist de fin :**
   - [ ] Seuls des fichiers de ma zone ont été modifiés (ou signalés).
   - [ ] Rien hors périmètre n'a été ajouté (pas de thème, de sons, d'assets, d'aide, de pages de musée).
   - [ ] Aucune nouvelle dépendance npm, aucun composant shadcn ajouté.
   - [ ] `npm run lint && npm run build` passent.
7. **Message de commit proposé** (`defi-N: …`).

Si une demande est ambiguë, **fais un choix raisonnable, signale-le en une phrase**, puis continue. Si une règle de gameplay te paraît déséquilibrée ou peu fun, **dis-le-moi** et propose une alternative.

---

## 12. Pour commencer

1. **Ne code rien tout de suite.** Lis `CLAUDE.md`, `ARCHITECTURE.md` et `src/defis/defi-N/` (manifeste, `page.tsx`, `widget.tsx`, `CLAUDE.md` local s'il existe).
2. Résume-moi en quelques lignes : ce que contient déjà le dossier du défi, les composants shadcn disponibles, et **tout point où ce prompt entre en conflit avec le projet** (en particulier : classement serveur, multijoueur en ligne, vue visiteur).
3. Propose le contenu du **manifeste** `index.ts`.
4. Puis lance les **étapes 1 → 3** du plan.