# Les 14 défis de groupe

Les jeux partagent la simulation du serveur, les dessins Canvas et les mêmes commandes avec et sans télévision. Les boutons à pictogramme permettent de transmettre un indice sans parler dans Cuisine catastrophe, Démineurs du dimanche et Décollage immédiat. Les téléphones utilisent les polices et certains pictogrammes de leur système. Leur dessin peut varier.

## Points de règle

| Défi | Geste ou rôle | Mesure |
|---|---|---|
| E01 · À vos rames ! | Appuis du côté indiqué. Ramer à moins de 220 ms de son partenaire remet le bateau dans l’axe. | Distance entière. Le décalage expose aux rochers tous les 18 m. |
| E02 · Cuisine catastrophe | Le chef annonce ou transmet l’ingrédient entre crochets. Le cuisinier actif touche un aliment. | Un point par plat, un point perdu par erreur. Le chef tourne après un plat ou après neuf secondes. |
| E03 · Démineurs du dimanche | Le manuel est réparti entre les guides. Le manipulateur touche un symbole. | Trois bombes de 4, 6 et 8 fils. Un point par fil et trois par bombe. Une erreur bloque pendant 1,8 s. Une équipe rapide enchaîne une autre série. |
| E04 · Lance-moi ! | Régler le lanceur puis corriger le vol depuis le second téléphone. | Huit lancers alternés. Quatre points au centre, deux sur la plateforme, un par banane. |
| E05 · Grue tropicale | Un joueur centre la caisse, l’autre la descend puis la lâche. Les rôles changent à mi-parcours. | Caisses empilées. Une caisse qui frôle la pile peut faire tomber la précédente. |
| B01 · Aileron en vue | Piloter, puis charger horizontalement vers le côté opposé. Chaque nageur voit sa bouée sur son téléphone. | Traversées cumulées du groupe. |
| B02 · Kraken Attack | Viser deux cases avant le gel des cibles. Les marins changent de case en touchant un numéro. | Nombre de marins touchés. |
| B03 · Dieu du volcan | Dessiner une coulée ou toucher un point. Ramener un diamant au temple. | Reliques livrées par les explorateurs. |
| B04 · Enlèvement tropical | Maintenir le doigt sur le pavé pour aspirer en pilotant. Toucher une cage à proximité pour libérer un allié. | Nombre de captures, avec réserve d’énergie et immunité après libération. |
| C01 · Tous à la cale ! | Toucher les fuites et balayer le seau vers le haut. | Niveau inférieur à 100 % à la fin. |
| C02 · Pont suspendu | Répartir les animaux à gauche, au centre ou à droite pour compenser le vent. | Rive atteinte en restant à l’équilibre pendant 61 % du défi. |
| C03 · Décollage immédiat | Annoncer ou transmettre un symbole puis toucher le bouton demandé par un autre joueur. | Jauge commune d’actions réussies. Les instructions expirent de plus en plus vite. |
| F01 · Le partage du butin | Négocier puis toucher « Partager » ou « Voler ». Sélection modifiable avant révélation. | Deux pactes. Partage mutuel +2 chacun, vol isolé +4 au voleur, double vol 0. Un choix absent vaut partage. |
| F02 · Le pirate infiltré | Donner un indice oral, voter et, pour le pirate, tenter de deviner le lieu. | Vote supplémentaire entre les premiers à égalité. Le pirate gagne en cas de nouvelle égalité ou s’il devine le lieu. Camp gagnant +5, perdants +2. |

## Équilibrage automatisé

Chaque case ci-dessous indique la proportion de victoires du boss sur 200 parties simulées à 45 secondes, avec des bots dans tous les rôles. Les graines vont de 1 à 200. Les taux sont arrondis au point de pourcentage. Les objectifs dépendent du nombre de joueurs et de la durée.

| Boss | 3 joueurs | 4 joueurs | 6 joueurs | 8 joueurs |
|---|---:|---:|---:|---:|
| Requin | 45 % | 66 % | 54 % | 41 % |
| Kraken | 50 % | 55 % | 41 % | 41 % |
| Volcan | 52 % | 51 % | 41 % | 36 % |
| Soucoupe | 37 % | 52 % | 39 % | 52 % |

Les bots coordonnés ont gagné toutes les simulations coopératives sur ces mêmes effectifs. Les tests de voix, de difficulté avec de vrais joueurs et de lisibilité sur appareil Cast physique restent à faire. Le pirate infiltré exige des humains dans le tirage normal. Ses bots de test simulent des votes et une éventuelle absence, sans interpréter de paroles.

## Reproduire les essais

Depuis la racine du dépôt, après installation des dépendances, avec Node 24 et Chromium disponible dans `/usr/bin/chromium` ou indiqué par les variables `CHROME` et `CHROMIUM`.

```sh
node --test test/group.test.js
node scripts/crew-balance.js 200
node scripts/check-group.mjs ../captures-groupe
CREW_SHOTS=../captures-salon node scripts/salon-groupe.mjs
```

Le dernier script crée son propre build temporaire et un serveur de laboratoire sur la boucle locale, port 3389 par défaut. On peut cibler un seul jeu, par exemple `node scripts/salon-groupe.mjs B04`. Chaque scénario utilise quatre contextes de téléphone distincts en 360 × 640 et une TV Web en 1280 × 720, avec mode léger, mouvements réduits et horloge pilotée. Les appuis et glissements passent par l’interface et le WebSocket. La simulation avance ensuite à l’échéance. Cela permet de contrôler le rendu, les commandes, les vues publiques et l’affichage du résultat, sans mesurer la durée réelle du défi.

## Vérifications réalisées

- Node 24.22.3 a passé les 48 tests de groupe. Ils couvrent notamment les effectifs minimum et maximum, les transitions entre joueur et bot, l’expiration, les secrets de rôle, les gains du bluff et la fin idempotente.
- Chromium 156.0.8078.79 sous Linux a produit 42 rendus à huit participants, avec une TV et deux vues de téléphone par défi. Les deux commandes tactiles testées par défi ont produit 28 gestes au total.
- Le laboratoire a exécuté les 14 parcours depuis le salon jusqu’au résultat de la première épreuve avec quatre téléphones simulés et une TV Web associés par code. Le script contrôle notamment les dimensions des boutons, les messages d’action et l’absence de champs privés dans la vue TV.
- Pour le test du seau, la première assertion attendait moins de 32 % d’eau alors que les fuites continuent à remplir la cale. Le test vérifie désormais la baisse par rapport au niveau immédiatement avant les quatre gestes. Ce changement porte sur le test. La règle reste identique.

[Planche des écrans TV et téléphone](defis-groupe.jpg) · [Journal des scénarios](defis-groupe.log)
