# DEFI1.md — Défi 1 : casino (CGI, « All in sur l'expérience utilisateur »)

Consignes communes aux **deux développeurs du défi 1** et à leurs deux instances de Claude Code.

**Sommaire** : 0. L'essentiel · 1. Règles absolues · 2. Contexte et mission · 3. Énoncé et notation · 4. Les jeux · 5. Périmètre et fichiers · 6. Le projet existant · 7. Contrat de livraison au musée · 8. 3D · 9. IA · 10. Standards de code · 11. Accessibilité et ergonomie · 12. Méthode de travail · 13. Terminé · 14. Travail à deux · 15. Suivi

---

## 0. L'ESSENTIEL

| Claude DOIT | Claude NE DOIT JAMAIS |
|---|---|
| Lire les 4 fichiers de référence avant toute modification | Exécuter `git` ou `gh`, même en lecture |
| Travailler uniquement sur les jeux de casino | Modifier `README.md` |
| Écrire uniquement dans les 3 dossiers du défi 1 | Modifier un fichier hors du défi 1 |
| Livrer des jeux fonctionnels, autonomes, intégrables | Développer le musée |
| Demander en cas de doute | Ajouter une dépendance sans accord de l'équipe |
| Finir par `npm run lint` et `npm run build` | Écrire un secret dans le code |

---

## 1. RÈGLES ABSOLUES

Valables **pendant tout le développement**, dans chaque session.

### 1.1 Fichiers de référence

| Fichier | Contenu | Droit de Claude |
|---|---|---|
| [`CLAUDE.md`](../../../CLAUDE.md) (racine) | Zones, code commun, shadcn, conventions, checklist | Lecture seule |
| [`ARCHITECTURE.md`](../../../ARCHITECTURE.md) | Structure, système de défis, styles, backend | Lecture seule |
| [`README.md`](../../../README.md) | Présentation et lancement | **Lecture seule, sans aucune exception** |
| `DEFI1.md` (ce fichier) | Sujet, périmètre et méthode du défi 1 | Suivi (section 15) ; le reste sur demande |

- Les **lire en entier au début de chaque session**, et les relire après une synchronisation faite par un développeur.
- Les **respecter à chaque modification**.
- Demande contraire à l'un d'eux : **s'arrêter**, citer la règle, demander une décision.
- Contradiction entre eux : la signaler et demander. **Exceptions déjà tranchées**, où `DEFI1.md` l'emporte parce qu'il est plus strict :

| Le `CLAUDE.md` racine dit | Pour le défi 1 |
|---|---|
| Workflow Git, « commiter », « pousser » | Fait par les humains avec GitHub Desktop |
| `npm install` | `npm ci` (ne réécrit pas `package-lock.json`) |
| Branches `defi-N/<sujet>` | `defi-1` ou `defi-1-<sujet>` (section 14) |

### 1.2 Git est interdit à Claude

**Les deux développeurs gèrent Git eux-mêmes, manuellement, avec GitHub Desktop.**

- Aucune commande `git`, y compris `status`, `diff`, `log`, `fetch`.
- Aucune commande `gh`, aucune pull request, issue ou appel à l'API GitHub.
- Aucun script ou outil qui exécute Git à la place de Claude ; aucune écriture dans `.git/`.
- Ne pas proposer de commiter ou pousser à la place du développeur.
- En fin de tâche : **lister les fichiers créés, modifiés, supprimés**. Un message de commit peut être suggéré en texte.
- Conflit, restauration ou doute sur une branche : l'expliquer, le développeur agit.

### 1.3 Ne toucher qu'au défi 1

Écriture autorisée **uniquement** dans :

```
src/defis/defi-1/
src/app/api/defi-1/
public/defi-1/
```

- **Tout le reste est en lecture seule** : commun, thème, autres défis, configuration.
- Besoin d'un changement ailleurs : écrire « **cette modification touche un fichier commun** » (ou « un fichier du thème »), décrire le changement exact, et le laisser au propriétaire. Claude ne l'applique que si le développeur le demande explicitement après accord de l'équipe. **Jamais pour `README.md`.**

### 1.4 Limiter au maximum les conflits

Six personnes codent en parallèle.

- Modifier les seules lignes utiles : **aucun reformatage**, tri d'imports ou renommage « en passant ».
- Retoucher plutôt que réécrire un fichier existant.
- Un petit fichier par responsabilité plutôt qu'un gros fichier partagé.
- Ne pas toucher aux fichiers sur lesquels travaille l'autre développeur.
- Dans ce fichier : ne changer que les lignes concernées ; ajouter les décisions **en fin de liste**.

---

## 2. CONTEXTE ET MISSION

- Nuit de l'Info, 3 décembre 2026. Équipe **Les Mega Bytes** : 6 personnes, dont **2 sur le défi 1**.
- Thème principal de l'équipe : **le musée** (`src/theme/`, équipe thème, aussi appelée équipe musée).
- Défi 1 : **CGI**, univers du **casino**.

### Notre mission : le casino, exclusivement

