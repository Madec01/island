# Équilibre de l’île et de la finale

## Ce que montrent les simulations

Dans la première expérience à quatre sur douze manches, le seul profil qui fonçait sur le plus gros pot a terminé en tête dans **83,1 %** des cas avant la finale, égalités incluses. Ses adversaires choisissaient souvent au hasard ou cherchaient des annexes. Ce profil a bénéficié du peu de concurrence sur les gros pots.

Dans la seconde expérience à quatre, deux ou trois joueurs peuvent convoiter le même pot. Le profil « maximum » gagne 34,0 % des parties où il est le seul représentant de cette stratégie, 0,0 % quand deux la suivent et 0,0 % quand trois la suivent. Ces pourcentages sont individuels, avec partage des victoires ex æquo. Ils portent respectivement sur 471, 381 et 51 parties. Les joueurs qui visent systématiquement le maximum se retrouvent ensemble sur chaque site fissuré.

Stratégie | V1 | Exploration | Exploration, plusieurs chasseurs
--- | --- | --- | ---
alternance | 28,1 % | 28,4 % | 15,1 %
explo | 15,6 % | 25,9 % | —
marché | 20,0 % | 16,1 % | —
maximum | 35,4 % | 34,7 % | 11,5 %
opportuniste | 43,2 % | 40,8 % | 19,4 %
second | 21,0 % | 19,4 % | 54,1 %
sûr | 25,0 % | 17,9 % | —
variable | 12,5 % | 15,0 % | 26,1 %

« Sûr » vise le plus gros pot stable, « second » vise le deuxième pot et « alternance » passe de l’un des deux premiers à l’autre à chaque tour. « Opportuniste » ne vise le plus gros pot que s’il vaut au moins 1,5 fois le meilleur choix sûr. « Variable » choisit parmi les trois premiers. « Explo » et « marché » privilégient leur annexe respective lorsqu’elle existe. Les profils sont répartis par permutation, sans accès aux intentions adverses.

## Part de chaque source dans l’or final

Version | Plateau net | Défis et fin de manche | Coffres finaux | Sauvetage | Missions | Moyenne par joueur
--- | --- | --- | --- | --- | --- | ---
V1 | 51,0 % | 36,8 % | 4,2 % | 2,8 % | 5,3 % | 108,4
Exploration | 56,0 % | 34,2 % | 3,8 % | 2,5 % | 3,5 % | 121,5

Le plateau net inclut achats, constructions, transactions et pertes. La fin de manche comprend notamment les revenus de cabane et la conversion des objets restants. Le sauvetage simule un gain de 0 à 6 pour chaque joueur. Les coffres suivent les règles normales et les missions valent 8 si le compteur serveur est atteint.

Version | Tête changée par les coffres | Puis par le sauvetage | Puis par les missions | Entre la dernière manche et le podium
--- | --- | --- | --- | ---
V1 | 8,4 % | 3,8 % | 4,0 % | 11,7 %
Exploration | 9,0 % | 3,6 % | 5,7 % | 13,0 %

Un changement du groupe des gagnants compte une fois, y compris lors d’une égalité. Le calcul utilise les départages du serveur. Les colonnes ne s’additionnent pas car une première inversion peut être annulée plus tard.

## Position à la table

Effectif | Référence 1/n | Premier siège V1 | Premier siège Exploration | Chutes V1 | Chutes Exploration
--- | --- | --- | --- | --- | ---
2 | 50,0 % | 49,9 % | 49,1 % | 11,3 % | 5,8 %
3 | 33,3 % | 34,1 % | 34,7 % | 17,2 % | 9,1 %
4 | 25,0 % | 24,3 % | 25,3 % | 23,0 % | 16,0 %
5 | 20,0 % | 19,1 % | 19,8 % | 26,4 % | 21,4 %
6 | 16,7 % | 17,1 % | 17,1 % | 26,2 % | 21,2 %
7 | 14,3 % | 14,6 % | 14,4 % | 31,9 % | 28,5 %
8 | 12,5 % | 12,9 % | 12,4 % | 30,1 % | 26,4 %

Les proportions de chutes sont rapportées aux visites sur le plateau avant la finale. Les places sont permutées à chaque simulation. Les écarts au taux de référence incluent le hasard d’échantillonnage, les choix secrets et les effets d’ordre du moteur.

## Rencontres et compagnons

Sur 1 260 000 visites des tables ordinaires d’Exploration, 65 348 rencontres personnelles ont été ouvertes (5,2 % des visites, toutes visites confondues). Le tirage de 35 % porte sur les seules visites ordinaires éligibles. Les marchands ont reçu 58 629 visites et 0 achats avec débit net (0,0 %). Dans cette simulation, le comportement automatique de sortie des bots interrompt les achats en deux temps. Ce résultat mesure le fonctionnement des bots et ne permet pas de conclure que les joueurs délaisseront le marché.

Dans un contrôle complémentaire de 5 000 visites, les acheteurs simulés sélectionnent une proposition accessible hors revente puis confirment. Les cinq marchands ont le même nombre de visites. Un achat payant implique un débit strictement positif, même si un bonus compense ensuite son coût. Les offres gratuites sont décomptées à part.

