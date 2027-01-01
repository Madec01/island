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

La version WebGL anime le tissu et la végétation sur la géométrie 3D. Le shader projette l’image Cycles selon la caméra d’origine pour conserver ses ombres. Cette technique suppose une vue fixe. La légère avancée pendant les chutes s’applique à tout le plateau. Le rendu de secours compose directement le fond précalculé, la mer et les effets animés. Les personnages utilisent les mêmes poses Blender en planches 2D dans les deux modes. Seul le contenu de public/art part avec le build, les scènes et GLB de création en sont exclus.

Le paramètre `?lite=1` force le rendu léger. En l’absence de WebGL 2 ou avec l’économie de données active, aucun chargement du GLB. Si la cadence ralentit durablement, le moteur réduit la résolution 3D puis bascule sur le rendu léger. L’attribut data-board du canvas indique le mode affiché, 3d ou lite. Un test Chromium avec SwiftShader vérifie aussi la perte du contexte. Il ne préjuge pas des performances sur une télévision physique.

## Vue mobile V1.1

`portrait.py` recharge la même scène dans Blender, place une deuxième caméra orthographique au-dessus du lagon et exporte `art/portrait.webp` en 1024 × 1024. Vite l’intègre aux ressources et le navigateur charge cette vue sur téléphone. Les panneaux de `art/touch.js` sont des commandes HTML natives de 48 px minimum pendant le choix du joueur. Les spectateurs et les personnes ayant validé voient des indicateurs passifs. Les personnages, le décor en mouvement et les chutes sont animés sur le canevas. Les étapes, la logique et les gains sont communs à la vue large. La commande `TOUCH_ONLY=1 node scripts/check-board.mjs` vérifie les appuis et produit les captures mobiles isolées.
