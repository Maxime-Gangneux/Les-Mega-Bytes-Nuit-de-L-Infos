---
name: greenskill-analyser
description: Analyse d'éco-conception du code — détecte les structures qui surconsomment CPU, mémoire, entrées/sorties, réseau, base de données ou GPU (concaténation de chaînes en boucle au lieu d'un StringBuilder, appels web ou requêtes SQL dans une boucle / N+1, LINQ ou ORM mal utilisés, allocations dans une boucle de rendu, polling, assets trop lourds…), propose les correctifs et chiffre le gain contre le coût en tokens. Utiliser dès que l'utilisateur dit « réduis la consommation de… », « optimise l'impact écologique / énergétique », « code plus sobre / green / éco-conçu », « trouve ce qui consomme », ou appelle /greenskill-analyser. Langages : C#, Java, Kotlin, JavaScript/TypeScript, Python, PHP, Go, Ruby, SQL, HTML/CSS.
---

# GreenSkill — analyser et réduire la consommation du code

Objectif : trouver les structures de code qui gaspillent des ressources, les **classer par impact réel**,
les corriger sans changer le comportement, **mesurer** le gain et le comparer au **coût en tokens** de
l'analyse. Le skill doit lui-même être sobre : on ne lit pas tout le dépôt, on cible.

Chemins : `SKILL_DIR` = dossier de ce fichier (ex. `.claude/skills/greenskill-analyser`).

## Modes

| Demande | Ce que tu fais |
|---|---|
| `/greenskill-analyser [cible]`, « analyse la conso de… » | Étapes 1 → 4 : rapport priorisé, **sans modifier le code** |
| « réduis la consommation de [cible] », « optimise… » | Étapes 1 → 7 : analyse, correction, mesure, bilan (voir aussi le skill `greenskill-corriger`) |
| « fais le bilan / combien ça a coûté » | Étape 7 seulement |

Sans cible précise : demander (ou prendre le dossier courant) et annoncer le périmètre retenu.

## Étape 1 — Cadrer (30 s, pas de lecture de code)

