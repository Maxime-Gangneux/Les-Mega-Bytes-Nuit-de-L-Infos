# Les Mega Bytes — Nuit de l'Info

Site Next.js (frontend et backend) de l'équipe Les Mega Bytes.

```bash
npm install
npm run dev   # http://localhost:3000
```

- Consignes de travail : [`CLAUDE.md`](./CLAUDE.md)
- Architecture : [`ARCHITECTURE.md`](./ARCHITECTURE.md)

## Défi CESI — Mascotte

**Concept.** Bip est le petit robot guide du Musée des Étoiles, le jeu 3D de l'accueil (thème : les objets du quotidien et le futur). Il marche à côté du visiteur dans le jeu. Sur les autres pages, il le suit sous la forme de son visage-écran, en bas à droite. C'est le même personnage partout : même visage, mêmes humeurs (il écoute, réfléchit, parle, montre, se réjouit, s'éteint quand il ne sait pas, dort en muet). Ses réactions sont des règles écrites à la main, sans IA. Avec le défi 3 (copilote IA), un clic sur Bip ouvre la discussion. Page de démonstration et de réglages : `/defis/defi-4`.

**Situations à tester** (chacune prend moins de 30 s) :

| Situation | Sur les pages (`/defis/defi-4`) | Dans le jeu 3D (accueil) |
|---|---|---|
| Arrivée | Clique sur un lien du menu : il commente la page. | Change de salle : il la présente, puis la salue au retour. |
| Erreur / blocage | Clique « Envoyer le test » avec le formulaire vide : il explique l'erreur, et « Me montrer le champ » place le focus et un halo sur le champ. | Joue aux machines à sous sans jetons : il t'emmène à la caissière. Sur une borne éteinte, il te dit d'activer le défi 1 dans le panneau « Défis ». |
| Réussite | Envoie le formulaire bien rempli : il célèbre. | Gagne une partie sur une borne, ou décroche le jackpot : il te félicite. |
| Inactivité | Remplis un champ, puis ne touche à rien pendant environ 30 s : il te guide vers le champ restant, ou te propose de discuter (Alt+A). | Reste immobile environ 30 s : il t'indique le prochain objet à voir. |

**Bonus duo.** Avec Alt+A (ou T dans le jeu), pose une question hors sujet. La réponse est marquée « Aucune source » : Bip ne l'invente pas.

**Régler ou couper l'intrusion.** Utilise la roue crantée à côté du visage de Bip, ou la page `/defis/defi-4` :

- le curseur va de « Discrète » à « Bavarde ». Il règle le délai entre deux remarques, le temps d'inactivité avant une relance, et les sujets qu'il commente (pages, salles, réussites). Les erreurs sont toujours signalées ;
- l'interrupteur « Muet » le fait taire. Il ne parle plus de lui-même, mais répond toujours si on lui parle ;
- « Réduire » ou **Alt+M** le réduit, et **Alt+M** le rappelle (ça marche aussi dans le jeu) ;
- **Échap** ferme sa bulle.

Les réglages sont mémorisés dans le `localStorage` (`mnemo:settings:v1`) et valent aussi pour le Bip du jeu 3D : recharge la page pour le vérifier. **Bonus :** l'interrupteur « Mode Clippy » le rend volontairement insistant (une remarque toutes les 8 s, sur les pages comme dans le jeu), pour comparer avec le réglage sobre.

**Accessibilité.**

- Tout se fait au clavier.
- Chaque réaction est un texte, annoncé aux lecteurs d'écran (`aria-live`) : rien ne dépend du son.
- Avec `prefers-reduced-motion`, ses visages deviennent fixes.
