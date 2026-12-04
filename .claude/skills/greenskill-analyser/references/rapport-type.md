# Modèle de restitution GreenSkill

À produire à la fin d'une analyse/réduction, notamment pour évaluer le skill sur un projet open source.

## Méthode conseillée pour un projet open source
1. Choisir un projet actif et de taille raisonnable dans le langage visé, avec une suite de tests
   (ex. une bibliothèque C#/Java/Python populaire, un site Next.js). Noter le commit exact (`git rev-parse HEAD`).
2. Lancer les tests avant toute modification (référence).
3. `greenscan.py` sur le dépôt → nombre de constats, économie de lecture.
4. Qualification par Claude (faux positifs écartés) → liste priorisée.
5. Corriger les 3 à 5 constats majeurs, tests verts.
6. Mesurer chaque correctif (micro-benchmark ou `mesurer.py`).
7. Relever les tokens (`/cost`) → `bilan.py`.
8. Optionnel : proposer les correctifs en pull request au projet (effet réel !).

## Gabarit

```markdown
# GreenSkill — <projet> (<langage>, commit <sha>)

## Synthèse
- Constats : <N> détectés par le scanner, <M> confirmés, <K> faux positifs écartés.
- Corrigés : <C> (tests : <résultat>).
- Gain principal : <ex. export CSV −97 % de CPU, −80 % de mémoire>.
- Coût de l'analyse : <tokens entrée/sortie/cache> = <$>, <Wh fourchette>.
- Rentabilisé après : <N exécutions / X jours> (hypothèses ci-dessous).

## Détection
| Règle | Détectés | Confirmés | Faux positifs |
|---|---|---|---|
Économie de lecture du pré-filtre : <lignes relues> / <lignes totales> (<%>).

## Correctifs
### 1. <titre> — `<fichier:ligne>`
Avant / après (extrait), pourquoi c'est plus sobre, risque, tests.
| Mesure | Avant | Après | Gain |
|---|---|---|---|
| Temps | | | |
| CPU | | | |
| Mémoire / allocations | | | |
| Énergie (J) | | | |

## Coût en tokens vs gain
<sortie de bilan.py>

## Limites
- Estimations utilisées (W/cœur, Wh/token, mix électrique) et leur source.
- Ce que le scanner ne voit pas (architecture, données réelles), faux positifs connus.
```

## Indicateurs à mettre en avant
- **Taux de vrais positifs** du scanner (confirmés / détectés) et **rappel** sur `exemples/`
  (`python3 scripts/autotest.py`).
- **Économie de lecture** : tokens relus grâce au pré-filtre vs lecture intégrale.
- **Seuil de rentabilité** : au bout de combien d'exécutions l'énergie économisée dépasse celle de
  l'analyse.
- **Gain absolu annualisé** (kWh/an, Go transférés/an) plutôt que le seul pourcentage.
