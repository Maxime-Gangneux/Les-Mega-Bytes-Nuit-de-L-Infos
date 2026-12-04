# Règles d'éco-conception — JavaScript / TypeScript (Node, navigateur, React/Next.js)

## Asynchrone et réseau
- **JS-AWAIT-BOUCLE** — `for (const id of ids) await fetch(...)` : durée = somme des latences, connexions
  gardées ouvertes longtemps. → endpoint de lot ; sinon `Promise.all` **par paquets bornés** :
  ```js
  for (let i = 0; i < ids.length; i += 8)
    resultats.push(...await Promise.all(ids.slice(i, i + 8).map(charger)))
  ```
  Ne pas corriger si l'ordre/la séquence est voulue (lecture de flux `reader.read()`, limitation de débit).
- **JS-FOREACH-ASYNC** — `arr.forEach(async x => …)` : promesses non attendues, rafale non bornée.
- **GEN-HTTP-BOUCLE** — mêmes données redemandées → cache (Map en mémoire, `Cache-Control`, SWR/React
  Query, `fetch(..., { next: { revalidate } })` sous Next.js).
- **JS-SETINTERVAL** — polling `setInterval(fetch…, 2000)` → WebSocket/SSE, ou au minimum : pause quand
  `document.hidden`, backoff, `clearInterval` au démontage.
- Payloads JSON énormes → pagination, champs utiles seulement, compression (gzip/brotli côté serveur).

## Algorithmique et structures
- **GEN-RECHERCHE-LINEAIRE-BOUCLE** — `includes/indexOf/find/some` dans une boucle → `Set`/`Map` construit
  une fois (O(1)).
- **JS-SPREAD-ACCUMULATEUR / JS-REDUCE-SPREAD** — `acc = [...acc, x]`, `reduce((a, x) => ({...a, [k]: v}))`
  : copie complète à chaque tour → O(n²). → `acc.push(x)`, `Object.fromEntries(arr.map(...))`, `new Map`.
- **JS-JSON-CLONE** — `JSON.parse(JSON.stringify(o))` → `structuredClone(o)` ou copie ciblée.
- `arr.filter(...).length > 0` → `arr.some(...)` ; `filter(...)[0]` → `find(...)`.
- Chaînes `map().filter().map()` sur de gros tableaux dans un chemin chaud → une seule boucle.
- `delete obj.prop` dans un chemin chaud (désoptimise les formes cachées V8) → mettre à `undefined`.

## DOM et rendu navigateur
- **JS-DOM-BOUCLE** — `document.querySelector` dans une boucle → mettre en cache.
- **JS-LAYOUT-THRASHING** — lire `offsetHeight`/`getBoundingClientRect` après une écriture, dans une boucle :
  reflow forcé à chaque tour. → lire tout, puis écrire tout ; `ResizeObserver`/`IntersectionObserver`.
- **JS-DOM-ECRITURE-BOUCLE** — `innerHTML +=` / `appendChild` dans une boucle → `DocumentFragment`,
  construire une chaîne puis une seule insertion, ou virtualiser les longues listes.
- Écouteurs `scroll`/`resize`/`mousemove` sans throttle → `requestAnimationFrame`, `{ passive: true }`.
- Animations JS de `top/left/width` → CSS `transform`/`opacity` (composition GPU, pas de layout).
- Animations/boucles qui tournent onglet caché ou élément hors écran → `visibilitychange`,
  `IntersectionObserver`.

## React / Next.js
- **JS-EFFECT-SANS-DEPS** — `useEffect(() => { fetch… })` sans tableau → exécuté à chaque rendu.
- **JS-REACT-INLINE-OBJET** — objets/fonctions littéraux passés à des enfants mémoïsés → re-rendus.
  (Ne corriger que si l'enfant est `memo` et que le rendu est mesuré coûteux.)
- Calculs lourds dans le rendu → `useMemo` ; listes longues → virtualisation (`react-window`).
- État global qui re-rend tout l'arbre → découper le contexte, sélecteurs.
- Next.js : préférer les **Server Components** (zéro JS envoyé) ; `"use client"` au plus bas de l'arbre ;
  `next/image` (redimensionnement, WebP/AVIF, lazy) ; `next/font` ; `dynamic(() => import(...))` pour le
  code lourd rarement utilisé ; cache/revalidation des `fetch` ; génération statique quand possible.

## Bundle et dépendances
- **JS-IMPORT-LOURD** — `import _ from "lodash"`, `moment` → imports ciblés, API natives (`Intl`,
  `Array`, `structuredClone`), `date-fns`/`dayjs`.
- Vérifier le poids : `npx vite-bundle-visualizer`, `@next/bundle-analyzer`, `source-map-explorer`.
- Code mort, polyfills inutiles (cibler les navigateurs récents via browserslist).

## Node.js serveur
- `fs.readFileSync` dans un gestionnaire de requête → asynchrone + cache ; gros fichiers → streams.
- Pas de pool de connexions BDD / client HTTP recréé par requête → instances partagées (keep-alive).
- Logs `console.log` massifs en production → logger avec niveaux (pino), échantillonnage.
- Calcul CPU long sur la boucle d'événements → worker threads ou découpage.

## Outils
`node --cpu-prof`, `clinic.js`, `0x` ; Chrome DevTools Performance & Memory ; Lighthouse ;
tinybench/mitata pour les micro-benchmarks ; règles **creedengo-javascript** (plugin ESLint
`@creedengo/eslint-plugin`).
