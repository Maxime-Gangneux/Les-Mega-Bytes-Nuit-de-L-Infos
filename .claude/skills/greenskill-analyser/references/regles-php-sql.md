# Règles d'éco-conception — PHP, SQL et ORM

## PHP
- **PHP-COUNT-FOR** — `for ($i = 0; $i < count($t); $i++)` : `count()` réévalué à chaque tour.
  → `$n = count($t);` avant, ou `foreach`.
- **GEN-BDD-BOUCLE** — `mysqli_query`/`$pdo->query` dans une boucle → une requête `IN (...)`, jointure,
  ou insertion multiple ; requête préparée **une fois** hors boucle (`prepare` puis `execute` répété dans
  une transaction).
- `in_array` / `array_search` dans une boucle → `array_flip` puis `isset($index[$cle])` (O(1)).
- `array_merge` dans une boucle (`$r = array_merge($r, $x)`) : O(n²) → `$r[] = ...` ou
  `array_merge(...$morceaux)` une seule fois.
- Laravel/Eloquent : N+1 → `with('relation')` (eager loading), `Model::preventLazyLoading()` en dev ;
  `chunk()`/`lazy()` pour les gros volumes ; `select([...])` des colonnes utiles ; `exists()`.
- Doctrine : `fetch: EAGER` ciblé, requêtes DQL avec `JOIN` + `addSelect`, `iterate()`/`toIterable()`.
- Activer **OPcache** et le cache de configuration/routes (`php artisan optimize`) en production.
- `file_get_contents` d'une URL dans une boucle → client HTTP avec keep-alive + cache.

## SQL (toutes plateformes)
- **SQL-SELECT-STAR** — `SELECT *` : colonnes inutiles lues, transférées, désérialisées ; empêche les
  index couvrants. → lister les colonnes.
- **SQL-LIKE-JOKER-DEBUT** — `LIKE '%texte'` : index inutilisable → index plein texte
  (FULLTEXT, `tsvector`, trigrammes `pg_trgm`) ou recherche par préfixe `LIKE 'texte%'`.
- **SQL-FONCTION-WHERE** — `WHERE YEAR(date) = 2024`, `LOWER(email) = …` : index ignoré.
  → `WHERE date >= '2024-01-01' AND date < '2025-01-01'` ; index fonctionnel / colonne normalisée.
- **SQL-ORDER-RAND** — `ORDER BY RAND()` trie toute la table → `TABLESAMPLE`, tirage d'id.
- Absence d'index sur les colonnes de `WHERE`/`JOIN`/`ORDER BY` fréquentes → vérifier avec
  `EXPLAIN (ANALYZE)` : chercher les `Seq Scan` / `Full Table Scan` sur de grosses tables.
- Pagination `OFFSET 100000` (lit et jette 100 000 lignes) → pagination par clé (`WHERE id > :dernier
  ORDER BY id LIMIT 50`).
- `COUNT(*)` pour tester l'existence → `EXISTS (SELECT 1 …)`.
- `SELECT DISTINCT` pour masquer une jointure mal faite → corriger la jointure.
- Requêtes non paramétrées concaténées → paramètres (sécurité + réutilisation du plan d'exécution).
- Transactions : insérer 10 000 lignes en autocommit = 10 000 écritures journal → une transaction ou
  insertion multi-lignes / `COPY` / bulk.
- Données lues souvent, modifiées rarement → cache applicatif (Redis) ou vue matérialisée.

## Mesure
`EXPLAIN ANALYZE` (temps et lignes lues avant/après), journal des requêtes lentes, compteur de requêtes
par page (Laravel Debugbar, Django Debug Toolbar, MiniProfiler .NET, `spring.jpa.show-sql`). Le nombre de
requêtes par écran est un indicateur simple et parlant pour la restitution.
