# DEFI1.md — Défi CGI « All in sur l'expérience utilisateur »

Consignes partagées par les **deux développeurs du défi 1** et leurs deux instances de Claude Code.

---

## 0. RÈGLES ABSOLUES POUR CLAUDE CODE

Ces règles s'appliquent **pendant tout le développement**, dans chaque session, sans exception implicite.

### 0.1 Quatre fichiers à respecter obligatoirement

| Fichier | Ce qu'il impose |
|---|---|
| [`CLAUDE.md`](../../../CLAUDE.md) (racine) | Zones de travail, règle n°1 sur le code commun, shadcn, conventions, checklist |
| [`ARCHITECTURE.md`](../../../ARCHITECTURE.md) | Structure du projet, système de défis, styles, backend |
| [`README.md`](../../../README.md) | Présentation et lancement du projet |
| `DEFI1.md` (ce fichier) | Sujet, périmètre et méthode du défi 1 |

- Claude **doit lire les quatre en entier au début de chaque session**, avant toute modification, et les relire s'ils ont pu changer (après une synchronisation faite par un développeur, ou une longue session).
- Claude **doit les respecter à chaque modification**, pas seulement au début.
- Si une demande contredit l'un de ces fichiers, Claude **s'arrête**, cite la règle concernée et demande une décision **avant** d'agir.
- Si deux de ces fichiers se contredisent, Claude le signale et demande. **Seule exception : pour Git, la règle 0.2 l'emporte sur tout.**
- Claude ne modifie pas ces règles de sa propre initiative.

### 0.2 INTERDICTION TOTALE D'UTILISER GIT

**Claude Code n'utilise JAMAIS Git. Les deux développeurs gèrent Git eux-mêmes, manuellement, avec GitHub Desktop.**

Interdit à Claude, y compris les commandes en lecture seule :

- toute commande `git` : `status`, `diff`, `log`, `add`, `commit`, `push`, `pull`, `fetch`, `branch`, `checkout`, `switch`, `merge`, `rebase`, `stash`, `reset`, `restore`, `tag`, `worktree`, etc. ;
- la commande `gh` et toute action sur GitHub (pull request, issue, API) ;
- tout contournement : script, commande npm ou outil qui exécuterait Git ;
- toute écriture dans le dossier `.git/` ;
- proposer de commiter, pousser ou ouvrir une pull request à sa place.

Conséquences pratiques :

- Les passages « Workflow Git » et les consignes « commiter / pousser » du `CLAUDE.md` racine (dont ceux sur shadcn et les dépendances) sont **exécutés par les humains**, jamais par Claude.
- À la fin d'une tâche, Claude **liste les fichiers créés, modifiés et supprimés** pour que le développeur les retrouve dans GitHub Desktop. Il peut suggérer un message de commit en texte, sans rien exécuter.
- Si une tâche semble nécessiter Git (conflit, fichier à restaurer, branche à vérifier), Claude explique le problème et **laisse le développeur agir**.

### 0.3 NE TOUCHER QU'AU DÉFI 1

**Claude ne crée, modifie, renomme ou supprime QUE des fichiers liés au défi 1 :**

- `src/defis/defi-1/`
- `src/app/api/defi-1/`
- `public/defi-1/`

**Tous les autres fichiers du projet sont en lecture seule** : fichiers communs, thème, autres défis, configuration.

- **`README.md` ne doit JAMAIS être modifié.** Il reste dans son état d'origine, sans aucune exception : ni ajout, ni correction, ni reformatage, ni remplacement.
- `CLAUDE.md` racine et `ARCHITECTURE.md` ne sont pas modifiés non plus.
- Si le défi a besoin d'un changement ailleurs, Claude **ne le fait pas** : il décrit le changement nécessaire pour que le développeur le transmette au propriétaire du fichier. Il ne l'applique lui-même que si le développeur le demande explicitement après accord de l'équipe (jamais pour `README.md`).

### 0.4 LIMITER AU MAXIMUM LES CONFLITS

Six personnes codent en parallèle. Claude doit :

