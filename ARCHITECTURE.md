# Architecture — Les Mega Bytes · Nuit de l'Info

## Vue d'ensemble

Un **unique projet Next.js** (App Router) contient le frontend et le backend. Les routes API Next.js jouent le rôle du backend. Il n'y a ni Docker ni base de données imposée.

Le site est découpé en **trois zones** :

```
┌──────────────────────────────────────────────────────────────┐
│                     COMMUN (socle partagé)                   │
│  layout · header/footer · shadcn/ui · lib · système de défis │
├──────────────────────────────┬───────────────────────────────┤
│   THÈME (sujet principal)    │   DÉFIS (5 modules isolés)    │
│   src/theme/                 │   src/defis/defi-1 … defi-5   │
│   → cœur du site, accueil    │   → activables par visiteur   │
└──────────────────────────────┴───────────────────────────────┘
```

**Objectif** : chaque développeur travaille dans **son** dossier, sans toucher aux autres. Le commun évite la duplication et doit être modifié avec prudence, car il est source de conflits (voir `CLAUDE.md`, règle n°1).

## Arborescence

```
.
├── CLAUDE.md                     # Consignes pour l'équipe et Claude Code
├── ARCHITECTURE.md               # Ce fichier
├── components.json               # Config shadcn/ui (+ registries)
├── public/
│   └── defi-N/                   # Assets propres à chaque défi
└── src/
    ├── app/                      # Routes Next.js : coquilles fines
    │   ├── layout.tsx            # [COMMUN] Provider des défis, Header, Footer, widgets, panneau
    │   ├── globals.css           # [COMMUN] Tailwind + variables de thème shadcn
    │   ├── page.tsx              # Accueil → réexporte src/theme/home-page.tsx
    │   ├── (theme)/              # [THÈME] Pages supplémentaires du sujet principal
    │   ├── defis/[id]/page.tsx   # [COMMUN] Route générique : affiche la Page d'un défi
    │   └── api/
    │       └── defi-N/…          # [DÉFI N] Routes API de chaque défi
    │
    ├── components/
    │   ├── ui/                   # [COMMUN] Composants shadcn/ui
    │   ├── layout/               # [COMMUN] Header, Footer
    │   └── defis/                # [COMMUN] DefisPanel, DefiGate, DefisWidgets
    │
    ├── lib/
    │   ├── utils.ts              # [COMMUN] cn()
    │   └── defis/store.tsx       # [COMMUN] État actif/inactif (client, localStorage)
    │
    ├── theme/                    # [THÈME] Tout le contenu du sujet principal
    │   ├── CLAUDE.md
    │   └── home-page.tsx
    │
    └── defis/
        ├── types.ts              # [COMMUN] Type DefiManifest
        ├── registry.ts           # [COMMUN] Liste des 5 défis (serveur uniquement)
        ├── _template/            # Modèle d'un défi (référence, à copier si besoin)
        └── defi-N/               # [DÉFI N]
            ├── CLAUDE.md         # Sujet, entreprise, responsable, notes
            ├── index.ts          # Manifeste du défi
            ├── page.tsx          # Page /defis/defi-N
            ├── widget.tsx        # Composant global (facultatif)
            └── components/       # Composants internes au défi
```

## Le système de défis

### 1. Le manifeste

Chaque défi décrit ce qu'il apporte au site dans `src/defis/defi-N/index.ts` :

```ts
const defi: DefiManifest = {
  id: "defi-1",
  nom: "Accessibilité",
  description: "…",          // affichée dans le panneau
  entreprise: "ACME",
  responsable: "Alice",
  activeParDefaut: true,      // état avant que le visiteur ne choisisse
  lienNav: "Accessibilité",   // lien dans le header (facultatif)
  Page,                       // page /defis/defi-1 (facultatif)
  Widget,                     // injecté sur toutes les pages (facultatif)
}
```

Un défi peut donc :

