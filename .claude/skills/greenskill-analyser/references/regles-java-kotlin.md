# Règles d'éco-conception — Java / Kotlin

## Chaînes
- **GEN-STR-CONCAT-BOUCLE** — `s += x` dans une boucle : O(n²). → `StringBuilder` (capacité initiale si
  connue), `String.join`, `Collectors.joining`, Kotlin `buildString { }` / `joinToString`.
- `String.format` dans un chemin chaud (lent, parse le format) → `StringBuilder` ou concaténation simple
  hors boucle (le compilateur utilise `invokedynamic`).
- **GEN-REGEX-BOUCLE** — `str.matches("…")`, `replaceAll`, `split("…")` (motif > 1 car.) recompilent le
  motif à chaque appel. → `private static final Pattern P = Pattern.compile("…");` puis `P.matcher(s)`.

## Collections et streams
- **JAVA-STREAM-SIZE** — `size() == 0` → `isEmpty()`.
- **JAVA-STREAM-COUNT** — `filter(p).count() > 0` → `anyMatch(p)` ; `filter(p).findFirst().isPresent()` → `anyMatch(p)`.
- **GEN-RECHERCHE-LINEAIRE-BOUCLE** — `list.contains(x)` dans une boucle → `HashSet` construit une fois.
- `LinkedList` pour un accès indexé (`get(i)` O(n)) → `ArrayList`.
- **JAVA-BOXING / JAVA-AUTOBOXING-COLLECTION** — `List<Integer>` pour des millions d'entiers : ×4 en
  mémoire, GC. → `int[]`, `IntStream`, collections primitives.
- `new ArrayList<>()` puis milliers d'`add` → `new ArrayList<>(n)`.
- Streams sur de toutes petites collections dans un chemin très chaud : surcoût d'allocation ; une
  boucle simple suffit. Parallel streams sans mesure : souvent plus coûteux (contention, ForkJoin).
- Kotlin **KT-SEQUENCE** — `list.filter{}.map{}.first()` crée des listes intermédiaires → `asSequence()`.

## Base de données (JDBC / JPA / Hibernate)
- **GEN-BDD-BOUCLE** — `prepareStatement`/`executeQuery` dans une boucle → une requête `IN (…)` ou
  `addBatch()` + `executeBatch()` ; `PreparedStatement` préparé **une fois** hors boucle.
- **N+1 JPA** — relations `@OneToMany` en `LAZY` parcourues dans une boucle → `JOIN FETCH`, `@EntityGraph`,
  `@BatchSize`. Relations `EAGER` partout → chargement de graphes entiers inutiles.
- `findAll()` puis filtrage en Java → requête dérivée / `@Query` avec `WHERE`, pagination `Pageable`.
- Projections (interfaces/DTO) plutôt qu'entités complètes en lecture.
- `spring.jpa.open-in-view=true` (défaut Spring Boot) → requêtes paresseuses pendant le rendu ; le
  désactiver.

## Objets coûteux
- **GEN-ALLOC-OUTIL-BOUCLE** — `new SimpleDateFormat`, `new ObjectMapper()`, `new Gson()`,
  `DateTimeFormatter.ofPattern` dans une boucle ou par requête → champ `static final` (`DateTimeFormatter`
  et `ObjectMapper` configuré sont thread-safe ; `SimpleDateFormat` ne l'est pas → `DateTimeFormatter`).
- Client HTTP créé par appel (`HttpClient.newHttpClient()`, `new RestTemplate()`) → instance partagée
  (pool de connexions).

## Exceptions et logs
- Exceptions pour le contrôle de flux (`Integer.parseInt` dans try/catch sur des données souvent
  invalides) → validation préalable.
- `log.debug("x=" + obj)` → `log.debug("x={}", obj)` (pas de concaténation si désactivé).

## Ressources
- Flux non fermés → `try (var in = …) { }`.
- Lecture fichier caractère par caractère non bufferisée → `BufferedReader`, `Files.lines` (paresseux).
- `Thread.sleep` en boucle de scrutation → `ScheduledExecutorService`, `CompletableFuture`, files.

## Outils
JMH (micro-benchmarks), JFR + JDK Mission Control, async-profiler ; règles **creedengo-java**
(SonarQube) ; PMD catégorie *performance*.
