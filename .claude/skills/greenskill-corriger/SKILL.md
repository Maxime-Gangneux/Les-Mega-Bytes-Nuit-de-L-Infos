---
name: greenskill-corriger
description: Réduit la consommation de ressources d'une portion de code (CPU, mémoire, E/S, réseau, base de données, GPU) en appliquant des correctifs d'éco-conception sans changer le comportement, puis mesure le gain avant/après et le compare au coût en tokens. Utiliser quand l'utilisateur dit « réduis la consommation de [fichier/fonction/module] », « rends ce code plus sobre / plus green », « corrige ce qui consomme », « applique les correctifs GreenSkill », ou appelle /greenskill-corriger. Pour un simple diagnostic sans modification, utiliser greenskill-analyser.
---

# GreenSkill — corriger et prouver le gain

Ce skill applique la méthode de `greenskill-analyser` jusqu'au bout. Ses outils et catalogues sont
dans le dossier voisin : `ANALYSER = <dossier de ce skill>/../greenskill-analyser`.

## Déroulé

1. **Cadrer** la cible (fichier, fonction, module) et son contexte d'exécution (fréquence, volume).
   Si la cible est vague (« le projet »), commencer par l'analyse puis demander quels points corriger.
2. **Détecter** : `python3 ANALYSER/scripts/greenscan.py <cible> --min moyenne --contexte 3`, puis
   qualifier chaque constat en lisant seulement son contexte. Charger la fiche du langage
   `ANALYSER/references/regles-<langage>.md` pour les correctifs types.
3. **Référence avant correction** :
   - lancer les tests existants et noter le résultat ;
   - préparer la mesure : une commande reproductible ou un micro-benchmark (voir
     `ANALYSER/references/mesure.md`) ; conserver la version d'origine (copie temporaire ou `git stash`/commit)
     pour pouvoir mesurer « avant ».
4. **Corriger**, un type de correctif à la fois, du plus rentable au moins rentable :

   | Priorité | Exemples |
   |---|---|
   | 1. Fort gain, faible risque | StringBuilder/join, Any() au lieu de Count(), Set/Map au lieu de recherche linéaire, regex/serializer/HttpClient statiques, requête sortie de la boucle |
   | 2. Fort gain, risque moyen | N+1 → jointure/Include, appels réseau en lot, cache, pagination, parallélisme borné |
   | 3. Refonte | changement d'algorithme, d'architecture, de format de données |

   Contraintes : comportement identique (mêmes sorties, même ordre si significatif, mêmes erreurs),
   diff minimal, pas de nouvelle dépendance sans accord, **pas de dégradation de qualité perçue**
   (visuel, précision, UX) sans accord explicite, commentaire d'une ligne si le correctif n'est pas évident.
5. **Vérifier** : tests verts ; sinon comparer les sorties avant/après sur des données représentatives.
   Si un correctif casse quelque chose, l'annuler plutôt que de forcer.
6. **Mesurer** : `python3 ANALYSER/scripts/mesurer.py --avant "<cmd>" --apres "<cmd>" -n 10`, ou le
   micro-benchmark du langage. Rapporter temps, CPU, mémoire/allocations, énergie (mesurée ou estimée,
   le préciser).
7. **Bilan** : tokens de la session (`/cost`), puis
   `python3 ANALYSER/scripts/bilan.py --tokens-entree … --tokens-sortie … --cache-lu … --gain-joules … --executions-jour …`.

## Rendu final

```markdown
## Réduction de consommation — <cible>
| # | Correctif | Fichier | Gain mesuré | Risque | Tests |
|---|---|---|---|---|---|
| 1 | Concaténation → StringBuilder | Export.cs:42 | CPU −96 %, alloc −99 % | faible | ✅ 48/48 |

Coût de l'intervention : <tokens> (<$>, <Wh fourchette>) — rentabilisé après <N exécutions>.
Non corrigé (et pourquoi) : …
```

Toujours terminer par ce qui n'a **pas** été mesuré ou vérifié, et par les hypothèses utilisées.
