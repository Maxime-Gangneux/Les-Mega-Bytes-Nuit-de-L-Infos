# Règles d'éco-conception — Python

## Chaînes
- **GEN-STR-CONCAT-BOUCLE** — `s = s + x` / `s += x` dans une boucle. CPython optimise parfois `+=` sur
  place, mais pas `s = s + a + b`, ni dans d'autres implémentations → O(n²).
  → `"".join(morceaux)`, `io.StringIO`, ou écrire directement dans le fichier.
  Mesuré avec `demo/concat_*.py` (20 000 lignes) : 1,2 s → 20 ms, −98 % de CPU.

## Structures de données
- **PY-LISTE-APPARTENANCE / GEN-RECHERCHE-LINEAIRE-BOUCLE** — `if x in liste` dans une boucle → O(n×m).
  → `ensemble = set(liste)` avant la boucle. Démo `demo/recherche_*.py` : 1,5 s → 24 ms (×60).
- `liste.pop(0)` / `insert(0, x)` en boucle (O(n)) → `collections.deque`.
- Comptage manuel → `collections.Counter` ; regroupement → `defaultdict(list)`.
- **PY-APPEND-BOUCLE** — boucle + `append` simple → compréhension de liste (moins d'appels) ; si on ne
  parcourt qu'une fois : **générateur** (zéro liste en mémoire), ex. `sum(x.prix for x in lignes)`.
- **PY-RANGE-LEN** → `enumerate`, `zip`.
- `sorted(l)[0]` → `min(l)` ; tris répétés → trier une fois, `bisect`.
- Classes avec des millions d'instances → `__slots__` ou `dataclass(slots=True)` (mémoire ÷2 à ÷3).
- **PY-DEEPCOPY** dans une boucle → copie ciblée.

## Calcul numérique / données
- **PY-PANDAS-ITER** — `iterrows()`, `apply(lambda …)` ligne à ligne : ×10 à ×1000 plus lent que les
  opérations vectorisées. → opérations sur colonnes, `np.where`, `merge`, `groupby().agg`.
- Boucles Python sur des tableaux NumPy → opérations vectorisées / broadcasting.
- Lire un CSV entier pour quelques colonnes → `usecols=`, `dtype=` (category, int32), `chunksize=`.
- Formats : Parquet/Feather plutôt que CSV pour les relectures répétées.

## E/S et réseau
- **GEN-HTTP-BOUCLE** — `requests.get` dans une boucle : nouvelle connexion TCP/TLS à chaque fois.
  → `requests.Session()` (keep-alive) au minimum ; endpoint de lot ; `httpx.AsyncClient` +
  `asyncio.gather` avec un `Semaphore` pour borner.
- **GEN-BDD-BOUCLE** — `cursor.execute` par ligne → `executemany`, `COPY`, ORM `bulk_create` /
  `bulk_update` ; Django : `select_related` (FK) / `prefetch_related` (M2M) contre le N+1 ;
  `.only()/.values()` pour ne lire que les colonnes utiles ; `.exists()` au lieu de `len(qs) > 0` ;
  `.count()` au lieu de `len(qs)`.
- **PY-READLINES** — `f.readlines()` / `f.read().split()` sur un gros fichier → `for ligne in f:`.
- **GEN-FICHIER-BOUCLE** — `open()` dans une boucle → ouvrir une fois.
- **GEN-SLEEP-POLLING** — `while True: …; time.sleep(1)` → événements, files (Redis/RabbitMQ),
  `watchdog` pour les fichiers, backoff exponentiel.

## Divers
- **GEN-REGEX-BOUCLE** — `re` met en cache les motifs récents (gain modéré), mais `re.compile` au niveau
  module reste plus clair et évite les recherches de cache.
- **PY-GLOBAL-IMPORT-FONCTION** — import lourd dans une fonction très appelée.
- `functools.lru_cache`/`cache` pour les fonctions pures appelées avec les mêmes arguments.
- Exceptions dans un chemin chaud pour le contrôle de flux (`try: d[k] except KeyError`) : correct si
  rare ; si fréquent → `d.get(k)`.
- `print()`/logging dans une boucle serrée → agrégation, niveau de log.

## Outils
`timeit`, `pytest-benchmark`, `cProfile` + `snakeviz`, `py-spy` (sans modification du code),
`memray`/`tracemalloc` (mémoire), **CodeCarbon** (énergie/CO₂ d'un script), `scalene` (CPU+mémoire+GPU).
