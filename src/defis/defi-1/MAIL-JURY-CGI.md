# Mail pour le jury CGI

À envoyer à **defiCGI.nuitdelinfo@gmail.com**. Le lien du site déployé est déjà renseigné.

---

**Objet :** Nuit de l'Info 2026 · Les Mega Bytes · Défi « All in sur l'expérience utilisateur »

Bonjour,

Voici le guide de notre participation au défi CGI.

- **Site en ligne :** https://ndi-51-254-215-152.sslip.io
- **Code :** https://github.com/Maxime-Gangneux/Les-Mega-Bytes-Nuit-de-L-Infos
- **Le même guide, sur le site :** https://ndi-51-254-215-152.sslip.io/defis/defi-1, section « Guide du jury »

## 1. Où se trouve la fonctionnalité et comment l'utiliser

Notre application est un musée 3D, « Bip et le Musée des Étoiles », que l'on visite dans le navigateur avec Bip, un petit robot guide. Le casino en est une salle : le **Casino Chronos**, un casino spatial figé à 23:59:59, au moment exact d'un jackpot.

1. Sur la page d'accueil, cliquer sur « Jouer maintenant », puis entrer dans le Casino Chronos (ZQSD pour marcher, souris pour regarder).
2. S'approcher d'une des quatre bornes et appuyer sur **E** : le jeu s'ouvre sur l'écran de la borne.
3. Les jetons sont **fictifs** et communs aux quatre jeux : 1 000 au départ, recharge gratuite sous 10 jetons. Aucun argent réel, aucun paiement.

Les quatre jeux sont aussi jouables directement sur la page `/defis/defi-1`.

## 2. La mécanique casino et ce qu'elle apporte

Nous avons détourné les jeux de casino en **outils pour comprendre le hasard** : chaque jeu montre ce que valent vraiment les mises, au lieu de le cacher.

| Jeu | Mécanique casino | Ce que le visiteur y gagne |
|---|---|---|
| Black Hole Crash | Crash : un multiplicateur monte, il faut encaisser avant l'effondrement du trou noir | Voir qu'attendre rapporte plus mais réussit moins souvent (×2 : 47,5 % ; ×10 : 9,5 %) |
| Course de l'IA | Course hippique à cotes ; les six chevaux portent le nom d'œuvres du musée | Comprendre qu'une cote n'est qu'une probabilité estimée |
| Roulette | Roulette américaine 3D : tapis, bille physique, jeton jeté sur la roue | Comprendre que chaque tour est indépendant et ce que coûte une stratégie sur la durée |
| Musée Jackpot | Machine à sous dont les symboles sont des trésors du musée | Ressentir la variance : beaucoup de petits tours, de rares gros lots |

## 3. Comment l'IA intervient

**Dans les jeux : des algorithmes locaux**, qui fonctionnent hors ligne et ne trichent jamais.

- **Coach du trou noir** : il analyse les 20 dernières manches (seuil moyen d'encaissement, prise de risque après une perte) et les explique avec les vraies probabilités. Il ne prétend jamais prédire l'effondrement.
- **Course de l'IA** : cotes calculées par **5 000 simulations de Monte-Carlo** dans un Web Worker, avec le même simulateur que la vraie course. Les jockeys rivaux **s'adaptent aux paris passés** du joueur (un œil 👁 marque les chevaux souvent joués), jamais au pari en cours.
- **Croupier IA de la roulette** : il simule 5 000 fois l'avenir de la grille posée sur 50 tours (chance de finir en bénéfice, risque de ruine, solde médian) et repère dans l'historique le biais du joueur, la martingale et l'écart entre le bilan réel et la théorie.
- **Conseiller IA de la machine à sous** (bouton 🤖) : il calcule la loi exacte des gains sur les 8 000 arrêts possibles, simule 2 000 fois les 100 prochains tours à la mise choisie (chance de finir en bénéfice, risque de vider le solde, solde médian), et repère la poursuite des pertes, le tapis et les « presque gagnés ».

**Dans les 4 jeux : le « Débrief de Bip (IA) »**, rédigé par un modèle de langage (qwen3:32b). L'algorithme local du jeu calcule les chiffres ; le navigateur n'envoie au serveur que ces nombres et des signaux pris dans une liste fermée (aucun texte libre, donc pas d'injection de consigne). Le modèle les explique en 3 ou 4 phrases. Le serveur **vérifie que chaque nombre cité figure dans les faits** et écarte toute promesse de gain ; sinon, ou si l'IA ne répond pas, il affiche le débrief calculé sans IA. Les chiffres transmis restent visibles (« Sur quels chiffres ? »).

**En plus, Bip, le copilote du musée** (qwen3:32b via Ollama, appelé uniquement côté serveur, clé jamais exposée au navigateur). Il répond aux questions sur les bornes (touche T dans le jeu, Alt+A sur le site) : il explique les règles et les vraies probabilités, rappelle que la banque garde l'avantage (retour d'environ 95 %) et refuse de donner une « méthode pour gagner ».

## 4. Références casino supplémentaires

1. Le Casino Chronos lui-même, figé à 23:59:59 au moment d'un jackpot (joueurs, caissière et vigile immobiles).
2. Un coffre crochetable derrière la caisse : un cadran-horloge à 3 verrous, jusqu'à 500 jetons et une pluie de jetons 3D.
3. Les distributeurs « Cours du Temps » : une bourse instable cachée dans les distributeurs de billets, à quitter avant le krach temporel.
4. La machine à sous : bouton « Ne pas appuyer » (8 événements, 5 s de folie), tour fantôme, gravité inversée et rouleau rebelle.
5. Des jetons de casino identiques partout (10, 50, 100, 500), dans les quatre jeux et dans la scène 3D.
6. Des sons de jetons, de bille et de victoire (Kenney, licence CC0).
7. Une page 404 thématisée : « Rien ne va plus ! », la bille est tombée sur la case 404 (essayer n'importe quelle adresse inconnue).
8. Bip, la mascotte, conduit le joueur à la caissière quand il n'a plus de jetons.

## 5. Lancer le projet

Le plus simple : le site en ligne, https://ndi-51-254-215-152.sslip.io.

En local (Node 20 ou plus) :

```bash
npm install
npm run dev
```

puis ouvrir http://localhost:3000.

Merci pour votre temps, et bonne lecture !

L'équipe Les Mega Bytes