Sac au départ | Visites | Achats payants | Taux | Offres gratuites acceptées | Prix moyen payé
--- | --- | --- | --- | --- | ---
0 | 1 250 | 0 | 0,0 % | 250 | —
3 | 1 250 | 640 | 51,2 % | 250 | 2,5
35 | 1 250 | 1 125 | 90,0 % | 125 | 4,8
100 | 1 250 | 1 125 | 90,0 % | 125 | 4,8

Compagnon | Manches de présence | Aides enregistrées | Or direct
--- | --- | --- | ---
Singe | 11 558 | 3 798 | 3 798
Perroquet | 0 | 0 | 0
Tortue | 0 | 0 | 0
Chien | 0 | 0 | 0
Grenouille | 0 | 0 | 0
Crabe | 0 | 0 | 0
Aigle | 0 | 0 | 0
Caméléon | 0 | 0 | 0
Bébé dragon | 0 | 0 | 0

Seuls les bonus directs du chien et du singe sont monétisés dans cette colonne. Pour les compagnons d’information, une indication affichée compte comme une aide potentielle. Aucune valeur monétaire n’est attribuée aux informations ni aux pertes évitées. Les profils ne cherchent pas spécialement les animaux. Un faible nombre de présences limite l’interprétation, notamment pour les compagnons rares.

Un contrôle ciblé de 128 paires de visites par compagnon complète ces observations. Chaque paire rejoue le tour avec et sans animal dans une situation où son pouvoir peut servir. Les sacs de 0, 3, 35 et 100 pièces sont répartis à parts égales. Les tirages de décor et de rencontre restent fixes dans les deux branches. Ces gains nets incluent les pertes évitées et sont conditionnels à la présence de la menace.

Compagnon | Gain moyen sur la visite ciblée | Visites avec gain ou perte évitée | Aides d’information
--- | --- | --- | ---
Singe | 1,00 | 128 | 0
Perroquet | 0,00 | 0 | 128
Tortue | 4,50 | 64 | 0
Chien | 2,00 | 128 | 0
Grenouille | 3,00 | 128 | 0
Crabe | 1,50 | 64 | 0
Aigle | 0,00 | 0 | 128
Caméléon | 1,50 | 64 | 0
Bébé dragon | 4,50 | 64 | 0

## Protocole et limites

- Le relevé initial [economy.json](economy.json) conserve 21 000 parties de plateau avant finale et missions, réparties sur 2 à 8 joueurs et 10, 12 ou 14 manches. Les 1 260 000 visites ont entraîné 35 491 pertes involontaires (2,82 %), avec un maximum de 10 pièces. Aucun solde négatif, dépassement du plafond, écart de journal ou partie sans découverte n’a été détecté. Le script contrôle le coffre à chaque visite.
- Le second relevé [compare.json](compare.json) rassemble 56 000 parties. Les tableaux globaux utilisent 21 000 parties par version, soit 1 000 parties pour chaque combinaison. Le scénario supplémentaire de douze manches contient trois profils « maximum » dans un vivier de huit, avec tirage sans remise selon l’effectif.
- Les deux versions utilisent le moteur du projet en mode 1 ou 2, le même paramétrage des durées, les mêmes graines de départ et les règles de récompense correspondantes. La composition des calendriers peut diverger. Les défis, y compris le sauvetage, reçoivent des scores synthétiques indépendants du profil. La simulation reproduit les paiements, les objets, les duels et les missions. Elle ne mesure ni l’adresse tactile ni la compréhension humaine.
- Les totaux par source sont rapprochés du score final. Les rejouements de commandes sont rejetés. Le journal des mouvements du plateau est recalculé à chaque visite d’Exploration. Les tests de quête effectuent 672 parcours orientés vers les objectifs, distincts des agents de cette simulation. Une quête ignorée par les joueurs peut rester inachevée.
- Le [contrôle des scènes](audit.json) rejoue 5 040 paires sur données synthétiques. Le [contrôle Chromium](adventure.json) vérifie les dimensions et actions de 83 scènes. La [planche de captures](contact.jpg) donne six exemples de commandes privées. Ces tests ne constituent pas une recette sur appareils physiques.
- Les données sont un relevé du développement. Les dernières corrections des itinéraires protégés contre la météo et du laboratoire peuvent faire varier des valeurs lors d’une nouvelle exécution. Les probabilités des paliers et du casino restent fixes pour tous.

## Commandes depuis la racine

```sh
node --test test/adventure*.test.js
node scripts/adventure-check.mjs proofs/v2/adventure
node scripts/adventure-audit.mjs proofs/v2/adventure/audit.json
node scripts/adventure-economy.mjs 1000 proofs/v2/adventure/economy.json
node scripts/adventure-compare.mjs 1000 proofs/v2/adventure/compare.json
node scripts/adventure-companions.mjs
node scripts/adventure-shops.mjs
node scripts/adventure-report.mjs
```