| Nous faisons | Nous ne faisons pas |
|---|---|
| La **mécanique** de quelques jeux de casino | Le musée : pages, décor, salles, navigation |
| Leur **visuel** | L'environnement 3D du musée |
| Leur composante **IA** | L'intégration dans le musée (faite par l'équipe musée) |
| Leur démonstration sur `/defis/defi-1` | Les autres défis, le header, le footer |

Exemple fictif d'intégration : l'équipe musée crée une borne d'arcade et affiche notre jeu sur son écran.

Toute demande hors casino : Claude le signale et ne la réalise pas.

---

## 3. ÉNONCÉ ET NOTATION

Référence qui fait foi : https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69

**Mission (reformulée)** : intégrer au projet une fonctionnalité originale inspirée du casino (roulette, jetons, cartes, jackpot, bluff, probabilités…) qui enrichit l'expérience des utilisateurs. Catégorie annoncée : ergonomie et accessibilité.

Lots (chèques-cadeaux Amazon) : 500 € / 200 € / 100 € pour les trois meilleures équipes.

### 3.1 Exigences obligatoires

| # | Exigence | Critère de vérification | Qui |
|---|---|---|---|
| E1 | Directement intégrée au projet principal | Les jeux sont jouables dans le musée et ont un lien avec son contenu | Nous (contrat, section 7) + équipe musée (placement) |
| E2 | Vraie valeur pour l'utilisateur | Chaque jeu dit en une phrase ce que le visiteur y gagne | Nous |
| E3 | Au moins une mécanique de casino | La mécanique est le cœur du jeu | Nous |
| E4 | Composante **IA** intelligente | Sans elle, le jeu serait nettement moins riche | Nous |
| E5 | **Aucun argent réel** | Jetons fictifs, aucun paiement ni gain réel | Nous |

CGI prévient : une machine à sous ajoutée dans un coin du site ne suffit pas.

Pistes citées par CGI : roue de la fortune qui personnalise, jetons récompensant l'apprentissage, cartes à retourner adaptées par IA, IA qui bluffe / conseille / joue contre l'utilisateur, jeu de probabilités pédagogique, cartes à collectionner sur le contenu du site.

### 3.2 Notation

Le jury note ce qu'il voit et étudie dans le rendu, et le respect des consignes.

| Critère | Comment y répondre |
|---|---|
| Pertinence | Jeux liés aux œuvres et à la visite |
| Intégration | Composants qui s'insèrent naturellement dans le musée |
| Mécanique casino | Détournée de façon originale |
| Composante IA | Utile au jeu, visible, expliquée |
| Qualité de l'expérience | Règles comprises en quelques secondes, fluidité, retours clairs |
| Qualité technique | Logique séparée de l'affichage, types stricts, erreurs gérées |
| **Bonus Casino** (+1 par référence) | Sons, easter eggs, mode aléatoire, avatars thématisés, page 404 (hors périmètre) |
| **Bonus démo** (+1) | Projet exécutable ou en ligne : à décider avec l'équipe |

---

## 4. LES JEUX

**Statut : trois jeux proposés, fiches à valider par les deux développeurs.** Tant qu'un jeu n'est pas validé, Claude **ne code pas sa mécanique**.

**Décidé** : les trois jeux sont en 3D · le « comportement intelligent » est un algorithme, sans modèle d'IA externe · nous ne livrons que les jeux et leurs assets, aucun décor de musée.

**Valeurs chiffrées** ci-dessous : points de départ proposés, à ajuster en testant. Les noms sont provisoires.

**Principe commun** : le visiteur observe une entité qui évolue (agent, population, trou noir), mise des jetons sur son évolution, puis gagne ou perd selon le résultat.

| Jeu | Identifiant | Mécanique casino | Comportement intelligent | Ordre conseillé |
|---|---|---|---|---|
| Black Hole Crash | `trou-noir` | Crash : encaisser à temps | Coach qui analyse les habitudes du joueur | 1 (le plus simple) |
| Simulation de population | `population` | Pari sur une tranche | Cotes par simulation et explication | 2 |
| Course de l'IA | `course-agent` | Course hippique à cotes | Agent autonome et adaptatif | 3 (le plus complexe) |

Mieux vaut un jeu fini que trois ébauches : un jeu est terminé (section 13) avant de commencer le suivant.

### 4.1 Règles communes aux trois jeux

**Jetons** (entiers, fictifs, solde partagé, jamais négatif) :

| Paramètre | Valeur proposée |
|---|---|
| Solde de départ | 1000 |
| Mise minimale / maximale | 10 / solde disponible |
| Recharge gratuite | 500, proposée quand le solde est sous 10 |
| Retour théorique au joueur (`RETOUR`) | 0,95, affiché dans les règles |
| Gain versé | `Math.floor(mise × cote)`, mise comprise |
| `variationJetons` | gain − mise |

**Déroulement d'une manche** : `attente` → `mise` → `en-cours` → `resultat` → `attente`.

1. La mise est débitée au lancement ; aucune mise n'est modifiable ensuite.
2. Le tirage est fait dans la **logique** (`lib/`) avant l'animation, qui ne fait que l'illustrer.
3. Le gain est crédité à la fin, une seule fois (protéger contre le double clic et le double montage).
4. Jeu démonté en pleine manche (`course-agent`, `population`) : la manche en cours est enregistrée et réglée au montage suivant. Pour `trou-noir`, voir 4.2.
5. Quitter ne permet jamais d'annuler une mise perdante.

