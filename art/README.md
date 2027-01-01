# Atelier de l’île

Toutes les formes et matières du diorama et des huit personnages ont été créées pour **À la dérive** dans Blender par scripts. Les modèles et rendus font partie du projet. Aucune texture, aucun modèle ni aucune animation de bibliothèque externe à attribuer. Les polices de l’interface et le son ont leurs propres crédits.

## Reproduction

Avec Blender 4.3.2, Cycles CPU et ImageMagick 6 prenant en charge WebP, lancer `bash art/build.sh` à la racine du dépôt. Le script régénère les sources et remplace les exports. Dupliquer les fichiers avant toute retouche manuelle. Les scènes sont éditables individuellement dans Blender. Les modèles sont en mètres, axe Z vers le haut et axe X vers la droite. Le script de vérification navigateur `node scripts/check-board.mjs` suppose que Chromium est installé dans `/usr/bin/chromium`, chemin modifiable par la variable CHROMIUM. Il utilise un serveur Vite temporaire sur la boucle locale et crée des captures de contrôle à partir de données de test. Ajouter `ALL_GROUPS=1` pour enregistrer huit personnages regroupés à chaque lieu principal et au banc de sable.

## Manifeste

| Fichier | Fonction |
| --- | --- |
| studio.py | Matériaux procéduraux, volumes, éclairage, caméra, rendu et export GLB |
| crew.py → equipage.blend et source/equipage.glb | Pingouin, grenouille, raton laveur, singe, panda, cochon, canard, requin dans cet ordre |
| poses.py → poses.blend | Clés d’animation communes aux huit personnages, repères nommés sur la timeline de 1 à 61 |
| lagon.py → lagon.blend, source/lagon.glb et source/lagon.png | Maquette à l’échelle, ancrages nommés, matériaux et vue Cycles 1920 × 1080 |
| anchors.json | Ligne de côte et points d’intérêt projetés, repère 1280 × 720 |
| public/art/0.png à 7.png | Portraits 256 × 256 transparents |
| public/art/poses.webp | 88 poses en grille 8 × 11 de cases 144 × 144 |
| public/art/lagon.webp | Lumière et ombres précalculées, vue légère directement affichable |
| public/art/relief.glb | Maillage de diffusion à trois groupes, sans normales ni matières, avec ancrages |
| relief.js et ../board.js | Projection orthographique Three.js, animation du vent, de la mer, des personnages et de la météo |

## Arbitrages et contrôle

La V2.2 emploie les volumes colorés directement dans Blender, deux caméras orthographiques, un éclairage hémisphérique et un soleil avec ombres précalculées à l’ouverture. Les maillages des voiles et des palmiers suivent le vent. Le fichier relief.glb sert aux anciennes versions. La légère avancée pendant les chutes s’applique à tout le plateau. Le rendu de secours compose directement le fond précalculé, la mer et les effets animés. Dans la V1, les personnages utilisent les mêmes poses Blender en planches 2D dans les deux modes. La section Exploration précise les changements de la V2. Les fichiers Blender sont exclus du build.

Le paramètre `?lite=1` force le rendu léger. En l’absence de WebGL 2 ou avec l’économie de données active, aucun chargement du GLB. Si la cadence ralentit durablement, le moteur espace les rendus 3D puis bascule sur le rendu léger. L’attribut data-board du canvas indique le mode affiché, 3d ou lite. Un test Chromium avec SwiftShader vérifie aussi la perte du contexte. Il ne préjuge pas des performances sur une télévision physique.

## Vue mobile V1.1

`portrait.py` recharge la même scène dans Blender, place une deuxième caméra orthographique au-dessus du lagon et exporte `art/portrait.webp` en 1024 × 1024. Vite l’intègre aux ressources et le navigateur charge cette vue sur téléphone. Les panneaux de `art/touch.js` sont des commandes HTML natives de 48 px minimum pendant le choix du joueur. Les spectateurs et les personnes ayant validé voient des indicateurs passifs. Les personnages, le décor en mouvement et les chutes sont animés sur le canevas. Les étapes, la logique et les gains sont communs à la vue large. La commande `TOUCH_ONLY=1 node scripts/check-board.mjs` vérifie les appuis et produit les captures mobiles isolées.

## Exploration V2

### Création et crédits

L’île, les huit animaux et les 56 accessoires de ce répertoire sont des créations originales du projet À la dérive. Les volumes et leurs matériaux sont construits localement par les scripts Python. Aucune extraction de modèle de jeu ni importation de bibliothèque tierce de maillages, de textures ou d’animations. Les pictogrammes Unicode des rencontres utilisent la police de l’appareil. Les modèles et les rendus n’imposent donc aucune attribution à un fournisseur de modèles tiers. Les licences des logiciels utilisés s’appliquent à ces logiciels, notamment Blender, Three.js et les polices embarquées.

| Source | Export ou usage |
| --- | --- |
| `art/exploration.py`, `art/studio.py`, `art/exploration.blend` | Scène Blender de 56 groupes éditables, volumes, matériaux et éclairages |
| `public/art/exploration.glb` | 56 maillages nommés, un par groupe, couleurs sur les sommets |
| `art/props.json`, `public/art/props.webp` | Index de lecture et rendu de secours sur 8 colonnes et 7 rangées de 128 pixels |
| `art/world-anchors.json` | Coordonnées des 9 repères et 10 annexes dans les deux vues. Chaque valeur contient x, y sur 1280 × 720 puis x, y sur 512 × 512 |
| `art/world.js` | Dévoilement, météo, quête, bâtiments, marchands et conséquences du boss. Les animations de la carte utilisent les données publiques. Un gros plan local accompagne les choix privés d’exploration |
| `art/actors.js`, `art/activities.js` | Projection, animation et éclairage WebGL des volumes, feu de camp, coquillages et canot |
| `games/common.js`, `games/crew-art.js`, `games/solo-draw.js` | Insertion des joueurs et accessoires 3D aux coordonnées de jeu, avec dessins de secours |

