## Défi CESI — Mascotte

**Concept.** Mnémo est une constellation de souvenirs qui t'a suivi depuis 2046. Il connaît le musée, aide quand ça coince et se tait sur demande. Il n'utilise pas d'IA, seulement des règles. Il ne fait qu'un avec notre copilote IA (défi 3) : un clic sur Mnémo ouvre la discussion, et il montre à l'écran ce que le copilote propose. La page de démonstration est `/defis/defi-4`.

**Situations à tester** (chacune prend moins de 30 s) :

1. **Arrivée sur une page** : clique sur un lien du menu. Mnémo commente la salle.
2. **Erreur de saisie** : sur `/defis/defi-4`, clique « Envoyer » avec le formulaire vide. Il explique l'erreur, et le bouton « Me montrer le champ » place le focus et un halo sur ce champ.
3. **Réussite** : remplis la zone de test correctement. Il célèbre.
4. **Inactivité** : remplis un champ, puis ne touche à rien pendant environ 30 s. Il te guide vers le champ restant, ou te propose de discuter avec lui (Alt+A).
5. **Bonus duo** : avec Alt+A, pose une question hors sujet. La réponse est marquée « Aucune source » : Mnémo ne l'invente pas.

**Régler ou couper l'intrusion.** Utilise la roue crantée à côté de Mnémo, ou la page `/defis/defi-4` :

- le curseur va de « Discrète » à « Bavarde » ;
- l'interrupteur « Muet » le fait taire ;
- « Réduire » ou **Alt+M** le réduit, et **Alt+M** le rappelle ;
- **Échap** ferme sa bulle.

Les réglages sont mémorisés dans le `localStorage` : recharge la page pour le vérifier. **Bonus :** l'interrupteur « Mode Clippy » le rend volontairement insistant, pour comparer avec le réglage sobre.
