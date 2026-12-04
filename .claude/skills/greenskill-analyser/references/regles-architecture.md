# Règles transverses (tous langages)

Ce sont souvent les gains les plus importants, et un scanner ligne à ligne ne les voit pas : il faut
lire le chemin chaud.

## 1. Faire moins de travail
- **Ne pas calculer ce qui n'est pas affiché/utilisé** : champs non lus, rapports générés « au cas où »,
  calculs refaits à chaque requête pour un résultat stable.
- **Cache** à la bonne couche (mémoire, HTTP, CDN, BDD) avec invalidation et **taille bornée**.
- **Mémoïsation** des fonctions pures appelées avec les mêmes arguments.
- **Complexité** : boucles imbriquées sur des collections (`GEN-BOUCLES-IMBRIQUEES`) → index (dictionnaire),
  tri + fusion, structures adaptées. Un O(n²) sur 10 000 éléments = 100 millions d'opérations.

## 2. Regrouper (batching)
- Appels réseau ou BDD **un par élément** (N+1) → une requête de lot / une jointure.
- Écritures : bufferiser, insérer par lots, une transaction.
- Notifications/e-mails : regrouper en résumé plutôt qu'un envoi par événement.

## 3. Éviter la scrutation (polling)
- Boucle `sleep` + vérification, `setInterval` de rafraîchissement → événements, webhooks, files de
  messages, WebSocket/SSE, notifications de système de fichiers. Sinon : backoff exponentiel et
  arrêt quand personne ne regarde.
- Tâches planifiées trop fréquentes (cron toutes les minutes pour un besoin quotidien) → aligner sur le
  besoin, exécuter seulement si les données ont changé.

## 4. Transférer moins
- Pagination obligatoire sur les listes ; maximum côté serveur.
- Ne renvoyer que les champs utiles (DTO, GraphQL sélectif, projections).
- Compression (Brotli/Gzip) des réponses texte ; formats binaires (Protobuf, MessagePack) pour les gros
  échanges internes.
- Cache HTTP (ETag, `Cache-Control`), requêtes conditionnelles (304).

## 5. Stocker moins
- Données temporaires sans durée de vie (logs, fichiers d'export, sessions) → rétention/expiration.
- Logs trop verbeux en production, corps de requêtes journalisés → niveaux, échantillonnage.
- Doublons, images originales jamais servies → purge.

## 6. Ressources libérées
- Connexions, fichiers, flux : toujours fermés (using / try-with-resources / with / defer hors boucle).
- Pools (connexions BDD, clients HTTP) partagés au lieu de recréés.
- Fuites : écouteurs non retirés, timers non arrêtés, caches statiques qui grossissent sans limite.

## 7. Concurrence raisonnée
- Parallélisme **borné** (pas 10 000 requêtes simultanées) ; ne pas paralléliser un travail minuscule.
- Ne pas bloquer des threads en attente d'E/S (async de bout en bout).

## 8. Dépendances
- Une bibliothèque de 500 Ko pour une fonction → API standard ou import ciblé.
- Images Docker : base minimale (alpine/distroless), build multi-étapes.

## Grille de priorisation
| Critère | Question |
|---|---|
| Fréquence | Combien de fois par seconde / jour ce code s'exécute-t-il ? |
| Volume | Taille des données traitées ? Croissance attendue ? |
| Coût unitaire | CPU, mémoire, octets réseau, requêtes BDD par exécution ? |
| Multiplicateur | Nombre d'utilisateurs / de terminaux / d'instances ? |
| Risque | Le correctif peut-il changer le comportement ? Y a-t-il des tests ? |