| Besoin | Moyen |
|---|---|
| Avoir sa propre page | `Page` → servie sur `/defis/<id>` |
| Agir sur tout le site (bouton flottant, effet, easter egg, curseur…) | `Widget` → rendu dans le layout racine |
| Apparaître dans le menu | `lienNav` |
| Avoir un backend | `src/app/api/<id>/…/route.ts` |
| Modifier un élément du thème | Le thème utilise `useDefiActif("<id>")` ou `<DefiGate id="<id>">` |

### 2. Le registre

`src/defis/registry.ts` importe les 5 manifestes et expose `defis`, `getDefi(id)` et `getDefisInfo()`. Il est **réservé au serveur**. Les composants client reçoivent seulement les métadonnées sérialisables (`DefiInfo`), transmises par le layout au `DefisProvider`.

### 3. Activation côté client

```
 Layout (serveur)                                    Navigateur
 ───────────────                                     ──────────
 getDefisInfo() ──props──▶ <DefisProvider>  ◀──────▶ localStorage["ndi:defis"]
                                │                     { "defi-1": false, … }
              ┌─────────────────┼──────────────────┐
              ▼                 ▼                  ▼
        <DefisPanel>      <DefiGate id>     useDefiActif(id)
        (interrupteurs)   (affiche ou non)  (booléen dans un composant)
```

- L'état est **propre à chaque visiteur** et stocké dans son navigateur. Il n'y a pas de serveur ni de compte.
- Sans choix enregistré, c'est `activeParDefaut` (par défaut `true`) qui s'applique.
- Le store utilise `useSyncExternalStore`. Tout se met à jour instantanément, y compris entre plusieurs onglets.
- Le bouton « Réinitialiser » du panneau efface les choix et revient aux valeurs par défaut.
- `<DefiGate>` est un composant client, mais ses `children` peuvent être des Server Components. C'est ainsi que les `Page` et `Widget` (rendus côté serveur) sont masqués côté client.

> Comme le filtrage se fait côté client, les routes API d'un défi restent accessibles même quand le défi est « désactivé ». C'est voulu : l'activation est une préférence d'affichage, pas une sécurité.

### 4. Cycle de rendu d'une page de défi

1. Le visiteur ouvre `/defis/defi-2`.
2. `app/defis/[id]/page.tsx` (serveur) récupère le manifeste dans le registre, ou renvoie 404 s'il n'existe pas.
3. La `Page` du défi est enveloppée dans `<DefiGate id="defi-2" fallback={…}>`.
4. Côté client, si le défi est désactivé, le message « Défi désactivé » s'affiche à la place.

## Styles : shadcn/ui

- Configuration : `components.json` (style `radix-nova`, couleur de base `neutral`, variables CSS, icônes `lucide`).
- Les composants sont copiés dans `src/components/ui/` (code source local, modifiable, mais **commun**).
- Les couleurs, rayons et polices sont définis par des variables CSS dans `src/app/globals.css` (`:root` et `.dark`). On personnalise l'identité visuelle **uniquement là**, une seule fois et en équipe.
- Les **registries** tierces se déclarent dans `components.json` → `registries`, puis s'installent avec `npx shadcn@latest add @<registry>/<composant>`.

## Données et backend

- **Route API** : `src/app/api/<zone>/<nom>/route.ts`, qui exporte `GET`, `POST`…
- **Persistance simple** : un fichier JSON lu et écrit avec `fs` dans une route API suffit pour la nuit, par exemple dans `data/<zone>/`. Si un vrai stockage devient nécessaire (SQLite…), c'est une décision **commune**.
- **Côté client** : `fetch("/api/defi-N/…")`, ou des Server Actions dans le dossier du défi.

## Ajouter ou renommer un défi

Les 5 dossiers existent déjà. Pour un défi supplémentaire, ce qui est rare et constitue un **changement commun** :

1. Copier `src/defis/_template` vers `src/defis/<id>`, puis remplacer `__ID__` et `__NOM__`.
2. Ajouter l'import et l'entrée dans `src/defis/registry.ts`.
3. Vérifier que `npm run build` passe.
