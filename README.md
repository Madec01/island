# À la dérive · V1.1

**[Jouer en solo sur GitHub Pages](https://madec01.github.io/island/)** · **[Télécharger le ZIP Salon](https://madec01.github.io/island/Salon.zip)**

Sur le site, affronte des robots sur un seul appareil. Pour jouer entre amis sur le même Wi-Fi, installe Node.js 24 LTS sur le PC, extrais le ZIP Salon puis lance `LANCER_LE_JEU.bat`. Laisse le terminal ouvert. Scanne le QR du PC, crée la partie et confirme l’association. Les invités scannent ensuite le nouveau QR.

Jeu de salon en français pour 2 à 8 joueurs. Chacun a son navigateur privé. L’écran commun est facultatif. La machine qui lance Node conserve la partie en mémoire. Aucun compte de joueur.

**[Jouer uniquement sur téléphone](MOBILE.md) · [Ajouter un écran à la partie](ECRAN.md)**

Le ZIP Salon permet de jouer en réseau privé immédiatement après installation de Node. Pour jouer sans PC chez soi, une mise en ligne reste nécessaire. Le service multijoueur distant reste à héberger. [Configuration Cast](TELE.md). Voir aussi [le bilan de recette](RECETTE.md), [l’atelier Blender](art/README.md), [les crédits](CREDITS.md).

## Installation locale depuis les sources

Utiliser Node.js 24 LTS et npm. Depuis le répertoire du projet décompressé, exécuter les commandes suivantes.

```sh
npm ci
npm run play
```

La commande `play` construit les pages puis démarre le serveur. Pour une archive contenant déjà `dist`, `npm ci --omit=dev` puis `npm start` suffisent. Dans le ZIP Salon, le build et les dépendances sont déjà fournis. Les lanceurs `LANCER_LE_JEU.bat` (ou `Jouer.cmd`) et `Jouer.command` installent les dépendances si nécessaire. Une fois les dépendances et le build installés, le jeu local fonctionne sans Internet. Cast exige Internet, HTTPS et une configuration supplémentaire.

- Ouvrir sur le téléphone l’adresse IPv4 **Téléphones** indiquée dans le terminal. Sur le PC, utiliser également cette adresse pour que le QR soit accessible sur le Wi-Fi. `localhost` désigne l’appareil qui ouvre le lien.
- Pour tester seul sur le PC, ouvrir [le jeu](http://127.0.0.1:3000/) et ajouter au moins un robot. Pour jouer plusieurs personnes sur une machine, utiliser des onglets ouverts indépendamment ou des profils distincts.
- Vérifier [la santé du service](http://127.0.0.1:3000/health). La réponse doit contenir `ok: true` et `lab: false`. Si le port est occupé, choisir une autre valeur de `PORT` dans l’environnement de Node.
- En cas d’écran bloqué en reconnexion, vérifier le serveur, le réseau des invités, l’origine, le proxy WebSocket et le certificat. Conserver l’onglet initial et le recharger pour reprendre son personnage. Quitter explicitement révoque le jeton du joueur.
- Ne pas arrêter le serveur, suspendre le PC ou déployer une mise à jour en pleine partie. Après une coupure, le bot intervient après 3,5 s et l’hôte est transféré après 5 s. Un salon sans humain connecté est supprimé après 30 minutes. Après le début, les arrivants suivent le jeu et peuvent rejoindre à la revanche selon les places disponibles.

## Déploiement

### Site et serveur ensemble

Un processus Node sur une instance persistante avec HTTPS en frontal, WebSocket autorisé sur la racine, délai proxy supérieur à 60 s. Une seule réplique, sans mise en veille. L’instance doit rester active pendant les parties. Aucun stockage externe n’est requis. En production, définir `NODE_ENV=production`, `PORT` selon le fournisseur et `ORIGINS` à la liste exacte des origines HTTPS autorisées, séparées par une virgule, sans slash final. À défaut, seule la même autorité hôte et port est acceptée. Ne pas exposer le mode laboratoire.

```sh
npm ci
npm run build
NODE_ENV=production PORT=3000 ORIGINS=https://jeu.example.org npm start
```

La configuration publique est lue par Vite à la compilation dans `.env.local` ou l’environnement de build. Les variables de serveur sont lues dans l’environnement du processus Node. Copier `.env.example` et adapter les valeurs. Laisser `VITE_WS_URL` vide pour l’origine du site et `VITE_PUBLIC_BASE_URL` vide pour le dossier courant. En HTTPS, WSS est obligatoire. Le bouton Cast est inactif tant que l’identifiant est absent.

Autre méthode avec Docker, après adaptation du domaine et de l’ID.

```sh
docker build --build-arg VITE_CAST_APP_ID=ID_RECU -t aladerive .
docker run --rm -p 3000:3000 -e ORIGINS=https://jeu.example.org aladerive
```

### Site séparé sur GitHub Pages

GitHub Pages publie la racine de la branche `gh-pages` de [Madec01/island](https://github.com/Madec01/island). Pour reproduire la version solo, lancer `npm ci`, puis `npm run build -- --mode pages` sans VITE_WS_URL. Vérifier avec `node scripts/pages.js`. Copier le contenu de dist dans la branche de publication en conservant .nojekyll et Salon.zip. Ce dernier contient la version réseau local compilée en mode standard, avec le serveur et ses dépendances.

GitHub Pages ne peut pas exécuter le serveur Node. Tant que le serveur WSS reste à héberger, les entrées TV et récepteur du site renvoient à l’accueil solo. Les URL suivantes s’appliquent après configuration du multijoueur distant.

| Entrée | URL de configuration |
| --- | --- |
| Joueurs | https://madec01.github.io/island/ |
| Plateau | https://madec01.github.io/island/tv.html |
| Récepteur | https://madec01.github.io/island/receiver.html |

1. Déployer le serveur Node sur un hébergement compatible WSS. Dans son environnement, inclure `https://madec01.github.io` dans `ORIGINS`. Contrôler `/health`.
2. Définir `VITE_PUBLIC_BASE_URL=https://madec01.github.io/island/`, `VITE_WS_URL=wss://jeu.example.org/` en remplaçant le domaine par le domaine réel du serveur, puis `VITE_CAST_APP_ID` si disponible.
3. Exécuter `npm ci` et `npm run build`. Publier le **contenu** de `dist/` comme artefact GitHub Pages. Les chemins relatifs permettent le sous-dossier. Ne jamais placer le serveur ou des secrets dans le site. Le serveur WSS doit rester disponible indépendamment de Pages.
4. Vérifier les trois entrées HTTPS, le rechargement direct, le code et l’URL décodée du QR depuis un autre appareil. Dans les outils réseau, le WebSocket doit passer en statut 101. Puis suivre [le guide Cast](TELE.md).

## Maintenance et tests

| Commande | Fonction |
| --- | --- |
| `npm test` | Règles, simulations, 42 000 sélections, objets, missions, gestes, réseau de production |
| `npm run test:e2e` | Build et quatre parties Chromium en contextes séparés, écrans et reconnexions |
| `node scripts/e2e.js 3 5 7 6` | Autres effectifs, à lancer après build |
| `node scripts/https.js` | Sous-chemin, HTTPS et WSS sur deux origines locales avec certificat OpenSSL temporaire |
| `npm run test:cast` | Deux SDK simulés dans des navigateurs, vrai serveur et tickets |
| `node scripts/soiree.js` | QR, 1080p, dix individuels et finales, dix revanches et mémoire |
| `node scripts/salon-groupe.mjs` | 25 activités, quatre joueurs dans chaque configuration depuis le salon |
| `node scripts/check-solo.mjs` et `node scripts/check-group.mjs` | Contrôles isolés, jeux et captures |
| `node scripts/matrix.js` | Relecture horodatée à graine fixe et comparaison des 25 simulations |
| `node scripts/association.js` | Association par QR dans un salon déjà ouvert, expiration après deux minutes |
| `node scripts/check-board.mjs` | WebGL, perte de contexte et Canvas léger |
| `npm run chrono` | Trois parties en parallèle à vitesse normale, environ 25 min |
| `node scripts/clip.js` | Montage de captures synchronisées avec FFmpeg |

Les tests d’interface nécessitent Chromium installé, par défaut dans `/usr/bin/chromium`. Utiliser les variables `CHROMIUM` et `CHROME` pour indiquer le chemin ailleurs. Les scripts sont destinés à un poste de développement local. Ils lancent des services temporaires en boucle locale. Ne pas lancer deux copies du même script en parallèle.

### Laboratoire

Après le build, arrêter tout autre serveur sur le même port et exécuter `npm run lab` sous Linux ou macOS. Sous PowerShell, exécuter `$env:LAB='1'` puis `node server.js`. Ouvrir [le laboratoire](http://127.0.0.1:3000/lab.html?ref=1&seed=78). Constituer le salon sur la première vue mobile, associer la télé et ajouter des robots. Régler la vitesse à 0 pour figer, à 1 pour reprendre. Les valeurs 2, 5, 10, 20, 50, 100 accélèrent la partie. Le champ latence retarde les envois de l’hôte en millisecondes.

Ajouter à l’adresse `?seed=78&game=B02` pour imposer un défi compatible, `?event=Séisme` pour un événement, ou `?ref=1` pour le programme de référence à quatre sur 12 manches. Ces options valent aussi sur la page joueur. Le paramètre graphique `?lite=1` est indépendant. En production, la page laboratoire ne monte aucun panneau et le serveur ignore les commandes de test.

## Architecture

- `engine.js` orchestre les échéances, la projection privée, la reprise des bots et le journal comptable. Le verrouillage et la révélation sont distincts. La démonstration recrée ensuite une instance vierge pour le décompte. Les équipes et rôles sont affichés durant la démonstration. La finale réutilise le cycle du plateau avec trois coffres.
- `rules.js` gère les calendriers, les effets de poche, les partages, les missions, les récompenses et le départage. La graine publique ne commande que l’ordre des conflits. Les décisions cachées restent sur le serveur.
- `server.js` sert les fichiers et WebSocket. Version 1, code, partie, manche, identifiant de phase, séquence, horodatage et ID d’action. Simulations à pas fixe de 50 ms, instantanés à 10 Hz pour les jeux et 4 Hz pour le plateau. Les jetons restent dans la mémoire serveur et le stockage de session des onglets. Pas de compte client, pas de sauvegarde sur disque.
- `games/solo.js`, `games/group.js` et modules associés portent les consignes, entrées, calculs, vues et bots. Les ressources graphiques sont mutualisées. Voir `CONTRACT`. Les jeux ne créent pas de boucle ni de timer permanents. Changer de scène remplace les contrôles et libère l’instance précédente.
- `client.js`, `board.js`, `audio.js` et `cast.js` sont communs aux trois entrées HTML. L’écran Cast utilise le même plateau public que la page TV. Le bundle Three.js est importé à la demande. Les fichiers de création restent hors du build.

Pour vérifier une archive Salon décompressée, démarrer son serveur puis lancer depuis les sources `node scripts/portable.js http://ADRESSE:3000/` en remplaçant ADRESSE par l’IP affichée. La commande ouvre la page TV, décode les deux QR et joue la première manche avec deux navigateurs. Elle ne modifie aucun salon existant.

## Téléphone hôte

Ouvrir [Entre amis](https://madec01.github.io/island/amis/) et choisir Héberger sur mon téléphone. Les joueurs scannent le QR ou utilisent le code sur la même page. Garder l’onglet hôte au premier plan et le téléphone éveillé, idéalement branché. Il exécute la simulation et détient les états privés, réserver ce mode à un groupe de confiance. Fermer ou recharger cet onglet met fin à la partie. Les invités peuvent reprendre en rechargeant leur propre onglet.

Connexion Internet requise, de préférence sur le même Wi-Fi privé. PeerJS Cloud assure la signalisation et fournit ses relais par défaut, avec STUN Google. Les services de connexion voient les métadonnées réseau. Les données de jeu transitent sur les canaux WebRTC chiffrés. Les réseaux isolés et les restrictions UDP peuvent empêcher la connexion. La version Node reste disponible pour ces cas.

Compiler via `npm run build -- --mode phone` et servir le contenu de dist dans le sous-répertoire amis. La commande `SIM=1 node scripts/phones.js` remplace le transport par un canal inter-onglets pour les tests. La commande sans SIM utilise PeerJS.
