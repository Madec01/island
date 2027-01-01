# Crédits et manifeste

**À la dérive** est un jeu original produit pour Martin. Les personnages, les décors 3D et les poses ont été conçus pour ce projet dans Blender. Voir [le manifeste détaillé](art/README.md) et les fichiers éditables du dossier art. Les scènes des mini-jeux sont dessinées par le code Canvas des modules games, avec les personnages du projet et certains pictogrammes rendus par la police système de l’appareil. Aucun fichier de police emoji n’est inclus.

## Son

Création instrumentale originale via Sound pour ce projet. Aucun enregistrement provenant d’un morceau existant n’a été importé. Les droits d’utilisation des sorties relèvent des conditions du compte ayant généré les fichiers. Aucune licence CC0 ou exclusivité n’est revendiquée. Il n’y avait pas de bibliothèque musicale fournie avec le cahier des charges. Les indications de génération sont dans public/music/prompts.txt. Les masters WAV sont dans audio-source et les copies de diffusion dans public/music. Pour réexporter, utiliser `sh audio-source/export.sh` avec FFmpeg.

| Fichier | Titre de travail | Usage |
| --- | --- | --- |
| 0.mp3 | Barque en vue | Arrivées, salon |
| 1.mp3 | Les sentiers du lagon | Plateau |
| 2.mp3 | Course aux cocos | Défis rapides |
| 3.mp3 | À voix basse | Coopération et bluff |
| 4.mp3 | La dernière corde | Coffres et hélicoptère |
| 5.mp3 | Or à bord | Fanfare de résultats |

Les effets de confirmation, décompte, chutes, pièces et séquences de statues sont synthétisés par Web Audio. Les morceaux utilisent une compression dynamique commune à la lecture. Les préférences sont locales. Le serveur désigne un seul diffuseur, avec priorité au premier écran TV dont l’audio a pu démarrer.

## Dépendances

- Fredoka et Lilita One distribuées par Fontsource sous SIL Open Font License 1.1. Textes dans public/Fredoka.txt et public/Lilita.txt.
- Three.js, QRCode, Express et ws sont sous licence MIT. Les notices fournies par les paquets figurent dans public/notices et les versions dans package-lock.json.
- Vite, Playwright, Prettier, jsQR et pngjs servent à la construction, au formatage ou aux tests. Les SDK Google Cast restent chargés depuis les domaines officiels et soumis aux conditions de Google. Aucun compte, numéro de série ou secret de déploiement n’est fourni.

## Exploration et salons sur téléphone

Les 56 accessoires de l’extension sont des créations Blender du projet. Les figurines WebGL et la planche de secours partagent les mêmes modèles. Le manifeste figure dans `art/props.json`. Les six pistes Sound de la première version sont conservées. Les effets de tour de parole sont des sons brefs produits par le navigateur.

Le client WebRTC s’appuie sur PeerJS et ses dépendances. Les notices fournies figurent dans `public/notices/`. La version de test native utilise séparément des dépendances de développement facultatives. La distribution Windows x64 inclut le binaire Node.js officiel et son fichier LICENSE-Node.txt.

## Défis 3D du lagon et du port

Huit modèles originaux créés pour À la dérive avec Blender 4.3.2. Hors-bord, étoile, mine, îlot, pince et trois caisses. Aucun modèle externe. [Atelier](art/arcade.blend) et [générateur](art/arcade.py). La commande `blender -b -t 4 -P art/arcade.py` produit le fichier Blender, les maillages à couleurs par sommet dans `public/art/arcade.glb` et les vues précalculées dans `public/art/arcade.webp`. Le moteur Three.js anime les modèles sur une scène transparente superposée au décor Canvas.

## Archipel et accessoires · 2.2

Créations Blender originales du projet. Les quatre scènes [Archipel](art/archipel.blend), [Sports](art/sports.blend), [Équipes](art/team.blend) et [Salon](art/salon.blend) sont fournies avec les scripts de construction et les exports optimisés. Les animaux du premier jeu sont animés par un squelette assemblé dans Three.js à partir des pièces nommées du modèle Blender. Les modèles supplémentaires ne nécessitent aucune attribution de banque d’objets externe. [Manifeste, technique et reproduction](art/README.md).
