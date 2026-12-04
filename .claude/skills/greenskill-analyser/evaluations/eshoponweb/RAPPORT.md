# GreenSkill — évaluation sur eShopOnWeb (C# / ASP.NET Core 8)

- Projet : [dotnet-architecture/eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb), l'application de référence de Microsoft pour ASP.NET Core (EF Core, Blazor, API).
- Commit analysé : `4da8212117e87d808d4bbc7da6286fd2147ce606` (13/01/2025).
- Environnement : Linux, .NET SDK 8.0.134, Release.
- Fichiers joints : `correctifs.patch` (diff appliqué), `bench/` (micro-benchmark reproductible), `mesure-http.json`, `bilan-eshop.json`.

## Synthèse

| | Résultat |
|---|---|
| Lignes analysées | 10 047 (231 fichiers, hors tests et bibliothèques tierces) |
| Économie de lecture du pré-filtre | ~435 lignes relues au lieu de 10 047 (−96 %, ≈ 5 k tokens au lieu de ≈ 120 k) |
| Constats de sévérité haute ou moyenne | 1re passe : 20 dont 7 vrais (précision 35 %) · après affinage des règles : 8 dont 7 vrais (88 %), puis 7/7 |
| Corrigés | 6 occurrences dans 2 correctifs (+1 ligne d'enregistrement), 4 fichiers |
| Tests | 74/74 verts (44 unitaires, 3 d'intégration, 12 fonctionnels, 15 API) + vérification manuelle `/health` → Healthy |
| Gain principal | Vérifications de santé : 500 → 5 connexions TCP pour 500 appels, −35 % de CPU |

## 1. Détection

`greenscan.py . --sans-tests --min moyenne` sur la version d'origine :

| Constat | Règle | Verdict |
|---|---|---|
| `Web/HealthChecks/ApiHealthCheck.cs:24` `new HttpClient()` | CS-HTTPCLIENT-NEW | ✅ vrai, corrigé |
| `Web/HealthChecks/HomePageHealthCheck.cs:25` `new HttpClient()` | CS-HTTPCLIENT-NEW | ✅ vrai, corrigé |
| `BlazorAdmin/Services/CatalogItemService.cs:72,73,91,92` `brands.FirstOrDefault(...)` par article | GEN-RECHERCHE-LINEAIRE-BOUCLE | ✅ vrai (faible volume), corrigé |
| `Web/wwwroot/images/main_banner.png` 712 Ko | ASSET-LOURD | ✅ vrai, **non corrigé** (voir §4) |
| `ApplicationCore/Specifications/CatalogItemsSpecification.cs:12` `ids.Contains(c.Id)` dans `Query.Where` | GEN-RECHERCHE-LINEAIRE-BOUCLE | ❌ faux positif : traduit en SQL `IN (...)` → règle affinée |

Sévérité basse, non traitée : 6 `LogInformation($"...")` (CS-LOG-INTERPOLATION, coût réel faible) et
14 lectures EF potentiellement suivies (CS-EF-SANS-NOTRACKING, à vérifier une par une).

### Faux positifs de la 1re passe → améliorations du skill
L'évaluation a servi à corriger le scanner. Chaque cas est ajouté à `exemples/FauxPositifs.cs` pour
éviter toute régression (`autotest.py` : 51/51, 0 faux positif).

| Faux positif rencontré | Nb | Correction de la règle |
|---|---|---|
| `.Result` juste après `await Task.WhenAll(...)` (tâche déjà terminée) | 9 | ignoré si `WhenAll` dans les 8 lignes précédentes |
| `using Ardalis.Result;` pris pour `.Result` | 2 | lignes `using` exclues |
| `FirstOrDefault` sur une `List` en mémoire classé « requête BDD » | 4 | BDD seulement sur un DbContext, un dépôt ou une méthode `…Async` ; sinon reclassé en recherche linéaire |
| `AddScoped(sp => new HttpClient {...})` (pattern Blazor recommandé) | 1 | enregistrement dans le conteneur exclu |
| Recherche dans une chaîne (`IndexOf('}')`, `Contains(x, StringComparison…)`), vu sur Humanizer | ~30 | exclue de la règle « recherche dans une collection » |
| jQuery embarqué dans `wwwroot/lib` | ~20 | dossiers et fichiers de bibliothèques tierces ignorés |
| `Query.Where(c => ids.Contains(c.Id))` (EF → SQL) | 1 | `Query.` et `IQueryable` exclus |

## 2. Correctifs

### 2.1 Vérifications de santé : `new HttpClient()` → `IHttpClientFactory`
```csharp
// Avant (à chaque vérification)
var client = new HttpClient();
var response = await client.GetAsync(myUrl);
// Après
var client = _httpClientFactory.CreateClient();          // pool de connexions partagé
using var response = await client.GetAsync(myUrl, cancellationToken);
```
Plus `builder.Services.AddHttpClient();` dans `Program.cs`. Les vérifications tournent en continu en
production (sonde de l'orchestrateur ou du répartiteur de charge toutes les 10 à 30 s). Avant le
correctif, chaque appel ouvrait une nouvelle connexion TCP (et TLS en HTTPS), et ni la réponse ni le
client n'étaient libérés.

Mesure : `bench/`, 500 vérifications contre un serveur HTTP local avec keep-alive, 5 exécutions,
médiane. Pas de TLS, donc le gain réel en HTTPS est supérieur.

| | Avant | Après | Gain |
|---|---|---|---|
| Connexions TCP ouvertes (comptées par le serveur) | 500 | 5 | **−99 %** |
| Temps total | 306.9 ms | 237.5 ms | −22.6 % |
| CPU | 435.8 ms | 282.5 ms | **−35.2 %** |
| Énergie (estimation 10 W × CPU) | 4.36 J | 2.83 J | −35.2 % |

### 2.2 Association marque/type : `FirstOrDefault` par article → dictionnaires
Recherche linéaire O(n × m) remplacée par deux `Dictionary` construits une fois (O(n + m)). `TryAdd`
garde le premier élément en cas de doublon, comme `FirstOrDefault`.

| Articles × marques | Avant (µs / alloc.) | Après (µs / alloc.) | Facteur |
|---|---|---|---|
| 10 × 5 (taille réelle d'une page) | 1.18 µs / 2 320 o | 0.35 µs / 656 o | ×3.4 |
| 100 × 10 | 20.5 µs / 23 200 o | 1.8 µs / 880 o | ×11 |
| 1 000 × 100 | 1 217 µs / 232 Ko | 44 µs / 6 Ko | ×28 |
| 10 000 × 1 000 | 111 ms / 2.3 Mo | 2.8 ms / 62 Ko | ×40 |

## 3. Coût en tokens vs gain

Tokens : **estimation** pour cette évaluation (pré-filtre, lecture ciblée, correctifs, benchmark, rapport),
à remplacer par la valeur de `/cost` : 150 k en entrée, 25 k en sortie, 1,5 M lus en cache. Cela représente 1,27 $ et 8 à 80 Wh (hypothèses de `bilan.py`).

| Correctif | Gain | Rentabilisé après |
|---|---|---|
| Vérifications de santé, 1 instance, 1 appel `/health` toutes les 10 s | 0,0061 J par appel → 0,01 kWh/an | ~1 630 jours (fourchette 540 à 5 400) |
| … flotte de 50 instances | 50 fois plus | ~33 jours (11 à 110) |
| Association marque/type | < 1 µs par page à la taille réelle | négligeable : intérêt seulement si les catalogues grossissent |

**Conclusion honnête.** Sur ce projet, déjà soigné, les gains énergétiques sont faibles en absolu. Le
correctif HttpClient se justifie surtout par la fiabilité (épuisement de sockets) et passe à l'échelle
avec le nombre d'instances. Le pré-filtre, lui, est rentable immédiatement : il évite de relire 96 %
du code. D'où la règle ajoutée au skill : **estimer le retour sur investissement avant de corriger.**

## 4. Non corrigé

- `main_banner.png` (1920 × 258, 712 Ko), servie à chaque visite de la page d'accueil :
  WebP sans perte → 537 Ko (−25 %, image identique) ; WebP qualité 85 → 40 Ko (−94 %, avec perte, à
  valider visuellement). Non appliqué : toute perte de qualité doit être validée par l'équipe du
  projet. Gain : ~175 à 670 Ko par visite.
- Les journaux interpolés et les lectures EF suivies (sévérité basse) n'ont pas été mesurés.

## Reproduire
```bash
git clone https://github.com/dotnet-architecture/eShopOnWeb && cd eShopOnWeb && git checkout 4da8212
python3 <skill>/scripts/greenscan.py . --sans-tests --min moyenne
git apply <skill>/evaluations/eshoponweb/correctifs.patch && dotnet build -c Release && dotnet test
cd <skill>/evaluations/eshoponweb/bench && dotnet build -c Release
dotnet bin/Release/net8.0/Bench.dll serveur &      # serveur local avec keep-alive (port 5099)
python3 <skill>/scripts/mesurer.py --avant "dotnet bin/Release/net8.0/Bench.dll http-avant 500" \
                                   --apres "dotnet bin/Release/net8.0/Bench.dll http-apres 500" -n 5
for n in 10 100 1000 10000; do dotnet bin/Release/net8.0/Bench.dll lookup-avant $n; dotnet bin/Release/net8.0/Bench.dll lookup-apres $n; done
```