- ne modifier que les lignes utiles : **aucun reformatage**, réindentation, tri d'imports ni renommage « en passant » ;
- préférer créer un petit fichier dans le périmètre plutôt que grossir un fichier partagé avec l'autre développeur ;
- ne pas réécrire un fichier entier quand une retouche suffit ;
- ne pas toucher à un fichier sur lequel l'autre développeur travaille ;
- installer les dépendances avec `npm ci`, qui ne réécrit pas `package-lock.json` ;
- dans ce fichier `DEFI1.md`, ne changer que les lignes concernées (cases cochées, décisions ajoutées en fin de liste).

### 0.5 Autres interdits

- Ajouter une dépendance npm ou un composant shadcn sans accord de l'équipe.
- Écrire une clé d'API ou un secret dans le code.
- Introduire de l'argent réel, un paiement ou un achat.
- Annoncer qu'une tâche est terminée sans avoir suivi la section 10.

---

## 1. Contexte

- Nuit de l'Info, 3 décembre 2026. Équipe **Les Mega Bytes** : 6 personnes, dont **2 sur ce défi**.
- **Thème principal choisi par l'équipe : le musée** (`src/theme/`).
- **Défi 1 : CGI**, univers du **casino**. Thème annoncé : ergonomie et accessibilité.
- Énoncé officiel, qui fait foi : https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69
- Lots (chèques-cadeaux Amazon) : 500 € / 200 € / 100 € pour les trois meilleures équipes.

## 2. Énoncé (reformulé)

Ajouter au projet principal une fonctionnalité **originale** inspirée du casino (roulette, jetons, cartes, jackpot, bluff, probabilités…) qui enrichit l'expérience des utilisateurs.

### Exigences obligatoires

Une fonctionnalité qui en rate une seule n'est pas acceptable.

| # | Exigence | Vérification concrète |
|---|---|---|
| E1 | Directement intégrée au projet principal | Accessible depuis les pages du musée et utilise leur contenu |
| E2 | Apporte une vraie valeur | On peut dire en une phrase ce que le visiteur y gagne |
| E3 | Au moins une mécanique de casino | La mécanique est au cœur du parcours, pas un décor |
| E4 | Composante **IA** intelligente | Sans l'IA, l'expérience serait nettement moins riche |
| E5 | **Aucun argent réel** | Jetons fictifs uniquement |

Le jury prévient qu'une machine à sous posée dans un coin du site ne suffit pas.

Pistes citées par CGI : roue de la fortune qui personnalise les recommandations, jetons récompensant l'engagement ou l'apprentissage, cartes à retourner au contenu adapté par IA, IA qui bluffe / conseille / joue contre l'utilisateur, jeu de probabilités pédagogique, jeu de cartes à collectionner sur le contenu du site.

### Notation

Le jury note ce qu'il voit et étudie dans le rendu, ainsi que le respect des consignes.

| Critère | Ce qui est attendu |
|---|---|
| Pertinence | La fonctionnalité a du sens dans l'application et sert l'utilisateur |
| Intégration | Elle fait partie du projet principal |
| Mécanique casino | Bien exploitée et détournée de façon originale |
| Composante IA | Utile et bien pensée, pas décorative |
| Qualité de l'expérience | Design, fluidité, clarté |
| Qualité technique | Code et choix d'architecture |
| **Bonus Casino** | **+1 point par référence supplémentaire** : easter eggs, page 404 thématisée, mode aléatoire, avatars, sons… |
| **Bonus démo** | **+1 point** si le jury peut exécuter le projet ou accéder au site en ligne |

## 3. Concept

**Statut : à valider par les deux développeurs.** Tant que ce n'est pas validé, Claude ne code aucune mécanique de jeu. Une fois le choix fait, remplacer cette section par les règles détaillées du concept retenu.

- **A. « Le Faussaire » (recommandé)** : l'IA joue un guide de musée qui bluffe. Elle raconte une anecdote sur une œuvre, vraie ou inventée ; le visiteur mise des jetons sur « vrai » ou « bluff ». La révélation explique la vérité. Les gains débloquent des cartes d'œuvres.
- **B. Booster d'œuvres** : paquets de cartes d'œuvres avec raretés ; l'IA adapte le texte de chaque carte au profil du visiteur.
- **C. Roue de la visite** : la roue tire une salle ou un parcours, pondéré par l'IA selon les goûts du visiteur.

