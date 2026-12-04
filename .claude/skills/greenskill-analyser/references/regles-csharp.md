# Règles d'éco-conception — C# / .NET

Format : **ID** — symptôme · pourquoi ça consomme · correctif · gain typique · quand ne pas corriger.
Les ID préfixés `GEN-`/`CS-` sont détectés par `greenscan.py` ; les autres demandent une lecture.

## 1. Chaînes de caractères

**GEN-STR-CONCAT-BOUCLE** — `s += …` dans `for`/`foreach`/`while`.
Les `string` sont immuables : chaque `+=` alloue une nouvelle chaîne et recopie tout → O(n²) en CPU et
en mémoire, forte pression sur le GC.
```csharp
// Avant                                   // Après
string csv = "";                           var sb = new StringBuilder(capacity: lignes.Count * 32);
foreach (var l in lignes)                  foreach (var l in lignes)
    csv += l.Id + ";" + l.Total + "\n";        sb.Append(l.Id).Append(';').Append(l.Total).Append('\n');
                                           string csv = sb.ToString();
```
Alternative : `string.Join("\n", lignes.Select(...))`, `string.Create`, ou écrire directement dans un
`StreamWriter` si le résultat part dans un fichier/une réponse HTTP (aucune chaîne intermédiaire).
Gain : ×10 à ×1000 selon n. Ne pas corriger : moins de ~5 concaténations, hors boucle (le compilateur
utilise déjà `string.Concat`).

**CS-STRING-FORMAT-BOUCLE** — `ToLower()`/`ToUpper()` pour comparer, `string.Format` dans une boucle.
Alloue une copie à chaque appel. → `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)`,
`a.AsSpan().SequenceEqual(...)`, `StartsWith(x, StringComparison.Ordinal)`.

**Substring / Split en boucle** — chaque appel alloue. → `ReadOnlySpan<char>`, `MemoryExtensions.Split`
(.NET 8+), `IndexOf` + slicing de span.

**CS-LOG-INTERPOLATION** — `_logger.LogDebug($"Commande {id}")` : la chaîne est construite même si le
niveau Debug est désactivé. → message template `_logger.LogDebug("Commande {Id}", id)` ou
`[LoggerMessage]` source-généré (zéro allocation quand désactivé).

## 2. LINQ