**Aléa** : un générateur à graine (ex. mulberry32) dans `lib/aleatoire.ts`, de type `type Alea = () => number` (valeur dans [0, 1[). La graine de chaque manche vient de `crypto.getRandomValues`. La logique reçoit l'`Alea` en paramètre. Tout est côté client, donc trichable : acceptable avec des jetons fictifs.

**Cotes par simulation de Monte-Carlo** (`course-agent` et `population`, dans `lib/cotes.ts`) :

- Simuler `N = 5000` manches depuis le même état initial, avec des graines différentes de celle de la vraie manche (marge d'environ ±1,4 point à 95 %).
- Probabilité estimée de l'issue `i` parmi `k` : `p = (n_i + 1) / (N + k)`.
- Cote : `max(1, min(20, RETOUR / p))`, arrondie à l'inférieur à deux décimales.
- La vraie manche utilise **exactement le même simulateur et les mêmes paramètres**.
- Afficher « probabilités estimées par simulation ».
- Calculer par lots ou dans un Web Worker, sans bloquer l'affichage ; montrer un état de chargement.

### 4.2 Jeu 1 : Black Hole Crash (`trou-noir`)

**Objectif visiteur** : comprendre qu'attendre rapporte plus mais réussit moins souvent.

**Déroulement**
1. Le joueur mise et peut fixer un encaissement automatique (de 1,01 à 100).
2. Le trou noir absorbe de la matière ; énergie et multiplicateur montent.
3. L'instabilité devient visible : vibrations, lumière, déformation.
4. Effondrement à l'instant tiré avant la manche : la mise est perdue si le joueur n'a pas encaissé.
5. « Encaisser » avant l'effondrement : gain selon le multiplicateur du moment.

**Mathématiques**
- Tirage : `u` uniforme dans ]0, 1] (`1 - alea()`), puis `M = clamp(floor2(RETOUR / u), 1, 100)`, où `floor2` arrondit à l'inférieur à deux décimales.
- Pour `1 < m ≤ 100` : `P(M ≥ m) = 0,95 / m`. L'espérance de retour vaut 0,95 quel que soit le seuil.
- `M = 1,00` : effondrement immédiat (environ 6 % des manches, arrondi compris), aucun encaissement possible.
- Multiplicateur au temps `t` en secondes : `m(t) = exp(0,15 × t)` (×2 vers 4,6 s, ×10 vers 15 s, ×100 vers 31 s).
- Encaissement valide si `m ≤ M` (avec `m > 1`). À 100, encaissement automatique.
- Le temps vient de `performance.now()`, pas du nombre d'images : un onglet en arrière-plan ne change pas le résultat.
- `M` n'est jamais affiché ni annoncé avant la fin.
- Démontage en pleine manche : mise perdue, sauf encaissement automatique `≤ M`, qui est alors crédité.

| Seuil visé | Chance d'y arriver |
|---|---|
| ×1,5 | 63 % |
| ×2 | 47,5 % |
| ×5 | 19 % |
| ×10 | 9,5 % |

**Comportement intelligent** : un coach local analyse les dernières manches (seuil moyen d'encaissement, prises de risque après une perte) et l'explique avec les vraies probabilités. Il ne prétend **jamais** prédire l'effondrement.

**3D** : sphère noire, disque d'accrétion en particules, déformation croissante. **Aucun clignotement de plus de 3 par seconde.**

**Contrôles** : « Miser », « Encaisser » (gros bouton, touche Espace quand le jeu a le focus), historique des 10 dernières manches.

### 4.3 Jeu 2 : Simulation de population (`population`)

Image : un petit écosystème sous cloche.

**Objectif visiteur** : comprendre l'effet de la natalité, des ressources, des prédateurs et de la maladie sur une population.

**Déroulement**
1. La population et ses paramètres sont affichés.
2. Le joueur peut modifier **un** paramètre avant de miser ; les cotes sont recalculées.
3. Il mise sur une tranche.
4. La simulation tourne en accéléré (environ 20 s).
5. L'effectif final désigne la tranche gagnante ; une phrase explique le facteur dominant.

**Paramètres**

| Paramètre | Défaut | Plage |
|---|---|---|
| Population initiale | 30 | fixe |
| Générations `T` | 50 | fixe |
| Natalité `b` | 0,20 | 0,10 à 0,30 |
| Mortalité naturelle `d` | 0,05 | 0,02 à 0,10 |
| Prédation `q` | 0,04 | 0 à 0,10 |
| Ressources (capacité `K`) | 60 | 30 à 100 |
| Maladie : chance d'épidémie par génération | 0,02 | 0 à 0,10 |
| Épidémie : mortalité ajoutée / durée | 0,15 / 3 générations | fixe |

**Une génération** (effectif `N` en début de tour) :
1. Tirer le déclenchement éventuel d'une épidémie (jamais deux en même temps).
2. Chaque individu meurt avec la probabilité `min(1, d + q + épidémie)`.
3. Chaque survivant donne un descendant avec la probabilité `b × max(0, 1 − N / K)`.
4. `N = 0` : extinction, la simulation s'arrête.

**Issues** (exclusives et complètes, sur l'effectif final) :

| Tranche | Effectif final |
|---|---|
| Extinction | 0 |
| Déclin | 1 à 19 |
| Stabilité | 20 à 45 |
| Essor | 46 et plus |

Mesuré sur 5000 simulations avec les réglages par défaut : Stabilité environ 79 %, Déclin 21 %, Extinction et Essor sous 1 %. Les paramètres modifiés doivent rendre ces deux dernières tranches atteignables : à vérifier et calibrer. Une tranche dont la probabilité estimée est sous 1 % n'est pas proposée à la mise.

**Comportement intelligent** : cotes issues de la simulation, et explication de ce que le paramètre modifié a changé (probabilités avant / après).

**Changer un paramètre pendant la partie** : non dans la première version.

**3D** : une cloche, des individus instanciés (un seul maillage répété), ressources visibles ; courbe d'effectif en HTML ou SVG avec équivalent texte.

### 4.4 Jeu 3 : Course de l'IA (`course-agent`)

Image : une course de chevaux, où le « cheval » est un agent autonome dans un espace 3D.

**Objectif visiteur** : deviner la destination finale de l'agent.

**Déroulement**
1. Cinq balises (destinations) sont placées, avec quelques obstacles.
2. Chaque balise affiche sa probabilité estimée et sa cote.
3. Le joueur mise sur **une** balise.
4. L'agent part ; sa trajectoire se dessine en direct et il peut changer d'avis en route (tension).
5. Arrivée : gain si la balise est la bonne.

**Algorithme** (déplacement sur un plan, à pas de temps fixes)
- Direction = inertie + attraction vers la cible actuelle + évitement des obstacles et des bords + bruit aléatoire, puis normalisation.
- Cible choisie par tirage pondéré (softmax) selon la préférence pour chaque balise et sa distance.
- À chaque pas, 2 % de chance de reconsidérer sa cible.
- Arrivée quand la distance à une balise passe sous un rayon donné.
- Terminaison garantie : au-delà de 600 pas, l'attraction devient dominante ; à 900 pas, la balise la plus proche gagne.
- La logique produit la liste complète des positions ; la 3D ne fait que la rejouer (environ 20 s).

**Comportement intelligent** : l'agent adapte ses préférences d'après les paris **passés** du joueur (par exemple, il délaisse un peu la balise sur laquelle on mise toujours). Conditions d'équité :
- l'adaptation est appliquée **avant** le calcul des cotes ;
- le pari de la manche en cours n'influence **jamais** le déplacement ;
- le jeu explique à l'écran que l'agent s'adapte.

**Mise en cours de route avec cotes en direct** : non dans la première version.

**3D** : piste vue de trois quarts, balises distinguées par couleur **et** forme ou numéro, traînée derrière l'agent, caméra stable.

### 4.5 Questions ouvertes

1. Les trois jeux, ou deux très bien finis ?
2. Noms définitifs ?
3. Qui fait quel jeu ?
4. Bibliothèque 3D (à convenir avec l'équipe musée).
5. Algorithme seul, ou commentaire par LLM en plus (section 9) ?
6. Lien avec le musée : tels quels, les jeux n'utilisent aucun contenu du musée (risque sur E1 et la pertinence). Piste : habiller les balises de la course avec des œuvres, présenter population et trou noir comme des expositions scientifiques.

### Fiche à remplir pour tout nouveau jeu, avant de coder

```
Nom · objectif pour le visiteur · règles (mise, tirage, gain, perte)
Probabilités et gains chiffrés · comportement intelligent · repli
3D · données nécessaires · développeur responsable
```

---

## 5. PÉRIMÈTRE ET FICHIERS

Arborescence cible (les éléments « à créer » le sont au besoin) :

```
src/defis/defi-1/
├── CLAUDE.md                 # consignes locales
├── DEFI1.md                  # ce fichier
├── index.ts                  # manifeste
├── page.tsx                  # page /defis/defi-1 : démonstration des jeux
├── widget.tsx                # composant global (retourne null pour l'instant)
├── types.ts                  # à créer : types partagés
├── components/
│   ├── trou-noir/            # à créer
│   ├── population/           # à créer
│   ├── course-agent/         # à créer
│   └── shared/               # à créer : jetons, résultat, boutons communs aux jeux
├── lib/                      # à créer : aleatoire.ts, jetons.ts, cotes.ts, un fichier de logique par jeu
└── data/                     # à créer : réglages des jeux et données de test
src/app/api/defi-1/<nom>/route.ts   # seulement si un LLM est ajouté (section 9)
public/defi-1/                      # à créer : images, sons, modèles 3D
```

Besoins probables **hors périmètre** :

| Besoin | Fichier concerné | À voir avec |
|---|---|---|
| Placer un jeu dans le musée | `src/theme/` | Équipe musée (elle le fait) |
| Bibliothèque 3D ou SDK | `package.json`, `package-lock.json` | Toute l'équipe |
| Composant shadcn manquant (ex. `dialog`) | `src/components/ui/` | Toute l'équipe |
| Page 404 casino | `src/app/not-found.tsx` | Toute l'équipe |

---

## 6. LE PROJET EXISTANT

### 6.1 Stack

Next.js 15.5 (App Router), React 19.1, TypeScript `strict`, Tailwind CSS v4, shadcn/ui (style `radix-nova`), icônes `lucide-react`, ESLint (`next/core-web-vitals`, `next/typescript`). Node 20+, **npm uniquement**. Pas de Docker, pas de base de données. Alias `@/` → `src/`.

### 6.2 Fonctionnement des défis

- `index.ts` exporte un `DefiManifest` (type dans `src/defis/types.ts`), déjà inscrit dans `src/defis/registry.ts` : **rien à y ajouter**.
- La route commune `src/app/defis/[id]/page.tsx` affiche `Page` sur `/defis/defi-1`.
- `Widget` est rendu sur **toutes** les pages.
- Chaque visiteur peut désactiver le défi (panneau « Défis », en bas à gauche). `Page`, `Widget` et lien du menu suivent automatiquement.
- Le serveur rend l'état par défaut (activé) ; un défi désactivé est masqué côté client. Ses composants sont alors **démontés** : chaque jeu doit nettoyer minuteries, écouteurs, sons, requêtes et ressources 3D.
- Désactiver le défi ne bloque pas ses routes API.

### 6.3 Manifeste

Dans `index.ts`, modifier seulement les valeurs :

| Champ | Valeur |
|---|---|
| `id` | `"defi-1"` (ne pas changer) |
| `nom` | Nom de l'espace casino (à choisir) |
| `description` | Une phrase, affichée dans le panneau |
| `entreprise` | `"CGI"` |
| `responsable` | Prénoms des deux développeurs |
| `activeParDefaut` | `true` |
| `lienNav` | Libellé court (ex. `"Casino"`) |
| `Page` / `Widget` | Retirer la ligne si inutile |

---

## 7. CONTRAT DE LIVRAISON AU MUSÉE

**Nous livrons des composants ; l'équipe musée les place.** Nous ne modifions jamais `src/theme/`.

### 7.1 Chaque jeu

- Est un composant **client** (`"use client"`), exporté par un export nommé depuis `components/<nom-du-jeu>/`.
- Fonctionne **sans aucune prop obligatoire** (valeurs par défaut et données de `data/`).
- Remplit son **conteneur** (`w-full h-full`) et s'adapte à sa taille : pas de `fixed`, pas de `100vw` / `100vh`, pas de portail hors du conteneur.
- N'écoute pas le clavier sur `window` : les événements restent dans le jeu, pour ne pas bloquer les déplacements dans le musée.
- Ne change ni l'URL, ni le titre, ni le défilement de la page.
- N'importe aucun code du musée ni d'un autre défi.
- Supporte plusieurs montages et démontages successifs.

### 7.2 Props communes (à créer dans `types.ts`)

```ts
export type JeuId = "trou-noir" | "population" | "course-agent"

export type ResultatPartie = {
  jeu: JeuId
  gagne: boolean
  /** Variation du solde de jetons (négative en cas de perte). */
  variationJetons: number
}

export type JeuProps = {
  className?: string
  /** Appelé à la fin de chaque partie. */
  onPartieTerminee?: (resultat: ResultatPartie) => void
  /** Appelé quand le joueur veut quitter le jeu (ex. : s'éloigner de la borne). */
  onQuitter?: () => void
}
```

Les props fonctions ne peuvent être passées que depuis un composant client.

### 7.3 Utilisation par l'équipe musée (exemple à leur transmettre)

```tsx
import { DefiGate } from "@/components/defis/defi-gate"
import { NomDuJeu } from "@/defis/defi-1/components/nom-du-jeu/nom-du-jeu"

<DefiGate id="defi-1">
  <NomDuJeu />
</DefiGate>
```

Le musée doit rester **entièrement fonctionnel quand le défi est désactivé**.

### 7.4 À convenir tôt avec l'équipe musée

1. Bibliothèque 3D et version.
2. Forme du jeu 3D : composant avec son propre canvas, ou objet à placer dans **leur** scène.
3. Taille et format de la zone d'affichage.
4. Format des données des œuvres et qui les fournit.
5. Contrôles : souris, clavier, tactile ; comment entrer et sortir d'un jeu.

---

## 8. 3D

- **Les trois jeux sont en 3D**, destinés à un environnement 3D. La logique de chaque jeu reste indépendante du rendu et se développe sans attendre la bibliothèque.
- Aucune bibliothèque 3D n'est installée à ce jour. `three` / `@react-three/fiber` sont des dépendances npm : **accord de l'équipe obligatoire**, installation par **une seule personne**, même choix que l'équipe musée. Vérifier la compatibilité avec React 19.
- Alternative sans dépendance : transformations CSS 3D (dés, cartes, roue). À ne retenir que si elle convient au musée.
- Charger la 3D à la demande (`next/dynamic` avec `ssr: false`, depuis un composant client).
- Un seul canvas par jeu ; libérer géométries, matériaux, textures et boucle d'animation au démontage.
- Mettre la boucle en pause quand le jeu n'est pas visible.
- Modèles et textures légers, dans `public/defi-1/`, avec licence autorisant leur usage.
- Si WebGL est indisponible : message clair ou version 2D jouable.
- Les commandes essentielles sont aussi disponibles en boutons HTML accessibles.

---

## 9. IA ET COMPORTEMENT INTELLIGENT

### 9.1 Décidé : un algorithme local

Aucun modèle d'IA externe, aucune clé, aucune route API : les jeux fonctionnent hors ligne.

⚠️ **Risque** : l'exigence E4 demande une composante « IA intelligente ». De simples tirages au hasard risquent d'être jugés insuffisants. Pour être crédible, le comportement doit être :

| Qualité | Application |
|---|---|
| Adaptatif | L'agent de la course et le coach du trou noir réagissent à l'historique du joueur |
| Calculé | Cotes obtenues par simulation de Monte-Carlo |
| Visible | Une explication à l'écran dit ce que l'algorithme a observé et changé |
| Honnête | Ne triche jamais, n'utilise pas la mise en cours, ne prétend pas être un grand modèle de langage |

L'historique du joueur reste dans son navigateur.

### 9.2 Option non décidée : commentaire par LLM

Les règles ci-dessous ne s'appliquent **que si les deux développeurs retiennent cette option**.

- Fournisseur et modèle : à choisir (noter en section 15).
- Appels **uniquement côté serveur**, dans `src/app/api/defi-1/<nom>/route.ts` (export `POST`).
- Clé lue dans `process.env`, placée dans `.env.local` à la racine (ignoré par Git), transmise hors du dépôt. **Jamais de préfixe `NEXT_PUBLIC_`**, jamais dans le code, les journaux ou une réponse.
- Utiliser `fetch`, sans SDK.
- La route : valide le corps reçu, limite sa taille, impose un délai maximal (`AbortSignal.timeout`), vérifie la forme de la réponse de l'IA, ne renvoie pas d'erreur brute.
- Types de requête et de réponse dans `types.ts`, partagés avec l'interface.
- **Repli obligatoire** : sans clé, sans réseau ou en cas d'erreur, le jeu affiche l'explication de l'algorithme local. La démo doit toujours fonctionner.
- Le LLM commente seulement : il ne décide ni du tirage ni des cotes.
- Faits sur les œuvres : fournis à l'IA depuis des données vérifiées, jamais supposés.
- Ne jamais envoyer de donnée personnelle du visiteur.

---

## 10. STANDARDS DE CODE

- Interface **en français** ; noms explicites.
- Fichiers en `kebab-case`, composants en `PascalCase`.
- Server Components par défaut ; `"use client"` seulement pour état, effets, événements ou navigateur.
- Ne jamais importer `@/defis/registry` dans un fichier client.
- Pas de `any`, pas de `@ts-ignore`, pas de désactivation d'ESLint pour masquer une erreur.
- **Logique de jeu dans `lib/`** : fonctions pures, sans React, avec l'aléa injectable pour pouvoir la vérifier.
- Réutiliser `src/components/ui/` (`badge`, `button`, `card`, `label`, `separator`, `sheet`, `switch`) **sans les modifier** ; fusionner les classes avec `cn()` de `@/lib/utils`.
- Couleurs de l'interface via les variables de thème (`bg-primary`, `text-muted-foreground`…). Les couleurs propres au casino restent dans nos composants, **jamais dans `globals.css`**.
- Dossier `src/defis/defi-1/lib/` (le nôtre) à ne pas confondre avec `src/lib/` (commun).

### Stockage

- `localStorage`, clés préfixées `ndi:defi-1:` (ex. `ndi:defi-1:jetons`).
- Un seul module de `lib/` lit et écrit ce stockage.
- Lecture avec `useSyncExternalStore` (instantané stable, valeur serveur par défaut) ou après montage, pour éviter les erreurs d'hydratation.
- Stockage absent, plein ou corrompu : valeur par défaut, sans plantage.

---

## 11. ACCESSIBILITÉ ET ERGONOMIE

- Tout est jouable au clavier, avec un focus visible.
- Balises sémantiques, `label` sur les champs, `alt` sur les images, texte équivalent pour tout ce qui n'existe que dans un canvas.
- Résultats annoncés avec `aria-live` ; aucune information transmise par la couleur seule.
- `prefers-reduced-motion` respecté.
- Sons **désactivés par défaut**, avec un bouton pour les activer.
- Contrastes suffisants ; utilisable dès 360 px de large et au tactile.
- Règles visibles avant la première mise.
- États de chargement, d'erreur et vide prévus.

---

## 12. MÉTHODE DE TRAVAIL DE CLAUDE

1. Lire les fichiers de référence (1.1).
2. Lire le code existant concerné.
3. Vérifier que la demande concerne le casino (section 2) et reste dans le périmètre (1.3).
4. Annoncer les fichiers qui seront touchés.
5. Doute sur le sujet, les règles d'un jeu ou le périmètre : **demander**.
6. Avancer par petites étapes jouables : logique, puis affichage, puis IA, puis finitions.
7. Vérifier (section 13) et mettre à jour la section 15.

### Commandes autorisées

```bash
npm ci
npm run dev
npm run lint
npm run build
```

`npm install <paquet>` et `npx shadcn@latest add` : seulement après accord de l'équipe. **Aucune commande `git` ni `gh`.**

---

## 13. DÉFINITION DE « TERMINÉ »

- [ ] Fichiers de référence respectés ; `README.md` intact.
- [ ] Seuls des fichiers du défi 1 ont changé, ou chaque exception a été acceptée.
- [ ] Aucune dépendance ajoutée sans accord.
- [ ] `npm run lint` et `npm run build` passent ; sinon, l'erreur est rapportée telle quelle.
- [ ] Jeu essayé dans le navigateur sur `/defis/defi-1`, défi activé **et** désactivé.
- [ ] Jeu essayé dans un conteneur de petite taille (contrat, section 7).
- [ ] Clavier, mobile et repli sans WebGL vérifiés si concernés (et repli sans LLM si l'option 9.2 est retenue).
- [ ] Probabilités affichées comparées à un grand nombre de manches simulées.
- [ ] Ce qui n'a pas pu être vérifié est dit clairement.
- [ ] Liste des fichiers touchés donnée au développeur.
- [ ] **Aucune commande Git exécutée.**

---

## 14. TRAVAIL À DEUX

| Développeur | Zone suggérée |
|---|---|
| Dev A : à compléter | Visuel : composants des jeux, 3D, animations, sons, accessibilité |
| Dev B : à compléter | Mécanique : logique, jetons, stockage, IA, données, repli |

- Écrire **d'abord ensemble** `types.ts` : c'est le contrat entre les deux.
- Claude signale quand un changement touche la zone de l'autre.

### Git (humains uniquement, GitHub Desktop)

- Branche commune : `defi-1`. Sous-branches : `defi-1-<sujet>` (Git refuse `defi-1/<sujet>` tant que `defi-1` existe).
- Petits commits fréquents (`defi-1: …`), synchronisation fréquente.
- Récupérer `main` après chaque annonce de changement commun. Jamais de push forcé.

---

## 15. SUIVI

### Avancement

- [ ] Valider les fiches des trois jeux et trancher les questions ouvertes (4.5)
- [ ] Répartir les rôles (section 14)
- [ ] Décider de l'option LLM (9.2)
- [ ] Convenir des points 7.4 avec l'équipe musée
- [ ] Remplir le manifeste
- [ ] Écrire `types.ts` et les données de test
- [ ] Aléa, jetons, stockage et cotes
- [x] Black Hole Crash : logique, 3D, coach (dossier `jeu1_black_hole/`)
- [ ] Simulation de population : logique, 3D, explication
- [x] Course de l'IA : logique, 3D, adaptation
- [ ] Page de démonstration `/defis/defi-1`
- [ ] Livraison à l'équipe musée (qui intègre)
- [ ] Passe accessibilité et mobile
- [ ] Références casino supplémentaires (bonus)
- [ ] Démo en ligne (bonus, décision d'équipe)

### Décisions prises

- 03/12 : Claude Code n'utilise jamais Git ; gestion manuelle avec GitHub Desktop.
- 03/12 : `README.md` n'est jamais modifié ; Claude ne touche qu'aux fichiers du défi 1.
- 03/12 : nous ne faisons que la mécanique et le visuel des jeux de casino, dont au moins un en 3D ; l'équipe musée les intègre dans son environnement 3D.
- 03/12 : trois jeux proposés (Black Hole Crash, Simulation de population, Course de l'IA), tous en 3D.
- 03/12 : le comportement intelligent est un algorithme local, sans modèle externe ; commentaire par LLM à trancher.
- 03/12 : Black Hole Crash vit entièrement dans `src/defis/defi-1/jeu1_black_hole/` (types, jetons et historique locaux, mêmes clés `ndi:defi-1:*`). 3D sans dépendance (projection en perspective sur canvas 2D), sons générés par Web Audio : aucun asset externe. Seul `page.tsx` a reçu 2 lignes pour afficher le jeu.
- 03/12 : jeu 3 (Course de l'IA) entièrement dans `jeu3_course_ia/` (types, aléa, jetons, cotes compris) et assets dans `public/defi-1/jeu3-course-ia/` ; voir `jeu3_course_ia/NOTES.md`.
- 03/12 : bibliothèque 3D : `three` + `@react-three/fiber` (accord d'équipe confirmé par le développeur du jeu 3) ; assets CC0 uniquement.
- 03/12 : solde partagé : `localStorage["ndi:defi-1:jetons"]` (entier, 1000 par défaut), événement `ndi:defi-1:change` après écriture.
- 03/12 : à la demande du développeur du jeu 3, la Course de l'IA devient une course hippique (6 chevaux, pari sur le vainqueur, jockeys rivaux adaptatifs) ; la fiche 4.4 est remplacée par `jeu3_course_ia/NOTES.md`.
- 03/12 : page `/defis/defi-1` unifiée : barre de solde commune (`components/barre-casino.tsx`), jeton de casino partagé (`components/jeton.tsx`, utilisé par le jeu 1 et le guichet du jeu 3), sons Kenney CC0 dans les deux jeux, solde synchronisé par l'événement `ndi:defi-1:change`.
- 03/12 : jeu 3 : son activé par défaut (démarre au premier clic dans le jeu, coupable par le bouton) à la demande des développeurs, ce qui déroge à la section 11 ; jetons et sons de jetons identiques au jeu 1 (`components/jetons-jetes.tsx`, `components/pile.ts`).
- 03/12 : sons des jeux 1 et 3 : toujours actifs, sans bouton pour les couper (décision des développeurs, déroge à la section 11) ; ils démarrent au premier clic ou à la première touche dans le jeu, condition imposée par les navigateurs.
- 04/12 : page `/defis/defi-1` à quatre jeux : barre de solde commune, navigation par ancres, mêmes jetons (`components/jeton.tsx`), mêmes animations de jetons (`jetons-jetes.tsx`, `effets-gain.tsx`) et sons Kenney CC0 dans les quatre jeux ; solde synchronisé par `ndi:defi-1:change`.
- 04/12 : les quatre jeux sont intégrés dans les quatre bornes du casino 3D (accord de l'équipe thème) : roulette au nord, machine à sous au sud (le joueur figé du jackpot est remplacé par la borne ; la gerbe de billets évite le champ du joueur), tous en plein écran ; fichiers thème touchés : `src/theme/casino/bornes.ts`, `borne-jeu.tsx`, `src/theme/jeu/src/rooms/Casino.js`, `rooms/casino/bornes.js`, build `public/theme/jeu/`.
- 04/12 : bornes du casino 3D : plus de plein écran (les quatre jeux occupent 80 % de l'affichage, le casino reste visible autour) et une seule page de jeu chargée à la fois (celle de la borne la plus proche ou occupée), pour éviter les jeux en double.
- 04/12 : règles affichées seulement à la demande dans les quatre jeux (déroge à la section 11 : « règles visibles avant la première mise » = un bouton Règles toujours visible) ; sortie de borne : la projection 3D de la page est restaurée (écran noir corrigé) ; roulette : un nouveau tour annule le retour au tapis programmé.
- 04/12 : bornes 3D : les jeux ne se mettent plus en pause selon l'IntersectionObserver quand ils sont dans une borne (iframe projetée en 3D) ; machine à sous : canvas WebGL qui conserve son contenu et récupère une perte de contexte.
- 04/12 : coffre du casino 3D (« SafeBox_01 ») crochetable : cadran-horloge 23:59:00 → 00:00:00, trois verrous dans le bon sens (avancer, reculer, avancer), jusqu'à 500 jetons dans le solde commun, une seule ouverture sauvegardée (`ndi:defi-1:coffre`) ; hoquets du casino purement graphiques ; fichiers : `src/theme/jeu/src/Coffre.js`, `rooms/casino/coffre.js`, `rooms/casino/code-coffre.js`, `main.js`, `rooms/Casino.js`, `style.css`.
- 04/12 : coffre : cadran recentré sur le cadran intégré au modèle (x 0,39 / y 0,146 dans le repère de la porte) ; en `npm run dev` ou avec `?coffre=reset`, le coffre est remis à zéro à chaque chargement, en production il ne s'ouvre qu'une fois par navigateur.
- 04/12 : coffre : remis à zéro à chaque chargement aussi quand le site Next tourne en local (localhost, 127.0.0.1), car `npm run dev` sert la scène construite où `import.meta.env.DEV` est faux.
- 04/12 : coffre : pluie de jetons 3D (jusqu'à 280 cylindres instanciés, gravité et rebonds) à l'ouverture, proportionnelle au gain, avec tintements.
- 04/12 : coffre : la pluie de jetons reprend les jetons 3D du site (valeurs 10/50/100/500, mêmes couleurs et même dessus numéroté que la roulette et `components/jeton.tsx`).
- 04/12 : distributeurs (ATM_01, ATM_03) : Easter egg facultatif « Cours du Temps » : courbe de trading jusqu'à un krach temporel caché, PRENDRE puis RETIRER ou REMISER (3 trades), jetons qui flottent et se ramassent au clic, un retrait par distributeur (`ndi:defi-1:atm`, remis à zéro en local) ; fichiers : `src/theme/jeu/src/Distributeur.js`, `rooms/casino/distributeur.js`, `rooms/casino/trading.js`, `main.js`, `rooms/Casino.js`, `style.css`.
- 04/12 : distributeurs : le Cours du Temps devient une vraie bourse instable (marché tiré au hasard à chaque trade : ça monte, ça descend, sauts brusques, durée limitée, seuil de liquidation, sans avantage pour le joueur) ; l'interface couvre maintenant toute la vitre de l'écran (ATM_01 : 0,50 x 0,42 m au lieu de 0,31 x 0,15 m).
- 04/12 : distributeurs : bouton Quitter en haut à droite de l'écran (et Échap direct), chrono du trade séparé du gain (dans le graphique), interface placée devant les pièces en saillie de la vitre (ATM_01).
- 04/12 : distributeurs : correctif d'affichage (sur écran compact, deux lignes d'infos étaient dessinées à la même hauteur → texte sur texte) ; textes qui rétrécissent pour rester dans leur zone, effet de hoquet limité au graphique.
- 04/12 : distributeurs : plus de lot de consolation, une liquidation fait tout perdre ; le gain retiré est exactement la valeur prise (arrondie à 10).
- 04/12 : distributeurs : l'invite « E » est cachée pendant le retrait.
- 04/12 : bornes et coffre : l'invite « E » est aussi cachée pendant la session.
