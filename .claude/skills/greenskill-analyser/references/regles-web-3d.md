# Règles d'éco-conception — Front-end, assets et rendu 3D (WebGL / three.js)

Sur le web, la plus grosse part de l'impact est souvent le **poids transféré** et le **travail du
terminal** (CPU/GPU du visiteur, batterie), multiplié par le nombre de visites.

## Poids et réseau
- **ASSET-LOURD** — images > 300 Ko, vidéos, polices TTF, modèles 3D non compressés.
  - Images : WebP/AVIF, dimensions adaptées à l'affichage (`srcset`/`sizes`), `next/image`.
  - Polices : WOFF2, sous-ensemble de glyphes, `font-display: swap`, éviter 6 graisses.
  - Vidéo : pas d'autoplay (**HTML-VIDEO-AUTOPLAY**), `preload="none"`, poster léger.
  - 3D : glTF/GLB avec compression **meshopt** ou Draco pour la géométrie, textures **KTX2/Basis**
    (restent compressées en mémoire GPU) ou WebP, dimensions en puissance de 2 adaptées (1024 au lieu de
    4096 pour un petit objet). ⚠️ Toute réduction **avec perte** (textures, résolution) se valide
    visuellement avec l'utilisateur avant d'être conservée.
- **HTML-IMG-SANS-LAZY** — `loading="lazy"` pour ce qui est sous la ligne de flottaison.
- **HTML-SCRIPT-BLOQUANT** — `defer`/`async`/`type="module"`.
- **CSS-IMPORT** — polices/CSS tiers distants → auto-hébergés.
- Chargement à la demande : `import()` dynamique, découpage par route, préchargement **pendant le temps
  mort** (`requestIdleCallback`) plutôt qu'au démarrage.
- Cache HTTP long (`Cache-Control: immutable` sur les fichiers hachés), compression Brotli.

## Travail CPU/GPU côté client
- **CSS-ANIMATION-INFINIE** / boucles `requestAnimationFrame` permanentes → arrêter quand rien ne bouge,
  quand l'onglet est caché (`visibilitychange`) ou l'élément hors écran (`IntersectionObserver`) ;
  respecter `prefers-reduced-motion`.
- Animer `transform`/`opacity` plutôt que les propriétés de layout.
- Filtres CSS lourds (`backdrop-filter: blur` plein écran, grosses ombres animées) → avec parcimonie.

## Rendu 3D temps réel (three.js et équivalents)
Une boucle de rendu tourne 60 à 144 fois par seconde : tout ce qui s'y trouve est multiplié d'autant.

- **JS-ALLOC-BOUCLE-RENDU** — `new Vector3()`/`new Matrix4()`/`clone()` dans `update/animate` → GC et
  saccades. → objets temporaires pré-alloués (champs `#tmp = new Vector3()`), `.set()/.copy()`.
- **JS-GEOMETRIE-BOUCLE** — géométrie/matériau/texture créés par objet ou par image → partager
  géométrie et matériau ; **InstancedMesh** pour les objets répétés (1 draw call au lieu de N) ;
  `BufferGeometryUtils.mergeGeometries` pour le décor statique de même matériau.
- **Draw calls** : viser < 200–300 par image sur mobile ; mesurer avec `renderer.info.render.calls`
  (avec `renderer.info.autoReset = false` si post-traitement).
- **Culling / LOD** : ne pas dessiner ce qui est hors champ ou trop loin (frustum culling avec
  sphères englobantes, distance max avec hystérésis), `THREE.LOD`, couper les ombres au-delà d'une
  distance. Charger en arrière-plan ce qui est loin / hors champ, en priorisant ce qui est regardé.
- **Ombres** : `shadowMap.autoUpdate = false` et `needsUpdate` seulement si quelque chose bouge (ou à
  cadence réduite) ; taille de shadow map adaptée ; `castShadow` seulement sur les objets qui comptent.
- **Lumières dynamiques** (Point/Spot) : chaque lumière alourdit **tous** les shaders → limiter,
  préférer lightmaps / environnement ; ne pas en ajouter/retirer en cours de jeu (recompilation).
- `matrixAutoUpdate = false` + `updateMatrix()` pour le statique.
- Post-traitement (bloom, SSAO) et `pixelRatio` élevé = coût GPU proportionnel au nombre de pixels →
  plafonner `devicePixelRatio` (2 max), options de qualité ; une résolution adaptative dégrade l'image :
  la proposer, ne pas l'imposer.
- **Pause** de la boucle (`setAnimationLoop(null)`) quand l'onglet est caché ou le canvas hors écran.
- Textures canvas redessinées à chaque image (écrans, HUD) → seulement si visibles et si le contenu change.
- `dispose()` des géométries/matériaux/textures quand on quitte une scène (fuites mémoire GPU).
- Raycasts chaque image sur toute la scène → limiter aux objets interactifs, cadence réduite.
- `renderer.compileAsync` au chargement plutôt qu'une saccade à la première image.

## Mesure côté front
Lighthouse / PageSpeed (poids, requêtes, TBT), onglet Network (Ko transférés), Performance (temps de
script, layout), `renderer.info` (draw calls, triangles, géométries, textures), FPS moyen et temps image ;
EcoIndex (GreenIT) pour une note globale de page ; **co2.js** (Green Web Foundation) pour convertir des
octets transférés en CO₂e estimé.
