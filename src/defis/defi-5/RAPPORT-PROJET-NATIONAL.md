# GreenSkill appliqué au projet national : « Bip et le Musée des Étoiles »

Rapport produit en appliquant `/greenskill-analyser` puis `/greenskill-corriger` au code de notre propre
application (dépôt public, donc projet open source), le 4 décembre 2026. La même synthèse est affichée sur
la page `/defis/defi-5` du site.

## 1. Cadrage

| | |
|---|---|
| Périmètre | `src/` : site Next.js (TypeScript/React), jeu 3D three.js (`src/theme/jeu/src/`), 5 défis |
| Contextes d'exécution | requêtes HTTP (routes API), interface React, **boucle de rendu 3D à 60 images/s**, outils hors ligne |
| Commande | `python3 .claude/skills/greenskill-analyser/scripts/greenscan.py src --min moyenne` |

## 2. Pré-filtre automatique (zéro token d'IA)

| Mesure | Valeur |
|---|---|
| Fichiers analysés | 315 (305 JS/TS, 5 CSS, 4 Python, 1 HTML) |
| Lignes | 39 762 |
| Constats (sévérité ≥ moyenne) | 47 : 10 hauts, 37 moyens |
| Lignes relues par l'IA | au plus ≈ 1 450 (47 × ±15 lignes de contexte), soit **3,6 %** du code |

## 3. Qualification (lecture du seul contexte de chaque constat)

| Constats | Verdict | Raison |
|---|---|---|
| `roulette.ts:45` (via `croupier.ts`) : recherche linéaire dans une boucle de 250 000 tours | **Vrai positif, corrigé** | Chemin chaud : chaque ouverture du Croupier IA simule 5 000 parties × 50 tours sur le fil principal du navigateur |
| `Borne.js:585`, `Coffre.js:380`, `Distributeur.js:386` : `new THREE.Vector3` à chaque image | Vrai positif mineur, **non corrigé** | Un seul petit objet par image, seulement pendant une session de borne. Gain négligeable ; corriger impose de recompiler le bundle 3D partagé (risque de conflit pour l'équipe). Retour sur investissement négatif |
| 4 × `sons.ts` : `fetch` dans une boucle | Faux positif | Chargement **unique** et **parallèle** d'une dizaine d'échantillons audio |
| 4 × `AssetLoader.js`, `Museum.js` : `await` dans une boucle | Faux positif | Choix sobre : préchargement en arrière-plan volontairement séquentiel pour ne pas saturer le réseau ; le chargement principal est déjà parallèle (`Promise.all`) |
| `Invites.js:102-103`, `rendu.ts:118` et 26 autres recherches linéaires | Faux positifs | Collections bornées (≤ 40 éléments : chevaux, salles, invites, cases autour d'une salle) ou code hors chemin chaud |
| 3 × `JSON.parse` dans une boucle (`use-copilote.ts`, `brains.ts`, `optimiser-glb.py`) | Faux positif | Lecture d'un flux NDJSON ligne par ligne : c'est le format attendu |
| `optimiser-glb.py`, `export-*.py` (concaténation, regex dans une boucle) | Négligeable | Outils lancés une fois, hors ligne, par un développeur |

## 4. Correctif appliqué

`src/defis/defi-1/jeu4_roulette/lib/croupier.ts`, fonction `simulerAvenir`. La grille de mises ne change
pas pendant la simulation : chaque numéro donne toujours le même résultat. On le calcule une fois pour les
38 cases, au lieu de régler toutes les mises à chacun des 250 000 tours.

```ts
// Avant : 250 000 appels à resoudre(), chacun parcourt toutes les mises et leurs numéros
argent += resoudre(mises, tirerNumero(alea)).variation

// Après : 38 appels, puis une simple lecture de tableau par tour
const variationParNumero = Array.from({ length: NB_CASES }, (_, numero) => resoudre(mises, numero).variation)
argent += variationParNumero[tirerNumero(alea)]
```

Comportement identique : même suite de tirages, et des résultats identiques à la décimale près (chance de
bénéfice, risque de ruine, solde médian) sur la même graine.

## 5. Mesure

Micro-benchmark sur le vrai code (grille de 4 mises, 1 000 jetons, réglages réels, 20 analyses), compilé
avec Rolldown et exécuté par Node 22.

| | Avant | Après | Gain |
|---|---|---|---|
| Temps d'une analyse | 11,45 ms | 1,59 ms | **−86 %** |
| Processus complet (`mesurer.py`, 10 exécutions, démarrage de Node compris) : temps réel | 270,5 ms | 62,9 ms | −77 % |
| CPU | 315,5 ms | 91,7 ms | −71 % |
| Mémoire max | 67,0 Mo | 60,2 Mo | −10 % |
| Énergie (estimée : 10 W × temps CPU) | 3,155 J | 0,917 J | −71 % |

## 6. Bilan : coût en tokens contre gain

`bilan.py --tokens-entree 15000 --tokens-sortie 9000 --cache-lu 420000 --gain-joules 0.0986 --executions-jour 500 --mix france`

| | Valeur |
|---|---|
| Coût de l'intervention | ≈ 0,31 $ ; 2,4 / 7,1 / 23,7 Wh (bas / central / haut) |
| Gain par analyse du croupier | 0,099 J (10 W × 9,86 ms) |
| Rentabilité énergétique, à 500 analyses par jour | après 173 / 519 / 1 731 jours |

Les tokens sont une **estimation** de la part de la session consacrée à cette analyse : à remplacer par la
valeur de `/cost` pour un chiffre exact. Les facteurs tokens → énergie sont des ordres de grandeur, d'où la
fourchette.

**Conclusion honnête.** Sur l'énergie seule, ce correctif ne rembourse l'analyse qu'en un an et demi
environ, et les autres constats ne valaient pas une correction. Son vrai bénéfice est la **fluidité** : le
calcul passe de 11,5 ms à 1,6 ms sur le fil principal, alors qu'une image du musée 3D n'a que 16 ms pour
être dessinée. C'est exactement ce que le skill demande de dire : ne corriger que si le gain le justifie, et
ne pas réécrire un code déjà sobre. Le pré-filtre a permis de ne relire qu'environ 3,6 % du code.

## 7. Deuxième projet open source : eShopOnWeb

Les skills ont aussi été évalués sur [eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb), l'application
de référence de Microsoft pour ASP.NET Core (C#, 10 047 lignes analysées). Rapport complet, patch et benchmark
reproductibles : [`.claude/skills/greenskill-analyser/evaluations/eshoponweb/`](../../../.claude/skills/greenskill-analyser/evaluations/eshoponweb/RAPPORT.md).

| | Résultat |
|---|---|
| Pré-filtre | −96 % de code à relire (≈ 5 k tokens au lieu de ≈ 120 k) |
| Constats | 7 vrais positifs sur 7 après affinage des règles (les faux positifs ont amélioré le scanner) |
| Correctifs | `new HttpClient()` → `IHttpClientFactory` (500 → 5 connexions TCP, −35 % de CPU) ; recherches linéaires → dictionnaires (×28 à 1 000 articles) |
| Tests | 74/74 verts |
| Bilan | ≈ 1,27 $ de tokens ; rentabilisé en ≈ 33 jours sur une flotte de 50 instances |

