# Recette V1.1 · À la dérive

Le jeu a été exécuté avec Node 24.22.3, npm 11.19.1, Chromium 156.0.8078.79 sur Linux, Playwright 1.66.1, Vite 8.4.6 et Blender 4.3.2. Les clients mobiles sont des contextes de navigateur indépendants avec vue tactile. Les tests ne constituent pas une soirée humaine.

## Ce que les essais établissent

- **Téléphones seuls.** Du salon à la revanche à chaque effectif de 2 à 8 joueurs. Le navigateur bloque le SDK Cast et les pages TV et récepteur. Aucune tentative de les charger, aucun écran associé. L’invitation propose un lien et un QR. Le test utilise aussi le code à six caractères.
- **Écran Web.** Même classique à quatre. Deux téléphones changent de vue séparément. Le Kraken vise les cases 1 et 3. La TV est fermée à 0,7 seconde de l’impact dans la simulation. Les alertes reviennent après association et les deux impacts concordent. Un retrait manuel pendant la visée sur l’iceberg conserve la trajectoire et produit un seul tir. Les gains sont comparés après chaque défi.
- **Association.** Le QR temporaire de l’écran expire après deux minutes. Le premier lien est refusé après rotation, le second associe un salon ouvert dans un autre onglet. Le serveur refuse la commande d’un invité, vérifie l’usage unique, le retrait et la priorité musicale. Le premier QR permet aussi de créer un salon. Celui du salon permet de rejoindre.
- **ZIP Salon.** Décompression et lancement du serveur local sur Linux. La demande d’ouverture du navigateur a été capturée puis son URL IPv4 a été utilisée dans Chromium. Requêtes Web hors de cette adresse bloquées, destination WebSocket contrôlée. Deux QR décodés, deux joueurs, une TV, gains de 18 et 12, gestes et résultat de Tsunami à vitesse normale. Le réseau privé est virtuel. La coupure physique d’Internet et le fichier BAT sous Windows restent à essayer.
- **À finir hors de cet environnement.** Déployer les pages HTTPS et le service WSS, enregistrer l’URL réelle de receiver.html et l’appareil Cast, reconstruire avec son identifiant public, puis vérifier une soirée avec de vrais téléphones et un téléviseur. Les accès et la publication ont été reportés. Voir [le guide écran](ECRAN.md) et [la procédure Cast](TELE.md).

## Télévision et réseau

| Vérification | État | Périmètre |
| --- | --- | --- |
| Écran Web vérifié | Oui | Salon, association unique, QR, 720p et 1080p, révélation, défis, finale et revanche |
| Protocole Cast simulé | Oui | Deux contextes Chromium avec doublures des SDK, vrai serveur, ticket, premier envoi perdu, répétition, accusé de réception, rechargement et perte TV |
| Session Cast réelle établie | Non vérifié | Aucun ID enregistré ni appareil physique dans cette session |
| Partie complète vérifiée sur Chromecast | Non vérifié | Modèle et version inconnus |
| HTTPS et WSS | Vérifiés en local | Certificat de test, deux origines, pages sous /island/, rechargement, QR suivi, receiver.html accessible. Pas de publication Internet |
| Téléphones seuls | Oui en simulation | Parties complètes sans écran commun |
| Android, iPhone, navigateur de TV et HDMI physiques | Non vérifié | À essayer sur les appareils de la soirée |

Le scénario à quatre a utilisé le programme I01 E01 B02 I04 C03 E03 I07 F01 B03 I10 E04 I06 puis HELI. Deux volcans, la grotte et la plage ont donné 0, 0, 12, 4. La jungle délaissée passe de 6 à 9. Pas de mission ni de destination personnelle dans la vue publique avant le verrouillage. Le scénario inclut le rechargement d’un téléphone pendant E01, la fermeture et la réassociation de la TV pendant B02 et le retour au salon avec les mêmes joueurs et les scores à zéro.

Les parcours de 2 à 8 joueurs utilisent des phases pilotées dans le laboratoire. Les gestes sont automatisés et certaines phases avancent directement à l’échéance. Le test individuel a enchaîné dix retours au salon, chacun après un défi ciblé et une finale. Le script de groupe contrôle les gestes et les limites des boutons dans 360 × 640. Les tests du moteur refont les comptes à partir du journal de chaque joueur pour 21 parties avec bots. Les tests de réseau en mode production couvrent origine invalide, privilèges, doublons, ticket usagé, latence, reprise, spectateur tardif, retrait de TV et transfert d’hôte.

[101 tests Node](proofs/v11/tests.log) · [4 joueurs avec et sans TV](proofs/v11/e4.log) · [2, 3 et 5 à 8](proofs/v11/e28.log) · [Association](proofs/v11/association.log) · [Cast](proofs/v11/cast.log) · [HTTPS](proofs/v11/https.log) · [Archive Salon](proofs/v11/portable.log) · [Docker](proofs/v11/docker.log)