Établir en une phrase chacun : périmètre (fichier, dossier, fonction), langage(s), **contexte
d'exécution** (appelé par requête HTTP ? batch nocturne ? boucle de rendu 60 fois/s ? une fois au
démarrage ?) et volume (taille des collections, nombre d'utilisateurs). Le même défaut vaut
« critique » dans une boucle de rendu et « négligeable » dans un script lancé une fois par mois.

## Étape 2 — Pré-filtre automatique (zéro token d'IA)

```bash
python3 SKILL_DIR/scripts/greenscan.py <cible> --min moyenne --contexte 3
# gros dépôt : --format json > /tmp/greenscan.json   ·   un langage : --lang cs
# toutes les règles : --regles
```

Le scanner (bibliothèque standard Python, aucune dépendance) repère ~70 motifs dans 10 langages, sait
s'ils sont **dans une boucle** et **dans une boucle de rendu** (update/animate/render/tick…) et
remonte la sévérité en conséquence. Il signale aussi les fichiers lourds (images, vidéos, polices,
modèles 3D). Son en-tête indique l'économie de lecture (lignes à relire vs total) : **à reporter dans
le bilan**.

Si Python est absent : `grep -rnE` avec les motifs de `references/` sur les fichiers de la cible.

## Étape 3 — Qualifier chaque constat (lecture ciblée)

Pour chaque constat de sévérité haute puis moyenne : lire **uniquement** le contexte (±15 lignes, outil
Read avec offset/limit), jamais le fichier entier sauf s'il est court. Décider :

- **Vrai positif** : le motif s'exécute réellement souvent, sur un volume non trivial.
- **Faux positif** : boucle sur 2–3 éléments littéraux, code d'initialisation exécuté une fois, chaîne
  qui n'est pas une chaîne, `fetch` qui est en fait en parallèle, etc. → l'écarter, en une ligne.
- **À mesurer** : doute sur le volume → le noter, proposer une mesure.

Puis compléter avec ce que le scanner **ne peut pas voir** : charger la fiche du langage concerné
(`references/regles-<langage>.md`) et la fiche transverse `references/regles-architecture.md`, et
parcourir les **chemins chauds** (points d'entrée HTTP, boucles principales, tâches planifiées) à la
recherche de : complexité algorithmique, absence de cache, sur-récupération de données (SELECT *, pas
de pagination, champs inutiles), énumérations multiples, chargements paresseux N+1 d'ORM, polling,
payloads non compressés, fuites mémoire (écouteurs, timers, caches sans borne).

Pour le web / la 3D : `references/regles-web-3d.md` (poids des assets, rendu, draw calls, GPU).

## Étape 4 — Rapport d'analyse

Prioriser par **impact = coût unitaire × fréquence × volume**, pas par nombre d'occurrences.
Format (tableau, puis détail des 3 à 5 points majeurs avec extrait avant/après) :

```markdown
| # | Fichier:ligne | Problème | Ressource | Fréquence | Impact | Correctif | Effort |
|---|---|---|---|---|---|---|---|
| 1 | Services/Export.cs:42 | Concaténation de string dans foreach (10k lignes) | CPU+mémoire | chaque export | Élevé | StringBuilder | 5 min |
```

Terminer par : constats écartés (faux positifs, une ligne chacun), et tokens consommés jusqu'ici si
connus. **En mode analyse, s'arrêter là** et proposer la correction.

**Avant de corriger : estimer le retour sur investissement.** Pour chaque correctif envisagé, ordre de
grandeur du gain annuel (gain par exécution × exécutions/an × nombre d'instances) comparé au coût
probable de l'intervention en tokens (une correction + mesure ≈ quelques dizaines de milliers de
tokens). Si le gain énergétique ne compensera pas le coût avant plusieurs années, **le dire** : ne
corriger que si un autre bénéfice le justifie (fiabilité, latence, coût cloud, passage à l'échelle) ou
si le correctif est trivial. Exemple : un `new HttpClient()` corrigé dans une vérification de santé ne
rembourse l'analyse qu'en ~4 ans sur une instance — son vrai gain est la fiabilité (500 connexions TCP → 5).

## Étape 5 — Corriger (mode réduction)

Règles impératives :

1. **Comportement identique.** Même sortie, mêmes effets de bord, même ordre si l'ordre compte.
   Lancer les tests existants avant et après ; s'il n'y en a pas, écrire un petit test de
   non-régression ou comparer les sorties avant/après.
2. **Diff minimal**, un type de correctif à la fois, pas de reformatage ni de renommage gratuit.
3. **Ne pas dégrader la qualité perçue** (visuel, précision, UX) au nom de la sobriété sans l'accord
   explicite de l'utilisateur : proposer, ne pas imposer (ex. compression d'images avec perte,
   résolution réduite, suppression d'effets).
4. **Pas de nouvelle dépendance** sans accord. Préférer l'API standard du langage.
5. Commencer par les corrections **à fort impact et faible risque** (StringBuilder, requête hors
   boucle, index Set/Map, Any() au lieu de Count()), finir par les refontes.
6. Chaque correctif est commenté s'il n'est pas évident (une ligne : pourquoi c'est plus sobre).

## Étape 6 — Mesurer

Toujours mesurer au moins le correctif principal. Détails et outils par langage : `references/mesure.md`.

```bash
# commande avant/après : temps, CPU, mémoire, énergie (RAPL si lisible, sinon estimation CPU×W)
python3 SKILL_DIR/scripts/mesurer.py --avant "<cmd version d'origine>" --apres "<cmd optimisée>" -n 10 --json mesure.json
```

Pour isoler une fonction : écrire un micro-benchmark (BenchmarkDotNet, JMH, pytest-benchmark /
timeit, tinybench / `node --cpu-prof`) dans un dossier temporaire, avec la version avant et la
version après côte à côte. Pour le web : poids transféré, nombre de requêtes, Lighthouse.

## Étape 7 — Bilan coût en tokens vs gain

Relever les tokens de la session (`/cost` dans Claude Code, ou `npx ccusage`), puis :

```bash
python3 SKILL_DIR/scripts/bilan.py --tokens-entree <N> --tokens-sortie <N> --cache-lu <N> \
  --gain-joules <J économisés par exécution> --executions-jour <N>
```

Le script donne le coût en $ et en Wh (fourchette d'hypothèses), le gain annuel, et le **seuil de
rentabilité** (nombre d'exécutions / jours avant que l'économie compense l'analyse). Toujours
présenter les hypothèses comme telles. Modèle de restitution complet : `references/rapport-type.md`.

## Sobriété du skill lui-même

- Scanner d'abord, lire ensuite : jamais de lecture intégrale d'un dépôt.
- Contexte limité (±15 lignes) ; Grep plutôt que Read pour vérifier un usage.
- Charger **une seule** fiche de règles par langage présent, pas toutes.
- S'arrêter quand les gains restants sont marginaux (sévérité basse, code froid) et le dire.
- Indiquer à la fin les tokens consommés et le rapport gain/coût.

## Fichiers

| Fichier | Contenu |
|---|---|
| `scripts/greenscan.py` | Pré-filtre statique multi-langage (`--regles` pour la liste) |
| `scripts/mesurer.py` | Mesure avant/après : temps, CPU, mémoire, énergie RAPL |
| `scripts/bilan.py` | Coût en tokens vs gain, seuil de rentabilité, CO₂e |
| `scripts/autotest.py` | Vérifie le scanner sur `exemples/` (rappel et faux positifs) |
| `references/regles-csharp.md` | C# / .NET : chaînes, LINQ, EF Core, async, allocations, HttpClient… |
| `references/regles-java-kotlin.md` | Java / Kotlin : chaînes, streams, JDBC/JPA, boxing, regex… |
| `references/regles-js-ts.md` | JavaScript / TypeScript, Node, React / Next.js |
| `references/regles-python.md` | Python : chaînes, structures, pandas/NumPy, I/O, réseau |
| `references/regles-php-sql.md` | PHP, SQL et ORM : N+1, index, pagination, sur-récupération |
| `references/regles-web-3d.md` | Front-end, assets, réseau, rendu 3D / WebGL / three.js |
| `references/regles-architecture.md` | Transverse : cache, lots, polling, compression, logs, tâches planifiées |
| `references/mesure.md` | Méthodes et outils de mesure par langage, pièges |
| `references/rapport-type.md` | Modèle de restitution (projet open source, tokens vs gain) |
| `exemples/` | Code volontairement énergivore par langage (démo + autotest) |
| `demo/` | Paires avant/après exécutables pour `mesurer.py` |
| `evaluations/eshoponweb/` | Évaluation complète sur un projet open source (C#) : rapport, patch, benchmark reproductible |