## 4. Périmètre

### Autorisé

```
src/defis/defi-1/
├── CLAUDE.md          # chargement de ce fichier
├── DEFI1.md           # ces consignes
├── index.ts           # manifeste
├── page.tsx           # page /defis/defi-1
├── widget.tsx         # composant présent sur toutes les pages
├── types.ts           # types partagés (à créer)
├── components/        # composants du défi
├── lib/               # logique de jeu, stockage, prompts (à créer)
└── data/              # contenu de test et de repli (à créer)
src/app/api/defi-1/<route>/route.ts   # routes API (à créer)
public/defi-1/                        # images et sons (à créer)
```

### Interdit

Tout le reste (règle 0.3). `README.md` : jamais. Pour les autres fichiers, Claude écrit « **cette modification touche un fichier commun** » (ou « un fichier du thème »), décrit le besoin et laisse l'équipe décider.

| Besoin probable | Fichier | À voir avec |
|---|---|---|
| Intégrer le jeu dans les pages du musée | `src/theme/` | Équipe thème |
| Page 404 thématisée (bonus) | `src/app/not-found.tsx` | Toute l'équipe |
| Composant shadcn manquant (ex. `dialog`) | `src/components/ui/`, `package*.json` | Toute l'équipe |
| Dépendance npm | `package.json`, `package-lock.json` | Toute l'équipe |

Un défi **n'importe jamais** le code d'un autre défi.

## 5. Intégration avec le musée

- S'accorder **tôt** avec l'équipe thème sur le format des données des œuvres, qui les fournit, et les emplacements du défi dans les pages.
- Le défi expose ses composants depuis `src/defis/defi-1/components/`. L'équipe thème les place elle-même dans ses pages, sous `<DefiGate id="defi-1">`.
- En attendant, travailler avec un jeu de test dans `src/defis/defi-1/data/`.
- Le site doit rester **entièrement fonctionnel quand le défi est désactivé**.

## 6. Consignes techniques

### Stack et code

- Next.js 15 (App Router), React 19, TypeScript **strict** (pas de `any`), Tailwind v4, shadcn/ui. Node 20+, **npm uniquement**.
- Server Components par défaut ; `"use client"` seulement pour l'état, les effets, les événements ou le navigateur.
- Ne jamais importer `@/defis/registry` dans un fichier client.
- Fichiers en `kebab-case`, composants en `PascalCase`, imports avec `@/`.
- Réutiliser `src/components/ui/` (`badge`, `button`, `card`, `label`, `separator`, `sheet`, `switch`) sans les modifier. Fusionner les classes avec `cn()`.
- Couleurs via les variables de thème (`bg-primary`, `text-muted-foreground`…). Aucun style du défi dans `globals.css`.
- Textes de l'interface en français.

### Manifeste `index.ts`

- `id` reste `"defi-1"`.
- Renseigner `nom`, `description`, `entreprise: "CGI"`, `responsable`, `lienNav`.
- Retirer `Page` ou `Widget` s'ils ne servent pas.

### État et stockage

- Jetons, collection et préférences dans le `localStorage`, clés préfixées `ndi:defi-1:`. Pas de base de données.
- Lire ce stockage avec `useSyncExternalStore` ou après montage, pour éviter les erreurs d'hydratation.
- Gérer un stockage absent ou corrompu sans planter.

### Widget

Il s'affiche sur **toutes** les pages : discret, léger, et sans recouvrir le bouton « Défis » en bas à gauche.

### IA

- Fournisseur et modèle : **à choisir** (noter la décision en section 11).
- Appels **uniquement côté serveur**, dans `src/app/api/defi-1/`.
- Clé lue dans `process.env`, placée dans `.env.local` et transmise hors du dépôt. **Jamais de préfixe `NEXT_PUBLIC_`.**
- Préférer `fetch` à un SDK, pour éviter une dépendance.
- Types de requête et de réponse définis dans `types.ts`.
- Valider les entrées, limiter leur taille, fixer un délai maximal, vérifier la forme de la réponse de l'IA avant de l'utiliser.
- **Repli obligatoire sans IA** (contenu pré-écrit dans `data/`) si la clé manque, si l'API échoue ou si le réseau tombe. La démo doit toujours fonctionner.
- Tout contenu inventé par l'IA doit être clairement révélé comme faux.