## Chronométrage sans accélération

Quatre robots par format, graine égale au nombre de manches, référence imposée pour la classique. Horloge murale du lancement à l’entrée dans le podium. Le temps actif additionne les défis et les 38 secondes de corde. Les autres phases comprennent aussi les décisions sur le plateau. Arrondi à la seconde pour chaque colonne.

| Format | Défis actifs | Autres phases | Total | Projection publique |
| --- | ---: | ---: | ---: | ---: |
| 10 manches | 7 min 18 s | 8 min 56 s | 16 min 14 s | 13,92 Mo |
| 12 manches | 9 min 38 s | 10 min 39 s | 20 min 17 s | 18,48 Mo |
| 14 manches | 12 min 18 s | 12 min 25 s | 24 min 44 s | 21,62 Mo |

[Chronologie brute](proofs/v11/chrono.log). L’horloge tournait en parallèle des essais d’interface. Les mesures ont commencé pendant l’intégration des caméras mobiles, avant le dernier réglage du quota de B04. Les temporisations sont restées inchangées. Le programme varie normalement. Les validations précoces peuvent raccourcir la partie. Aucune durée humaine mesurée.

## Matrice des 50 essais

**A** correspond aux quatre navigateurs joueurs. **B** ajoute une page TV publique. Un « OK » signifie que l’activité a été ouverte depuis le salon dans Chromium, que les quatre vues ont été examinées, que des gestes ont traversé le WebSocket et que le résultat s’est affiché. Les boutons désactivés ou d’attente ne génèrent pas de geste. Les tests complémentaires examinent aussi les rôles alternés et les informations cachées. Le décompte et les transitions sont pilotés.

**Relecture** désigne un contrôle distinct du moteur. Pour chaque activité, quatre joueurs reçoivent chacun leur projection privée. La seconde simulation ajoute une projection publique à chaque pas. Même graine 841, mêmes commandes horodatées, même ordre. Les états de la simulation et les scores sont comparés à chaque pas de 50 ms, puis les quatre projections de résultat sont comparées en entier. Cela représente 8 944 commandes par série et 22 360 paires d’états. Les essais navigateur et la comparaison déterministe se complètent. Ces chiffres ne mesurent ni les performances du Wi-Fi ni les réflexes humains.

[Journal navigateur](proofs/v11/browser.log) · [Données du moteur](proofs/v11/matrix.json) · [Commandes individuelles](proofs/v11/solo.json) · [3 136 vues de groupe](proofs/v11/g11.log) · [Petit écran](proofs/v11/compact.log)

| ID | Activité | Effectif | Contrôle vérifié | A | B | Relecture |
| --- | --- | --- | --- | --- | --- | --- |
| I01 | Coco Panique | 2–8 | Panier, coco dorée, bombe | OK | OK | 900 pas identiques |
| I02 | Crabe Express | 2–8 | Alternance et double appui | OK | OK | 900 pas identiques |
| I03 | Ça mord ! | 2–8 | Faux départ, prise et poids | OK | OK | 900 pas identiques |
| I04 | Pingouins givrés | 2–8 | Visée cachée et six tirs | OK | OK | 900 pas identiques |
| I05 | Mémoire ancestrale | 2–8 | Glyphes et séries | OK | OK | 900 pas identiques |
| I06 | Tsunami | 2–8 | Saut, chute et retour | OK | OK | 900 pas identiques |
| I07 | Tour de bambou | 2–8 | Découpe et largeur | OK | OK | 900 pas identiques |
| I08 | Sous pression | 2–8 | Limite secrète et encaissement | OK | OK | 900 pas identiques |
| I09 | Où est mon animal ? | 2–8 | Déplacement et phares | OK | OK | 900 pas identiques |
| I10 | Photo de famille | 2–8 | Cadre, recouvrement, pose | OK | OK | 900 pas identiques |
| E01 | À vos rames ! | 4, 6, 8 | Coordination et dérive | OK | OK | 900 pas identiques |
| E02 | Cuisine catastrophe | 4–8 | Recette privée et rôle actif | OK | OK | 900 pas identiques |
| E03 | Démineurs du dimanche | 4–8 | Fragments du manuel et fils | OK | OK | 900 pas identiques |
| E04 | Lance-moi ! | 4, 6, 8 | Visée et pilotage alternés | OK | OK | 900 pas identiques |
| E05 | Grue tropicale | 4, 6, 8 | Axes et lâcher | OK | OK | 900 pas identiques |
| B01 | Aileron en vue | 3–8 | Alerte, charge et traversées | OK | OK | 900 pas identiques |
| B02 | Kraken Attack | 3–8 | Deux frappes et refuges | OK | OK | 900 pas identiques |
| B03 | Dieu du volcan | 3–8 | Coulée, transport et abri | OK | OK | 900 pas identiques |
| B04 | Enlèvement tropical | 3–8 | Aspiration, énergie, libération | OK | OK | 900 pas identiques |
| C01 | Tous à la cale ! | 2–8 | Brèches et seau | OK | OK | 900 pas identiques |
| C02 | Pont suspendu | 2–8 | Répartition et vent | OK | OK | 900 pas identiques |
| C03 | Décollage immédiat | 2–8 | Signal et commande distribuée | OK | OK | 900 pas identiques |
| F01 | Le partage du butin | 2, 4, 6, 8 | Deux négociations et points | OK | OK | 900 pas identiques |
| F02 | Le pirate infiltré | 4–8 humains | Secret, votes, égalité et devinette | OK | OK | 900 pas identiques |
| HELI | Le dernier hélicoptère | 2–8 | Trois coffres, esquives, plafond de 6 | OK | OK | 760 pas identiques |

