# À la dérive · Exploration

**[Jouer depuis mon téléphone](https://madec01.github.io/island/exploration/)** · [Ajouter une TV](https://madec01.github.io/island/exploration/tv.html) · [Version classique](https://madec01.github.io/island/amis/) · [Solo classique](https://madec01.github.io/island/)

Pour 2 à 8 joueurs. Un téléphone par personne, sans compte. L’hôte touche **Héberger sur mon téléphone**, choisit un pseudo et touche **Inviter**. Les autres ouvrent son lien ou scannent son QR. Gardez Internet et laissez le salon ouvert au premier plan sur le téléphone hôte. Les codes de la version classique sont distincts. À trois ou plus, **Jeux de salon** lance directement *Le mot de trop* après la création du salon.

[Guide téléphone](MOBILE.md) · [Guide écran](ECRAN.md) · [Cast et HDMI](TELE.md) · [Recette V2](EXPLORATION.md) · [Équilibrage](proofs/v2/adventure/BILAN.md) · [Atelier Blender](art/README.md) · [Crédits](CREDITS.md)

> Choisis en secret où chercher de l’or. Seul, tu prends tout. À plusieurs, vous partagez. À deux ou plus sur un sol fissuré, plouf ! Encaisse ou tente ta chance. Le plus riche gagne !

Exploration utilise WebRTC avec un relais HTTPS de secours et exécute le jeu sur le téléphone hôte. Chacun doit faire confiance à l’hôte. Dans la variante serveur, le service Node arbitre les parties indépendamment de l’hôte et permet le transfert de ce rôle. Le déploiement permanent de cette variante et le test matériel Chromecast restent en attente. L’écran Web fonctionne dans les deux configurations.

## Archipel Blender · version 2.2

Le téléphone et la TV affichent l’île sous deux angles. Les voiles bougent avec le vent et les animaux courent, nagent et réagissent au résultat. Les mini-jeux intègrent 59 accessoires supplémentaires. Leur rendu combine maillages 3D, effets et commandes 2D. Le mode [léger](https://madec01.github.io/island/exploration/?lite=1) conserve les règles sur les appareils sans WebGL.

![Exploration de la cascade](proofs/blender/cascade.png)

[Voir les contrôles visuels](proofs/blender/) · [Ouvrir les sources Blender](art/README.md)

## Défis 3D · version 2.1

- [Slalom du lagon](https://madec01.github.io/island/exploration/?arcade=lagon) · Choisis la voie de ton hors-bord. Une étoile rapporte deux points, une mine en retire un.
- [Tour du port](https://madec01.github.io/island/exploration/?arcade=port) · Touche le bouton pour lâcher la caisse au passage de la grue. Une pose vaut un point, trois si elle est centrée.

Ouvre le lien de ton choix sur le téléphone hôte, crée un salon et invite tes amis ou ajoute un robot. Pour changer de défi, touche le titre dans le salon, sélectionne la formule et applique. Ces défis peuvent aussi apparaître pendant l’exploration. Chaque joueur voit sa propre scène sur son téléphone. La TV montre toutes les pistes ou les piles. Sans WebGL, le jeu emploie les vues issues de Blender.

![Slalom](proofs/arcade/I11.png) ![Grue](proofs/arcade/I12.png)

## Installation locale depuis les sources

Utiliser Node.js 24 LTS et npm. Depuis le répertoire du projet décompressé, exécuter les commandes suivantes.

```sh
npm ci
npm run play
```

La commande `play` construit les pages puis démarre le serveur. Pour une archive des sources contenant déjà `dist`, `npm ci --omit=dev` puis `npm start` suffisent. Le ZIP Salon V2 contient son build et les dépendances du serveur. Le ZIP disponible à la racine de Pages est celui de la version classique. Les lanceurs `LANCER_LE_JEU.bat` (ou `Jouer.cmd`) et `Jouer.command` installent les dépendances si nécessaire. Une fois les dépendances et le build installés, le jeu local fonctionne sans Internet. Cast exige Internet, HTTPS et une configuration supplémentaire.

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

### GitHub Pages et téléphone hôte

La branche `gh-pages` de [Madec01/island](https://github.com/Madec01/island) conserve l’accueil solo V1, le ZIP local classique et `amis/`. Pour reconstruire l’accueil depuis le dépôt Git, `sh scripts/accueil-stable.sh` crée un dossier temporaire et indique son chemin. L’entrée Exploration utilise la commande suivante, sans variables VITE de serveur distant.

```sh
npm ci
npm run build -- --mode phone
```

Publier le contenu de `dist/` dans le seul sous-dossier `exploration/` de la branche Pages. Conserver les anciens fichiers hachés pendant les parties en cours. Les modèles et pistes se chargent à la demande. L’entrée TV est `exploration/tv.html`. La page `exploration/receiver.html` existe mais le récepteur Cast n’est pas enregistré.

### Variante avec autorité Node et client séparé

1. Déployer le serveur avec HTTPS et WSS, puis vérifier `/health`. Autoriser l’origine réelle du client dans `ORIGINS`.
2. Pour une publication distincte sous `/island/serveur/`, préparer `VITE_PUBLIC_BASE_URL=https://madec01.github.io/island/serveur/`, `VITE_WS_URL=wss://jeu.example.org/` en remplaçant le domaine par l’instance réelle, et éventuellement `VITE_CAST_APP_ID`.
3. Lancer `npm run build` en mode standard et copier le contenu de `dist/` sous cette adresse. Le serveur WSS doit rester disponible indépendamment du site Pages. Seul le serveur charge les banques de sujets et les solutions dans cette configuration.
4. Tester le QR, le code et la reprise avec un autre appareil. Dans les outils réseau, le WebSocket doit passer en statut 101. Vérifier les pages `index.html`, `tv.html` et `receiver.html` du même build.

Pour créer le ZIP de secours depuis Linux ou macOS, exécuter `sh scripts/bundle-local.sh` avec Node 24, npm, zip et unzip. Il contient le serveur, ses dépendances et la version compilée.

## Maintenance et tests

| Commande | Fonction |
| --- | --- |
| `npm test` | Règles, simulations, 84 000 sélections V2, objets, missions, gestes, réseau de production |
| `npm run test:e2e` | Build et quatre parties Chromium en contextes séparés, écrans et reconnexions |
| `node scripts/e2e.js 3 5 7 6` | Autres effectifs, à lancer après build |
| `node scripts/https.js` | Sous-chemin, HTTPS et WSS sur deux origines locales avec certificat OpenSSL temporaire |
| `npm run test:cast` | Deux SDK simulés dans des navigateurs, vrai serveur et tickets |
| `node scripts/soiree.js` | QR, 1080p, dix individuels et finales, dix revanches et mémoire |
| `node scripts/salon-groupe.mjs` | 25 activités, quatre joueurs dans chaque configuration depuis le salon |
| `node scripts/check-solo.mjs` et `node scripts/check-group.mjs` | Contrôles isolés, jeux et captures |
| `node scripts/matrix.js` | Relecture horodatée à graine fixe et comparaison des 43 simulations |
| `node scripts/association.js` | Association par QR dans un salon déjà ouvert, expiration après deux minutes |
| `node scripts/check-board.mjs` | WebGL, perte de contexte et Canvas léger |
| `node scripts/chrono-v2.js` | Neuf parties en parallèle à vitesse normale, environ 26 min |
| `node scripts/validate-v2.js` | Catalogue, compatibilité, 20 missions et 256 parcours |
| `node scripts/salon-social.mjs` | 16 jeux de salon en navigateur dans les deux configurations |
| `node scripts/social-browser.mjs` | Manipulation des 16 jeux de salon en Chromium |
| `node scripts/adventure-audit.mjs` | 5 040 paires de scènes rejouées avec et sans TV |
| `node scripts/adventure-check.mjs` | Commandes tactiles des scènes individuelles et collectives |
| `node scripts/art-test.mjs` | Décors et modèles WebGL, vue légère avec LITE=1 |
| `node scripts/public-host.js` | Site public, invitation et premier tour avec robot |
| `node scripts/clip.js` | Montage de captures synchronisées avec FFmpeg |

Les tests d’interface nécessitent Chromium installé, par défaut dans `/usr/bin/chromium`. Utiliser les variables `CHROMIUM` et `CHROME` pour indiquer le chemin ailleurs. Les scripts sont destinés à un poste de développement local. Ils lancent des services temporaires en boucle locale. Ne pas lancer deux copies du même script en parallèle.

### Laboratoire

Après le build, arrêter tout autre serveur sur le même port et exécuter `npm run lab` sous Linux ou macOS. Sous PowerShell, exécuter `$env:LAB='1'` puis `node server.js`. Ouvrir [le laboratoire](http://127.0.0.1:3000/lab.html?ref=1&seed=78). Constituer le salon sur la première vue mobile, associer la télé et ajouter des robots. Régler la vitesse à 0 pour figer, à 1 pour reprendre. Les valeurs 2, 5, 10, 20, 50, 100 accélèrent la partie. Le champ latence retarde les envois de l’hôte en millisecondes.

Ajouter à l’adresse `?seed=78&game=B02` pour imposer un défi compatible, `?global=G05` pour un événement, `?scene=L06` pour une rencontre, `?quest=0` pour une quête, ou `?ref=1` pour le programme de référence à quatre sur 12 manches. Ces options valent aussi sur la page joueur. Le paramètre graphique `?lite=1` est indépendant. En production, la page laboratoire ne monte aucun panneau et le serveur ignore les commandes de test.

## Architecture

- `engine.js` orchestre les échéances, la projection privée, la reprise des bots et le journal comptable. Le verrouillage et la révélation sont distincts. La démonstration recrée ensuite une instance vierge pour le décompte. Les équipes et rôles sont affichés durant la démonstration. La finale réutilise le cycle du plateau avec trois coffres.
- `rules.js` gère les calendriers, les effets de poche, les partages, les missions, les récompenses et le départage. En V2 le numéro public ne permet pas de retrouver la graine des conflits. Les décisions cachées restent sur le serveur.
- `server.js` sert les fichiers et WebSocket. Version 1, code, partie, manche, identifiant de phase, séquence, horodatage et ID d’action. Simulations à pas fixe de 50 ms, instantanés à 10 Hz pour les jeux et 4 Hz pour le plateau. Les jetons restent dans la mémoire serveur et le stockage de session des onglets. Pas de compte client, pas de sauvegarde sur disque.
- `games/solo.js`, `games/group.js` et modules associés portent les consignes, entrées, calculs, vues et bots. Les ressources graphiques sont mutualisées. Voir `CONTRACT`. Les jeux ne créent pas de boucle ni de timer permanents. Changer de scène remplace les contrôles et libère l’instance précédente.
- `client.js`, `board.js`, `audio.js` et `cast.js` sont communs aux trois entrées HTML. L’écran Cast utilise le même plateau public que la page TV. Le bundle Three.js est importé à la demande. Les fichiers de création restent hors du build.

Pour vérifier une archive Salon décompressée, démarrer son serveur puis lancer depuis les sources `node scripts/portable.js http://ADRESSE:3000/` en remplaçant ADRESSE par l’IP affichée. La commande ouvre la page TV, décode les deux QR et joue la première manche avec deux navigateurs. Elle ne modifie aucun salon existant.

## Téléphone hôte

Ouvrir [Exploration](https://madec01.github.io/island/exploration/) et choisir Héberger sur mon téléphone. Les joueurs scannent le QR ou utilisent le code sur la même page. Garder l’onglet hôte au premier plan et le téléphone éveillé, idéalement branché. Il exécute la simulation et détient les états privés, réserver ce mode à un groupe de confiance. Fermer ou recharger cet onglet met fin à la partie. Les invités peuvent reprendre en rechargeant leur propre onglet.

Connexion Internet requise, de préférence sur le même Wi-Fi privé. PeerJS Cloud assure la signalisation et fournit ses relais par défaut, avec STUN Google. Les services de connexion voient les métadonnées réseau. Sur GitHub Pages, l’hôte enregistre également le salon sur le [relais HTTPS](https://ile-salon-madec01.madec.chatgpt.site). Les invités passent automatiquement par ce service si la connexion directe tarde ou échoue. Le relais voit les codes, les identifiants de liaison, les clés publiques et les horaires. Les commandes et les états de jeu sont chiffrés dans les navigateurs via Web Crypto (ECDH P-256 et AES-GCM). Le relais distribue les clés publiques. Partagez le code uniquement avec vos invités. Les salons silencieux depuis plus de 25 secondes deviennent introuvables. Le service nettoie les données inactives depuis plus de deux minutes lors des créations et périodiquement au fil des requêtes.

Le [Worker](relay/worker.js) est déployé séparément de GitHub Pages et utilise une base D1 liée sous le nom `DB` avec ce [schéma](relay/schema.sql). Le relais ajoute de la latence, surtout pour les jeux de réflexes. Sa disponibilité dépend des quotas de l’hébergement. Le test en ligne `node scripts/check-relay.mjs` ouvre plusieurs contextes Chromium sans WebRTC et utilise le véritable service. La version Node locale peut fonctionner hors ligne.

Compiler via `npm run build -- --mode phone` et servir le contenu de dist dans le sous-répertoire exploration. La commande `SIM=1 node scripts/phones.js` remplace le transport par un canal inter-onglets pour les tests. La commande sans SIM utilise PeerJS et, sur la page publique, le relais de secours.


Le test `SIM=1 QUICK=1 node scripts/phones.js` ajoute une troisième personne et associe un écran par QR. Pour tester de véritables canaux WebRTC avec des clients Node sur la même machine, utiliser Node 24, installer les dépendances facultatives, puis lancer les essais depuis le dépôt.

```sh
npm install --prefix .rtc @roamhq/wrtc peer https-proxy-agent@7
NODE_PATH="$PWD/.rtc/node_modules" node scripts/rtc-local.mjs
NODE_PATH="$PWD/.rtc/node_modules" SIGNAL=public QUICK=1 node scripts/rtc-local.mjs
```

La première commande de test utilise une signalisation locale. La seconde sollicite PeerJS Cloud. Sur un réseau qui exige un proxy, conserver les variables HTTPS_PROXY et NODE_USE_ENV_PROXY=1 du poste. Les tests ne demandent ni caméra ni accès au micro.
