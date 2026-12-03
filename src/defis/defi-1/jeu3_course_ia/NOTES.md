# Jeu 3 — Course de l'IA (`course-agent`)

## Pour l'équipe musée

```tsx
import { DefiGate } from "@/components/defis/defi-gate"
import { CourseAgent } from "@/defis/defi-1/jeu3_course_ia/course-agent"

<DefiGate id="defi-1">
  <CourseAgent />
</DefiGate>
```

Le composant remplit son conteneur (donner une hauteur au parent) et possède son propre canvas.
Props facultatives : `className`, `onPartieTerminee`, `onQuitter`.
Les noms des chevaux (des œuvres) se changent dans `data/reglages.ts` (`CHEVAUX`, six entrées).
Après un changement de caractéristiques, revérifier l'équilibre des cotes par simulation.

## Pour le jeu 1

- Solde partagé : `localStorage["ndi:defi-1:jetons"]`, entier, 1000 par défaut.
- Après écriture : `window.dispatchEvent(new Event("ndi:defi-1:change"))`.
- `lib/stockage.ts` exporte `lireSolde`, `sAbonner`, `CLE_SOLDE`, `EVENEMENT_STOCKAGE`.

## Règles actuelles (remplacent la fiche 4.4 de DEFI1.md)

- Un cheval parmi six, une mise (10, 50, 100, 500 ou tapis), « Go ». Gain `floor(mise × cote)` s'il gagne.
- Course rejouée en une douzaine de secondes (simulation accélérée), sans ralenti ; les chevaux
  continuent de galoper derrière l'écran de résultat.
- Aucun chevauchement entre chevaux (garanti par la simulation, `longueurCheval` / `largeurCheval`).
- Cotes calculées dans un Web Worker ; la course suivante est préparée pendant le résultat.
- Le cheval et la mise sont mémorisés : « Encore » puis « Go » suffisent.
- Cotes : 5000 simulations avec le même simulateur que la vraie course ; plafond 20, plancher 1.
- Adaptation : les jockeys rivaux marquent (👁) les chevaux souvent joués (paris passés seulement).
- Série de victoires affichée, sans effet sur les cotes ni les gains.

## Organisation

- `lib/` : logique pure (course, piste, cotes, adaptation, relecture, bandeaux, jetons, stockage, sons).
- `hooks/`, `components/` (`scene/` : 3D, textures et jockeys générés par le code), `course.module.css`.
- Assets et licences : `public/defi-1/jeu3-course-ia/CREDITS.md`. Aucune voix ; son coupé par défaut.