[Individuels et sauvetage](proofs/v11/mobile-v11.jpg) · [Groupes](proofs/v11/groupe-mobile-v11.jpg) · [Équilibrage initial V1](proofs/defis-groupe.md). Le réglage de la soucoupe a évolué après le masquage des animaux dans les buissons en V1.1. Sur 200 graines par effectif, le boss gagne 43 %, 41,5 %, 47 %, 54 %, 56 % et 50,5 % des simulations à respectivement 3, 4, 5, 6, 7 et 8 robots.

## Mesures et limites

- 1 000 programmes par effectif et format, répétés avec et sans robot, soit 42 000. Aucun doublon, rôle vide ou jeu incompatible observé. Les boss restent à affiner avec des humains. Les robots coordonnés réussissent particulièrement bien les coopérations.
- Rendu léger, HTTP local et accélération graphique désactivée. Le navigateur a chargé le mobile en 231 ms et la TV en 224 ms. Sur deux fenêtres de quatre secondes, le plateau a dessiné 30,2 et 30 images/s. Le navigateur rafraîchissait autour de 60 Hz. Ce résultat ne prédit pas la cadence d’un Chromecast.
- Mémoire JavaScript mobile après collecte forcée, de 3 122 à 3 481 Kio entre le premier et le dixième retour au salon. Cette mesure exclut la mémoire graphique. Le trafic du tableau additionne les octets JSON d’une projection publique, hors en-têtes et ressources. Le trafic réel dépend du jeu et du nombre de clients.
- [Mesures](proofs/v11/soiree.log) et [repli graphique](proofs/v11/board.log). Three.js se charge à la demande, environ 155 Ko gzip. Le rendu 3D a été testé avec SwiftShader, dont la perte de contexte et le basculement léger. La caméra mobile emploie une seconde vue précalculée dans Blender, avec eau et personnages animés. Les mini-jeux utilisent Canvas dans les deux modes.
- Sur 320 × 568, les listes du salon et du podium à huit joueurs défilent pour laisser de la place à l’île. Les essais avec 80 et 240 ms de délai sur les rames, rechargement, reprise de session et perte de focus restent des simulations.
- Les six pistes ont été décodées par FFmpeg. Les pointes mesurées après encodage vont de −5,7 à −2,1 dBFS. Des extraits ont été écoutés. Les niveaux de la télévision et les politiques de lecture automatique restent à essayer sur place.
- Les tests de déconnexion et les simulations sont reproductibles mais ne reproduisent pas tous les aléas d’un Wi-Fi chargé ni la mise en veille iOS. Le serveur ne persiste pas les salons après redémarrage. Aucun déploiement, service externe payant ou publication dans le dépôt distant.
- L’image Docker a été construite en fournissant le certificat du proxy de test via un secret BuildKit temporaire. Le contrôle de santé et le chargement de la page TV ont été vérifiés avec le processus non privilégié. Les lanceurs Windows et macOS nécessitent encore un essai sur leurs OS respectifs.

## Preuves en situation

[Capture synchronisée](proofs/v11/partie.mp4) · [Association](proofs/v11/demarrage.png) · [Invitation](proofs/v11/partage.png) · [Salon](proofs/v11/mobile-salon.png) · [Île](proofs/v11/tv-ile.png) · [Choix privé](proofs/v11/mobile-secret.png) · [Chute](proofs/v11/tv-chute.png) · [Duo](proofs/v11/mobile-duo.png) · [Kraken](proofs/v11/mobile-kraken.png) · [Hélicoptère](proofs/v11/mobile-helicoptere.png) · [Podium](proofs/v11/tv-podium.png)

La vidéo est un montage muet à 10 images/s de trois vues du même salon de test. L’horloge est pilotée et le décompte est coupé. Les codes visibles sont expirés.