**CS-LINQ-COUNT** — `liste.Count() > 0` : énumère toute la séquence (et sur EF, `SELECT COUNT(*)`).
→ `Any()` (s'arrête au premier) ; sur `List<T>`/tableau, la propriété `.Count`/`.Length` (O(1)).

**CS-LINQ-WHERE-TERMINAL** — `Where(p).First()` → `First(p)` ; `Where(p).Count()` → `Count(p)`.

**CS-TOLIST-PREMATURE** — `db.Commandes.ToList().Where(...)` : charge **toute la table** en mémoire puis
filtre en C#. → composer d'abord, matérialiser à la fin : `db.Commandes.Where(...).ToList()`.
Gain : énorme (réseau + mémoire + CPU base).

**CS-ENUM-MULTIPLE** — un `IEnumerable<T>` différé parcouru plusieurs fois (`Count()` puis `foreach`) :
la requête est rejouée à chaque fois (y compris un appel BDD). → `ToList()` une fois si on parcourt
plusieurs fois ; à l'inverse, ne pas `ToList()` si on ne parcourt qu'une fois.

**Recherche dans une liste dans une boucle** (`GEN-RECHERCHE-LINEAIRE-BOUCLE`) —
`foreach (var c in commandes) if (clients.Any(x => x.Id == c.ClientId))` → O(n×m).
→ `var ids = clients.Select(x => x.Id).ToHashSet();` puis `ids.Contains(c.ClientId)` ;
`ToDictionary` / `ToLookup` pour les jointures.

**OrderBy(...).First()** → `MinBy`/`MaxBy` (.NET 6+) : O(n) au lieu de O(n log n).

## 3. Entity Framework Core / ADO.NET

**GEN-BDD-BOUCLE (N+1)** — `foreach (var c in commandes) { var client = db.Clients.Find(c.ClientId); }`
→ une seule requête : `Include(c => c.Client)`, ou `Where(x => ids.Contains(x.Id))` puis dictionnaire.

**Chargement paresseux (lazy loading) N+1** — proxies de lazy loading + accès à une navigation dans une
boucle = une requête par élément. → `Include`/`ThenInclude`, ou projection `Select(new { ... })`.

**SaveChanges dans une boucle** → ajouter tout (`AddRange`) puis **un** `SaveChanges()` ; gros
volumes : `ExecuteUpdate`/`ExecuteDelete` (EF 7+) ou bulk insert.

**CS-EF-SANS-NOTRACKING** — lectures seules suivies par le change tracker (mémoire + CPU).
→ `AsNoTracking()` ; mieux : projeter `Select(x => new Dto(x.Id, x.Nom))` (moins de colonnes lues).

**Sur-récupération** — entités complètes chargées pour afficher 2 champs, pas de pagination.
→ projection, `Skip/Take` (ou pagination par clé), `AsAsyncEnumerable()` pour du streaming.

**Requêtes non paramétrées / non compilées dans un chemin chaud** → `EF.CompileQuery` pour les requêtes
répétées très souvent.

## 4. Asynchronisme et réseau

**CS-HTTPCLIENT-NEW** — `new HttpClient()` par appel : nouvelle connexion TCP/TLS à chaque fois,
sockets en TIME_WAIT (épuisement). → `IHttpClientFactory` (`services.AddHttpClient<T>()`) ou une
instance statique partagée avec `PooledConnectionLifetime`.

**GEN-HTTP-BOUCLE** — un appel web par élément. → endpoint de lot (`POST /prix/lot`), cache
(`IMemoryCache`/`HybridCache`), ou parallélisme borné :
```csharp
await Parallel.ForEachAsync(ids, new ParallelOptions { MaxDegreeOfParallelism = 8 },
    async (id, ct) => resultats[id] = await client.GetFromJsonAsync<Prix>($"prix/{id}", ct));
```
**CS-ASYNC-BLOQUANT** — `.Result`, `.Wait()`, `GetAwaiter().GetResult()` : bloque un thread du pool
(famine, threads supplémentaires créés). → `await` de bout en bout.

**GEN-SLEEP-POLLING** — `while (!fini) { await Task.Delay(1000); verifier(); }` → événement
(`TaskCompletionSource`, `Channel<T>`), SignalR, webhook, ou backoff exponentiel.

## 5. Allocations et mémoire

**CS-LIST-SANS-CAPACITE-BOUCLE** — `new List<T>()` puis des milliers d'`Add` : réallocations ×2
successives. → `new List<T>(n)` quand n est connu ; `Clear()` et réutiliser au lieu de recréer.

**Boxing** — `ArrayList`, `object` dans des collections, `string.Format("{0}", int)`, enum en clé de
`Dictionary` sans comparer adapté (anciens runtimes). → génériques, `int.ToString()`, `Span`.

**Gros tableaux temporaires** → `ArrayPool<T>.Shared.Rent/Return`, `stackalloc` pour les petits buffers.

**Closures dans un chemin chaud** — lambda capturant une variable dans une boucle chaude = allocation
par appel. → lambda `static`, passer l'état en paramètre.

**CS-GC-COLLECT** — `GC.Collect()` manuel : pause complète, presque toujours contre-productif.

**IDisposable non libéré** — `FileStream`, `SqlConnection`, `HttpResponseMessage` sans `using` →
fuites de handles/mémoire. → `using var`.

**Événements non désabonnés / caches statiques sans borne** → fuites. → désabonner, `MemoryCache` avec
`SizeLimit`/expiration.

## 6. Exceptions, regex, sérialisation

**CS-EXCEPTION-CONTROLE** — `try { int.Parse(s) } catch (FormatException)` : une exception coûte ~10–50 µs
(pile capturée). → `int.TryParse`, `Dictionary.TryGetValue`, `as` + test de null.

**GEN-REGEX-BOUCLE** — `new Regex(...)` ou `Regex.IsMatch(texte, motif)` dans une boucle.
→ `[GeneratedRegex("...")] private static partial Regex MonMotif();` (.NET 7+, compilé à la
compilation) ou `static readonly Regex r = new(..., RegexOptions.Compiled)`.

**GEN-JSON-BOUCLE** — sérialiser élément par élément, `new JsonSerializerOptions()` à chaque appel
(cache de métadonnées perdu !). → options statiques réutilisées, `System.Text.Json` + source generator
(`JsonSerializerContext`), sérialiser le lot en une fois, `Utf8JsonWriter` en flux.

## 7. ASP.NET Core

- **Compression des réponses** absente → `AddResponseCompression()` (Brotli/Gzip) pour JSON/HTML.
- **Pas de cache** sur des données lentes à changer → `OutputCache`, `ResponseCache`, ETag.
- **Pagination absente** sur les endpoints de liste → `?page=&taille=` avec un maximum imposé.
- **Logs** trop verbeux en production (Information sur chaque requête + corps) → niveau `Warning` par
  défaut, échantillonnage.
- **Tâches planifiées** trop fréquentes (`PeriodicTimer` toutes les 5 s pour des données horaires) →
  aligner la fréquence sur le besoin réel.

## Outils .NET utiles

- Mesure : **BenchmarkDotNet** (`[MemoryDiagnoser]` donne les allocations), `dotnet-counters`,
  `dotnet-trace`, PerfView.
- Analyse statique complémentaire : analyseurs Roslyn `CA18xx` (performance), par ex. CA1827 (Any au
  lieu de Count), CA1829, CA1845 (span), CA1860, CA1862 (comparaison sans casse), CA1869 (cache des
  JsonSerializerOptions). Activer : `<AnalysisMode>All</AnalysisMode>` ou `dotnet_analyzer_diagnostic.category-Performance.severity = warning`.
- Règles communautaires : projet **creedengo** (ex-ecoCode, Green Code Initiative) — plugin SonarQube
  d'éco-conception dont s'inspire ce catalogue.
