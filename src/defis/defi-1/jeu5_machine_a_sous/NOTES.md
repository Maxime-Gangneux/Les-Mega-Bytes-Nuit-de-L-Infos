# Jeu 5 — Machine à sous (`machine-a-sous`), « Musée Jackpot »

```tsx
import { DefiGate } from "@/components/defis/defi-gate"
import { MachineASous } from "@/defis/defi-1/jeu5_machine_a_sous/machine-a-sous"

<DefiGate id="defi-1">
  <MachineASous />
</DefiGate>
```

Le composant est **l'écran de la borne seul** (aucun meuble ni levier : la borne vient du musée) : il
remplit son conteneur sans défilement, à placer sur la dalle de leur borne. Props facultatives : `className`, `onPartieTerminee`, `onQuitter`.

## Fiche validée

- 3 rouleaux, 1 ligne, bandes de 20 cases ; deux modes : Normal et Booster (`data/profils.ts`).
- Booster : plus de déchets (11 cases), gains nettement plus gros (jusqu'à ×350).
- Retour ≈ 95 % dans les deux modes : ligne ≈ 92,5 % + tour fantôme 2,5 %.
- Symboles : cinq trésors étoilés (couronne, masque d'or, lingots, vase, pièce), un joker, des déchets.
- Bouton « Ne pas appuyer » : 5 jetons, 8 événements, gain moyen 4,75.
- Tour fantôme, gravité inversée (1 sur 9), rouleau rebelle (1 sur 3), chute du gros lot. Pas de cagnotte.
- Normal : environ 28,5 % de tours payants, maximum ×60.
- Bouton interdit : 5 s de folie (rouleaux en tous sens, colonnes qui valsent, tonneaux, salves).
- **Pas de conseiller IA** (choix du développeur : le joueur n'est pas influencé). La machine bavarde
  commente à partir de la série en cours, sans conseiller. L'exigence E4 reste faible sur ce jeu.
- Sons actifs dès le premier geste, sans bouton, comme les jeux 1 et 3.
- 3D et symboles générés par le code ; sons Kenney (CC0) copiés dans `public/defi-1/jeu5-machine-a-sous/`.

## Partagé utilisé

`../components/jeton.tsx`, `jetons-jetes.tsx`, `pile.ts` (non modifiés) ; solde
`ndi:defi-1:jetons` ; données du jeu sous `ndi:defi-1:machine-a-sous`.
