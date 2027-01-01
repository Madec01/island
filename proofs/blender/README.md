# Vérifications de la version 2.2

[Démonstration muette de 16 secondes](archipel.mp4) · Montage de scènes sur horloge de test.
Les captures ont été produites dans Chromium avec WebGL logiciel, à partir de données de test. L’île est rendue avec deux caméras. Les personnages et accessoires ont leurs propres mouvements. Les décors de défis, les indicateurs de jeu et les boutons sont composés en deux dimensions. La version légère conserve les contrôles et les gains du même moteur.

| Accueil | Choix du lieu |
| --- | --- |
| ![Accueil](accueil.png) | ![Choix](choix.png) |

![Personnages](studio.png)

| Jeux individuels | Défis de groupe |
| --- | --- |
| ![Noix de coco](I01-tv.png) | ![Régate](E01-tv.png) |
| ![Totems](I05-tv.png) | ![Cuisine](E02-tv.png) |
| ![Volcan](I08-tv.png) | ![Duo](E04-tv.png) |
| ![Requin](B01-tv.png) | ![Kraken](B02-tv.png) |
| ![Vote](S01-tv.png) | ![Portrait](S15-tv.png) |
| ![Pont](C02-tv.png) | ![Finale](HELI-tv.png) |

Le script `scripts/visual-coverage.mjs` rend 43 activités en deux formats, puis la même vérification est lancée avec `LITE=1`. Les 172 vues couvrent un instant de chaque défi à quatre joueurs. Le contrôle automatique vérifie le moteur de rendu actif et les dimensions de chaque image. La logique, le serveur, les parties complètes et les commandes sont vérifiés séparément. Ces essais ne mesurent pas la fluidité sur des téléphones physiques. La validation Chromecast matérielle reste en attente.