### Casino

- Jetons fictifs : aucun paiement, achat ni gain réel.
- Un visiteur sans jetons doit pouvoir continuer (jetons offerts), et rien ne pousse à jouer sans fin.

### Accessibilité et ergonomie

- Tout est utilisable au clavier, avec un focus visible.
- Balises sémantiques, `label` sur les champs, `alt` sur les images.
- Résultats annoncés avec `aria-live` ; aucune information transmise par la couleur seule.
- Animations réduites ou coupées avec `prefers-reduced-motion`.
- Sons désactivés par défaut, avec un bouton pour les activer.
- Contrastes suffisants ; affichage correct dès 360 px de large.
- États de chargement, d'erreur et vide prévus pour chaque écran.

## 7. Travail à deux

| Développeur | Zone suggérée |
|---|---|
| Dev A : à compléter | Interface : page, widget, composants, animations, accessibilité |
| Dev B : à compléter | IA et logique : routes API, prompts, jetons, données, repli |

- Définir **d'abord** ensemble `types.ts` : c'est le contrat entre les deux.
- Claude ne modifie pas la zone de l'autre développeur sans que son utilisateur le demande ; il signale que l'autre doit être prévenu.

### Git (réservé aux humains, avec GitHub Desktop)

- Branche commune : `defi-1`. Éventuelles sous-branches : `defi-1-<sujet>` (Git refuse `defi-1/<sujet>` tant que `defi-1` existe).
- Petits commits fréquents (`defi-1: …`) et synchronisation fréquente.
- Récupérer `main` après chaque annonce de changement commun. Jamais de push forcé.

## 8. Méthode de travail de Claude

1. Lire les quatre fichiers (section 0.1).
2. Lire le code existant concerné avant d'écrire.
3. Annoncer les fichiers qui seront touchés.
4. En cas de doute sur le sujet, le concept ou le périmètre : **demander**, ne pas supposer.
5. Avancer par petites étapes testables, sans refonte non demandée.
6. Vérifier chaque fonctionnalité contre la section 2.

## 9. Commandes autorisées

```bash
npm ci
npm run dev
npm run lint
npm run build
```

`npm install <paquet>` et `npx shadcn@latest add` exigent l'accord de l'équipe. **Aucune commande `git` ni `gh`.**

## 10. Définition de « terminé »

- [ ] Les quatre fichiers de la section 0.1 sont respectés.
- [ ] Seuls des fichiers du défi 1 ont changé (règle 0.3), ou chaque exception a été acceptée.
- [ ] `README.md` n'a pas été touché.
- [ ] `npm run lint` et `npm run build` passent ; sinon, l'erreur est rapportée telle quelle.
- [ ] La fonctionnalité a été essayée dans le navigateur, défi activé **et** désactivé.
- [ ] Clavier, mobile et repli sans IA vérifiés si la tâche les concerne.
- [ ] La section 11 est à jour.
- [ ] La liste des fichiers touchés est donnée au développeur.
- [ ] **Aucune commande Git n'a été exécutée.**

## 11. Plan, avancement et décisions

- [ ] Choisir le concept (section 3)
- [ ] Choisir le fournisseur d'IA
- [ ] Répartir les rôles (section 7)
- [ ] S'accorder avec l'équipe thème (section 5)
- [ ] Remplir le manifeste
- [ ] Écrire les types et les données de test
- [ ] Mécanique de jeu jouable sans IA
- [ ] Route API IA et repli
- [ ] Page `/defis/defi-1` et widget
- [ ] Intégration dans les pages du musée
- [ ] Passe accessibilité et mobile
- [ ] Références casino supplémentaires (bonus)
- [ ] Démo en ligne (bonus, décision d'équipe)

### Décisions prises

- 03/12 : Claude Code n'utilise jamais Git ; gestion manuelle avec GitHub Desktop.
- 03/12 : `README.md` n'est jamais modifié ; Claude ne touche qu'aux fichiers du défi 1.