Les noms `A01–A09` désignent les compagnons, `C01–C08` les constructions, `L01–L10` les lieux, `M01–M05` les marchands et `B01–B04` les boss. Les 20 autres accessoires vont du feu de camp à l’hélicoptère. Les volumes sont animés en JavaScript. Le GLB contient les maillages au repos. Pour les personnages, la V2 charge aussi `art/source/equipage.glb` à la demande via Vite. Les huit modèles sont regroupés par personnage en mémoire. La V2.2 anime les personnages avec un squelette de douze articulations. La planche Blender reste disponible dans le mode léger.

Avec WebGL 2, les objets nécessaires aux deux vues du jeu et aux épreuves sont rendus dans une grille hors écran réutilisée entre les images. L’animation 3D a une cadence propre plafonnée près de 20 images/s. Elle est indépendante des entrées et de la simulation. Les sprites 3D, le fond, les gestes et les indications sont composés sur le même canevas. Les décors des épreuves, les commandes et les zones de collision restent en 2D. Le mode léger et le repli après perte de contexte gardent les mêmes règles. Le paramètre `?lite=1` force les deux replis. Lire les attributs `data-board` pour le relief des deux plateaux et `data-actors` pour les volumes dans les deux vues.

### Reconstruction et vérification

- `bash scripts/art-prep.sh` reconstruit seulement la partie Exploration avec Blender 4.3.2 et Cycles. Le rendu a été exécuté sur CPU avec 24 échantillons par pixel. Cette commande réécrit le fichier Blender et les exports. `bash art/build.sh` reconstruit aussi les scènes de référence.
- `node --test test/art-assets.test.js` contrôle les maillages, les dimensions de la planche de secours, les ancrages et les références croisées des catalogues.
- `node scripts/art-test.mjs` démarre Vite sur le port 6112 de la boucle locale. Le test Playwright exige Chromium, contrôle deux rendus distincts d’une même figurine WebGL, vérifie l’interface privée et produit les captures de développement de `art/checks`. La variable `CHROMIUM` peut remplacer `/usr/bin/chromium`.
- `LITE=1 CLIP=1 node scripts/art-test.mjs` teste le rendu léger et crée aussi `art/checks/exploration.mp4` avec FFmpeg. La vidéo muette de 16 secondes est un montage scripté de scènes exécutées en navigateur, avec des états publics de test et les mots fictifs « Plage » et « Piscine ». Les temps de la simulation sont imposés au rendu. Le clip ne mesure ni la cadence réelle ni la durée d’une partie.
- Les commandes de capture acceptent `DEST` pour isoler un dossier de sortie. Les scripts de rendu utilisent le même port et se lancent l’un après l’autre.

Ces contrôles sont des tests de développement sous Chromium. Ils n’attestent pas d’un essai sur téléviseur, appareil Cast, téléphone physique ou entre amis.

## Archipel et mini-jeux · V2.2

L’accueil attend 950 ms avant d’amorcer la scène et ne bloque aucune commande. L’île et les personnages réutilisent les mêmes moteurs de rendu pendant la partie. Sur le plateau, la caméra mobile couvre 23,6 unités au carré. Le cadre TV mesure 26 unités de large. Les images WebP des versions précédentes restent le repli sans WebGL. Elles ne contiennent pas le nouveau phare. Les noms dans le tableau désignent le script Python, le fichier source Blender et le fichier de diffusion.

| Script | Scène Blender | Modèles distribués | Usage |
|---|---|---|---|
| archipelago.py | archipel.blend | archipel.glb | Île, palmiers, tissu, rapides, voilier, goéland et aile articulée. Le phare est inclus dans la côte. |
| sports.py | sports.blend | sports.glb | 15 objets pour les défis individuels et la finale |
| team.py | team.blend | team.glb | 28 objets pour les équipes, boss, défis coopératifs et bluff |
| salon.py | salon.blend | salon.glb et salon.webp | 16 accessoires publics liés aux jeux de salon |
| arcade.py | arcade.blend | arcade.glb et arcade.webp | 8 modèles des deux défis de la V2.1 |

Chaque commande `blender -b -t 4 --python-exit-code 1 -P art/nom.py` peut être lancée depuis la racine après avoir remplacé nom par le script voulu. L’archipel dépend du fichier lagon.blend. Les fichiers GLB des trois nouvelles familles de défis sont demandés au premier usage. L’animation des huit animaux vient de `puppets.js`. Les maillages du fichier equipage.glb sont répartis sur les articulations en fonction de leurs noms de pièces. Une animation différente pilote la course, la parole, la chute, la nage, le repos, la victoire et la défaite.

Le jeu compose des volumes WebGL avec des décors, effets et commandes en 2D. La caméra ne se déplace pas librement et les collisions conservent leurs coordonnées d’origine. En cas de perte du contexte, les dessins de secours remplacent les objets. La reprise du rendu WebGL nécessite de rouvrir le jeu après la partie.

Pour contrôler chaque vue dans Chromium, exécuter `node scripts/visual-coverage.mjs`, puis `LITE=1 DEST=/tmp/ile-lite node scripts/visual-coverage.mjs`. Le script passe par le moteur de partie pour construire des états publics et privés de test. Il vérifie la taille des vues et le mode de rendu puis enregistre des captures. Les poses et maillages sont couverts par `npm test`. La commande `node scripts/board-phone.mjs` ouvre un salon temporaire sur Pages et vérifie le premier tour avec un robot.
