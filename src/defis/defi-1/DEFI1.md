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

**Statut : liste à valider par les deux développeurs.** Tant qu'elle ne l'est pas, Claude **ne code aucune mécanique de jeu**.

Contraintes : quelques jeux, tous pleinement fonctionnels, **au moins un en 3D**. Mieux vaut un jeu fini que trois ébauches.

| Idée (non validée) | Principe | Mécanique | Rôle de l'IA |
|---|---|---|---|
| **Le Faussaire** (proposé en premier) | Un guide raconte une anecdote sur une œuvre ; on mise sur « Vrai » ou « Bluff », puis la vérité est expliquée | Bluff, mise, jetons | Invente des mensonges crédibles, explique |
| **Booster d'œuvres** | On ouvre des paquets de cartes d'œuvres avec raretés | Cartes, tirage, collection | Adapte le texte des cartes au visiteur |
| **Roue de la visite** (candidate 3D) | La roue tire une salle ou une œuvre à découvrir | Roulette, probabilités | Pondère et commente selon les goûts |

### Fiche à remplir pour chaque jeu validé, avant de coder

```
Nom · objectif pour le visiteur · règles (mise, tirage, gain, perte)
Probabilités et gains chiffrés · rôle de l'IA · repli sans IA
2D ou 3D · données nécessaires · développeur responsable
```

### Règles communes

- Jetons fictifs, solde partagé entre les jeux, jamais négatif.
- Un visiteur sans jetons peut en recevoir de nouveaux ; rien ne pousse à jouer sans fin.
- Le résultat d'un tirage est calculé dans la **logique**, avant l'animation, qui ne fait que l'illustrer.
- Les probabilités affichées correspondent aux probabilités réelles du code.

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
│   ├── <nom-du-jeu>/         # à créer : un dossier par jeu
│   └── shared/               # à créer : jetons, résultat, boutons communs aux jeux
├── lib/                      # à créer : logique pure, stockage, prompts
└── data/                     # à créer : données de test et repli sans IA
src/app/api/defi-1/<nom>/route.ts   # à créer : appels IA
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
export type ResultatPartie = {
  jeu: string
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

- **Au moins un jeu en 3D**, destiné à un environnement 3D.
- Aucune bibliothèque 3D n'est installée à ce jour. `three` / `@react-three/fiber` sont des dépendances npm : **accord de l'équipe obligatoire**, installation par **une seule personne**, même choix que l'équipe musée. Vérifier la compatibilité avec React 19.
- Alternative sans dépendance : transformations CSS 3D (dés, cartes, roue). À ne retenir que si elle convient au musée.
- Charger la 3D à la demande (`next/dynamic` avec `ssr: false`, depuis un composant client).
- Un seul canvas par jeu ; libérer géométries, matériaux, textures et boucle d'animation au démontage.
- Mettre la boucle en pause quand le jeu n'est pas visible.
- Modèles et textures légers, dans `public/defi-1/`, avec licence autorisant leur usage.
- Si WebGL est indisponible : message clair ou version 2D jouable.
- Les commandes essentielles sont aussi disponibles en boutons HTML accessibles.

---

## 9. IA

- Fournisseur et modèle : **à choisir** (noter en section 15).
- Appels **uniquement côté serveur**, dans `src/app/api/defi-1/<nom>/route.ts` (export `POST`).
- Clé lue dans `process.env`, placée dans `.env.local` à la racine (ignoré par Git), transmise hors du dépôt. **Jamais de préfixe `NEXT_PUBLIC_`**, jamais dans le code, les journaux ou une réponse.
- Utiliser `fetch`, sans SDK.
- La route : valide le corps reçu, limite sa taille, impose un délai maximal (`AbortSignal.timeout`), vérifie la forme de la réponse de l'IA, ne renvoie pas d'erreur brute.
- Types de requête et de réponse dans `types.ts`, partagés avec l'interface.
- **Repli obligatoire** : sans clé, sans réseau ou en cas d'erreur, le jeu continue avec le contenu de `data/`. La démo doit toujours fonctionner.
- Contenu inventé par l'IA : toujours révélé comme faux à la fin de la manche.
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
- [ ] Clavier, mobile et repli sans IA vérifiés si concernés.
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

- [ ] Valider la liste des jeux et remplir leurs fiches (section 4)
- [ ] Répartir les rôles (section 14)
- [ ] Choisir le fournisseur d'IA
- [ ] Convenir des points 7.4 avec l'équipe musée
- [ ] Remplir le manifeste
- [ ] Écrire `types.ts` et les données de test
- [ ] Jetons et stockage
- [ ] Logique des jeux
- [ ] Visuel des jeux
- [ ] Au moins un jeu en 3D
- [ ] Route IA et repli
- [ ] Page de démonstration `/defis/defi-1`
- [ ] Livraison à l'équipe musée (qui intègre)
- [ ] Passe accessibilité et mobile
- [ ] Références casino supplémentaires (bonus)
- [ ] Démo en ligne (bonus, décision d'équipe)

### Décisions prises

- 03/12 : Claude Code n'utilise jamais Git ; gestion manuelle avec GitHub Desktop.
- 03/12 : `README.md` n'est jamais modifié ; Claude ne touche qu'aux fichiers du défi 1.
- 03/12 : nous ne faisons que la mécanique et le visuel des jeux de casino, dont au moins un en 3D ; l'équipe musée les intègre dans son environnement 3D.
