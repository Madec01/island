# Exploration · livraison et vérifications

**[Ouvrir le salon sur téléphone](https://madec01.github.io/island/exploration/)** · [Télévision](https://madec01.github.io/island/exploration/tv.html) · [Guide de partie](MOBILE.md) · [Guide écran](ECRAN.md)

## Mise à jour 2.2 · archipel, équipage et accessoires Blender

[Captures et contrôles](proofs/blender/README.md) · [Sources et animation](art/README.md) · [Extraits des tests](proofs/blender/tests.txt)

Les deux vues de l’île utilisent maintenant les maillages colorés de Blender. Les huit animaux ont chacun douze articulations. Les 59 accessoires ajoutés aux épreuves sont répartis en trois fichiers chargés à la demande. Les 43 activités ont été affichées à quatre joueurs dans Chromium en vue mobile et en vue TV, avec WebGL logiciel puis en mode léger. Le mode léger conserve la carte précalculée sans les nouveaux éléments du large. La caméra, le rendu des objets et les effets ont changé, les règles de score restent celles de la version 2.1.

La suite de 170 tests est passée. Les 256 parcours du validateur et la comparaison de 43 relectures sont conformes. Les deux parties complètes de contrôle utilisent un serveur local, quatre profils mobiles, le mode léger et un temps accéléré. Elles couvrent l’arrivée au podium et la revanche. L’une des parties inclut le retrait et le retour de la TV. Les parties complètes en WebGL sur téléphones physiques et le Cast réel restent à contrôler.

## Mise à jour 2.1 · deux défis 3D supplémentaires

Le catalogue atteint 42 jeux et une finale. Les [256 parcours](proofs/v2/inventaire.json) et [43 relectures](proofs/v2/matrix.json) sont actualisés. La suite Node contient 163 tests. Le reste de ce rapport décrit la campagne 2.0 et ses mesures historiques, consultables au [tag 2.0](https://github.com/Madec01/island/tree/v2.0.0).

| Jeu | Effectif | Mobiles | Avec écran Web |
|---|---|---|---|
| [I11 · Slalom du lagon](https://madec01.github.io/island/exploration/?arcade=lagon) | 2 à 8 | [WebGL et repli léger](proofs/arcade/I11.png) | [Quatre pistes](proofs/arcade/TV-I11.png) |
| [I12 · Tour du port](https://madec01.github.io/island/exploration/?arcade=port) | 2 à 8 | [WebGL et repli léger](proofs/arcade/I12.png) | [Quatre grues](proofs/arcade/TV-I12.png) |

Les essais Chromium à quatre ont exercé les entrées et atteint les résultats, avec et sans TV. Le premier lancement de cinq profils WebGL logiciels a dépassé le délai de neuf secondes. Le second a utilisé le plateau léger, WebGL logiciel pour les défis et une limite de trente secondes. La fluidité sur matériel physique reste à mesurer. Le mode léger réutilise les huit modèles précalculés par Blender. Les modèles et leur générateur sont documentés dans les [crédits](CREDITS.md).

Pour reproduire les essais, après installation des dépendances sur Linux avec Chromium, utiliser les commandes suivantes. Le dernier essai ouvre deux salons temporaires sur le site public avec un robot.

```sh
node scripts/salon-groupe.mjs I11 I12
ARCADE_GL=1 node scripts/salon-groupe.mjs I11 I12
SIM=1 ARCADE=lagon node scripts/phones.js
SIM=1 ARCADE=port node scripts/phones.js
node scripts/arcade-phone.mjs
```

La version publique utilise le téléphone de l’hôte. Internet et un réseau autorisant WebRTC sont nécessaires. Laisser cet onglet ouvert au premier plan. La variante Node incluse permet de jouer en réseau privé après installation, y compris sans accès Internet. Les deux modes utilisent le même automate, les mêmes règles et les mêmes vues.

## Deux parcours rapides

### Explorer et affronter le Kraken

Pour une partie ordinaire, créer un salon, inviter les amis et garder **Mixte**. Les lieux, la météo, les boss et les jeux sont tirés au sort. Une visite de la grotte rapporte sa part. Une descente proposée en option peut remplacer cette récolte. Appuyer sur **Encaisser** pour arrêter la prise de risque.

Pour reproduire le scénario précis, lancer `npm ci`, `npm run build` puis `npm run lab` sous Linux ou macOS. Ouvrir [la partie de référence](http://127.0.0.1:3000/?ref=1&seed=78) dans un premier profil et inviter trois autres profils humains, sans robot. Laisser douze manches. L’écran Web reste facultatif. Pour automatiser les quatre joueurs et les deux configurations, utiliser `LIGHT=1 node scripts/e2e.js 4 tv`.

1. Deux joueurs choisissent le volcan. Le troisième choisit la grotte et le dernier la plage. Vérifier 0, 0, 12 et 4 pièces.
2. Au deuxième tour, le premier sélectionne la grotte puis la piste de la cascade. Les deux suivants choisissent la jungle et le dernier le marché sur la plage. La descente, le duel et la boutique partagent la même fenêtre. Tenter 14 puis encaisser. La découverte ouvre le passage au tour suivant.
3. Au troisième défi, donner un indice, se défendre puis voter. Les sujets fictifs de cette recette sont piscine et plage. Chaque personne ne connaît que son mot. Le quatrième défi est le Kraken. Sur le plateau suivant, observer l’épave ou les débris selon le vainqueur.
4. Essayer de retirer l’écran, rattacher la TV et conclure avec les trois coffres puis l’hélicoptère. La revanche réutilise les participants.

### Lancer Le mot de trop en moins d’une minute

À trois ou plus, choisir **Jeux de salon**, créer le salon, puis **Inviter** et **Lancer la partie**. Le jeu arrive après cinq secondes de démonstration et trois secondes de décompte. Le temps d’arrivée des amis dépend du réseau. Les participants peuvent aussi choisir un autre titre ou une série de cinq jeux au maximum dans le menu d’ambiance. Chaque victoire vaut une étoile. **Encore une** revient au salon en conservant la formule. Relancer pour recevoir de nouveaux sujets.

## Reprise et retour à la version stable

| Conservé | Évolution |
| --- | --- |
| Les 24 défis historiques, HELI, les huit animaux et les six ambiances sonores | Registre étendu aux 16 jeux sociaux, modèles Blender additionnels, scènes privées et indicateurs sonores de parole |
| Vues mobiles et TV, QR, déconnexion, manette et rôles | Exploration parallèle, calendrier des boss, vingt missions, coffre, quêtes, compagnons et constructions |
| Serveur WebSocket et récepteur Cast | Moteur partagé avec la variante WebRTC. Identifiants de salons séparés entre V1 et Exploration |
| Solo et multijoueur classique | Liens conservés à la racine et sous `amis/`. Nouvelle entrée indépendante sous `exploration/` |

Les versions précédentes ont été archivées avant l’extension. Les tags `v1.1-stable` et `v1.1-pages` identifient la base de départ. Les tags `v1.1-telephone` et `v1.1-telephone-pages` gardent aussi l’accès WebRTC classique. Il suffit de rouvrir [le multijoueur classique](https://madec01.github.io/island/amis/) pour jouer à cette version. Un salon ouvert ne migre pas d’une version à l’autre.

Pour reconstruire sans modifier le projet courant, utiliser `git worktree add --detach ../island-classique v1.1-telephone`, aller dans ce dossier, puis lancer `npm ci` et `npm run play`. Le serveur local n’a besoin d’aucun compte. Le dossier Pages correspondant est récupérable avec `git worktree add --detach ../pages-classiques v1.1-telephone-pages`.

## Preuves d’exécution

- [Extrait synchronisé, écran et deux téléphones](proofs/v2/partie.mp4). Capture de laboratoire à pas imposés. Les pseudos sont fictifs.
- [Île avec quatre animaux](proofs/v2/tv-salon.png) · [choix privé](proofs/v2/mobile-secret.png) · [chute](proofs/v2/tv-chute.png) · [duo](proofs/v2/mobile-duo.png).
- [Cascade](proofs/v2/mobile-cascade.png) · [duel](proofs/v2/mobile-duel.png) · [marchand](proofs/v2/mobile-marchand.png) · [palier à 14](proofs/v2/mobile-palier14.png).
- [Vote privé](proofs/v2/mobile-bulletin.png) · [verdict public](proofs/v2/tv-verdict.png) · [Kraken](proofs/v2/tv-kraken.png) · [plateau après le boss](proofs/v2/tv-apres-kraken.png) · [hélicoptère](proofs/v2/tv-helicoptere.png) · [podium](proofs/v2/tv-podium.png).
- [Montage Exploration](art/checks/exploration.mp4), [victoire](art/checks/victoire.png) et [défaite](art/checks/defaite.png). Ces états de développement montrent les deux branches de l’animation. [Studio WebGL](art/checks/studio.png) et [sources Blender](art/README.md). La composition mêle modèles 3D, décors précalculés, Canvas et commandes HTML. Le repli léger réutilise les mêmes règles.

## Couverture

Les contrôles ont été exécutés sous Node 24 et Chromium Linux. Les profils tactiles automatisés ne constituent pas une validation physique. Les tests navigateur ont utilisé des contextes séparés, un serveur local réel et des échéances pilotées pour les scénarios accélérés.

- **157 tests automatisés réussis.** Parmi eux figurent les 84 000 tirages de programmes sur les trois durées et sept effectifs. Les modes Mixte, Entre potes, sans parole et avec robot sont couverts. À deux avec un robot sur 14 tours, F01 complète les 13 défis d’action disponibles. Aucun jeu S ni F02 ne fait jouer un robot en remplacement d’un humain.
- **41 activités dans deux configurations.** Les tests de salon ont lancé chaque jeu depuis les téléphones seuls puis avec un écran attaché, jusqu’au résultat. Des essais tactiles séparés ont exercé les commandes des jeux sociaux. [La matrice](proofs/v2/matrix.json) rejoue les gestes avec et sans projection spectateur et compare les scores. [Le validateur](proofs/v2/inventaire.json) vérifie le catalogue et les 242 combinaisons admises de jeu et d’effectif. L’essai par taille y utilise le moteur et l’expiration automatique pour les jeux historiques.
- **Parties complètes.** Deux à huit joueurs, podium et revanche, avec une classique supplémentaire à quatre sur écran commun. Reprise d’un invité, délais injectés de 80 et 240 ms, retrait et retour de la TV au cours du Kraken et maintien des commandes pendant la visée. Les gains sont rapprochés du journal et du total avant la finale.
- **Connexion.** Salon créé sur GitHub Pages et lien d’invitation suivi. Premier tour avec robot sur le site public. Réseau WebRTC réel entre clients Node sur la même machine avec signalisation locale puis PeerJS Cloud. Deux joueurs et TV avec reprise du second, puis quatre joueurs et TV jusqu’au verdict, aux étoiles et à la revanche de S01. Simulation du transport entre onglets Chromium pour l’association par QR et la lecture privée. La politique réseau du navigateur de test empêche sa liaison UDP directe entre deux profils. La portée du test natif reste limitée au réseau de cette machine.
- **Service séparé.** Version HTTPS sous un sous-chemin et WSS sur une autre origine contrôlées en boucle locale. QR de participation décodé, QR d’association expiré puis renouvelé après deux minutes, code manuel, rechargements et contrôle du ticket. Le laboratoire reste désactivé sur le service de production.
- **Économie.** [Détail des mesures](proofs/v2/adventure/BILAN.md). Les simulations utilisent des scores de défi synthétiques. Sur les 21 000 premières parties de plateau, 2,82 % des visites ont entraîné une perte involontaire, plafonnée à 10. Les 56 000 comparaisons supplémentaires couvrent aussi la V1 et la finale. Le résultat est sensible à la concurrence sur les gros pots. La stratégie du plus gros pot profite particulièrement d’adversaires qui l’évitent. Les 5 040 paires de scènes et les 672 parcours de quête complètent ces simulations.

## Les 40 jeux et la finale

Les deux colonnes donnent les résultats des parcours automatisés Chromium. Les effectifs indiquent les règles du moteur. Les essais navigateur ont utilisé un effectif compatible par jeu. Les gains sont ceux du rejeu de contrôle, en ordre de siège. Le test sur appareils physiques reste à faire pour chaque ligne, notamment la [recette entre amis](scripts/social-humains.md) pour les jeux de parole.

| Code | Jeu | Joueurs | Mobiles seuls | Avec écran Web | Gains du rejeu |
|---|---|---|---|---|---|
| I01 | Coco Panique | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 3, 2, 4, 6 |
| HELI | Le dernier hélicoptère | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 5, 4, 5, 4 |
| I02 | Crabe Express | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 6, 6, 6 |
| I03 | Ça mord ! | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 6, 6, 6 |
| I04 | Pingouins givrés | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 3, 4, 3 |
| I05 | Mémoire ancestrale | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 2, 4, 6, 3 |
| I06 | Tsunami | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 6, 6, 6 |
| I07 | Tour de bambou | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 6, 6, 6 |
| I08 | Sous pression | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 3, 4, 2 |
| I09 | Où est mon animal ? | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 2, 6, 6, 3 |
| I10 | Photo de famille | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 4, 4, 6, 4 |
| E01 | À vos rames ! | 4, 6, 8 | OK | OK | 3, 3, 3, 3 |
| E02 | Cuisine catastrophe | 4, 5, 6, 7, 8 | OK | OK | 3, 3, 3, 3 |
| E03 | Démineurs du dimanche | 4, 5, 6, 7, 8 | OK | OK | 5, 5, 2, 2 |
| E04 | Lance-moi ! | 4, 6, 8 | OK | OK | 2, 5, 5, 2 |
| E05 | Grue tropicale | 4, 6, 8 | OK | OK | 5, 2, 5, 2 |
| B01 | Aileron en vue | 3, 4, 5, 6, 7, 8 | OK | OK | 6, 2, 2, 2 |
| B02 | Kraken Attack | 3, 4, 5, 6, 7, 8 | OK | OK | 6, 2, 2, 2 |
| B03 | Dieu du volcan | 3, 4, 5, 6, 7, 8 | OK | OK | 2, 5, 5, 5 |
| B04 | Enlèvement tropical | 3, 4, 5, 6, 7, 8 | OK | OK | 5, 5, 2, 5 |
| C01 | Tous à la cale ! | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 4, 4, 4, 4 |
| C02 | Pont suspendu | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 0, 0, 0, 0 |
| C03 | Décollage immédiat | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 0, 0, 0, 0 |
| F01 | Le partage du butin | 2, 4, 6, 8 | OK | OK | 4, 4, 4, 4 |
| F02 | Le pirate infiltré | 4, 5, 6, 7, 8 | OK | OK | 5, 5, 2, 5 |
| S01 | Le mot de trop | 3, 4, 5, 6, 7, 8 | OK | OK | 2, 2, 6, 2 |
| S02 | La question décalée | 4, 5, 6, 7, 8 | OK | OK | 2, 5, 5, 5 |
| S03 | L’alibi bancal | 4, 5, 6, 7, 8 | OK | OK | 5, 5, 2, 2 |
| S04 | Le commissaire-priseur | 3, 4, 5, 6, 7, 8 | OK | OK | 3, 6, 3, 6 |
| S05 | Mime à la dérive | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 2, 6, 6, 6 |
| S06 | Le mot interdit | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 2, 2, 5, 5 |
| S07 | Dessine-moi la carte | 2, 4, 6, 8 | OK | OK | 5, 2, 5, 2 |
| S08 | Sur la même longueur d’onde | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 6, 6, 6, 6 |
| S09 | La file invisible | 3, 4, 5, 6, 7, 8 | OK | OK | 0, 0, 0, 0 |
| S10 | Le chef d’orchestre | 4, 5, 6, 7, 8 | OK | OK | 5, 5, 2, 5 |
| S11 | Le marché des naufragés | 3, 4, 5, 6, 7, 8 | OK | OK | 6, 6, 6, 6 |
| S12 | Bruit de la jungle | 2, 3, 4, 5, 6, 7, 8 | OK | OK | 2, 6, 6, 6 |
| S13 | Le message naufragé | 4, 5, 6, 7, 8 | OK | OK | 0, 0, 0, 0 |
| S14 | Le compte impossible | 3, 4, 5, 6, 7, 8 | OK | OK | 0, 0, 0, 0 |
| S15 | Le portrait-robot | 2, 4, 6, 8 | OK | OK | 3, 3, 3, 3 |
| S16 | Le pari des copains | 3, 4, 5, 6, 7, 8 | OK | OK | 6, 3, 6, 3 |

## Écran et limites à vérifier

| Contrôle | Statut |
|---|---|
| Écran Web vérifié | Oui, Chromium en 720p et 1080p. QR, arrivée et retrait en cours de jeu. |
| Protocole Cast simulé | Oui, avec SDK simulés, perte de message, accusé de réception et reprise. |
| Session Cast réelle établie | Non. Le Custom Receiver nécessite un hébergement HTTPS, un service WSS et un identifiant Google Cast. |
| Partie complète vérifiée sur Chromecast | Non. Matériel requis. Voir le [guide Cast](TELE.md). |

Le serveur dédié n’est pas déployé. GitHub Pages fournit les fichiers du mode téléphone. PeerJS Cloud assure la mise en relation et les services STUN aident à établir la connexion directe. Cette architecture expose des informations réseau aux services de connexion et aux pairs. L’hôte détient les états privés. Utiliser un groupe de confiance. La fermeture ou le rechargement de son onglet arrête la partie. Éviter les Wi-Fi invités qui isolent les appareils. En cas de blocage WebRTC, utiliser le kit Salon sur un réseau privé.

Les tests en conditions réelles sur plusieurs téléphones, le verrouillage matériel, le confort des gestes, les voix et la fluidité sur TV ancienne restent à évaluer. Les deux configurations ont été testées en navigateur. Le kit local a été exécuté sous Linux. Les lanceurs natifs Windows et macOS restent à vérifier sur leurs systèmes respectifs.

## Charge et reproductibilité

Dans Chromium sans accélération graphique, le second essai a donné 30,2 images/s sur le profil mobile et 29,9 sur la TV, avec un chargement de 294 et 255 ms. En parallèle d’autres traitements, les mesures sont descendues à 17 et 16,3 images/s. Le tas JavaScript après récupération mémoire est passé de 3 274 à 3 619 Kio entre la première et la dixième revanche du second essai. Ces mesures n’incluent pas la mémoire graphique. Le [trafic simulé](proofs/v2/traffic.json) sur douze manches représente environ 11,8, 16,3 et 23,9 Mo par joueur à deux, quatre et huit, hors ressources, signalisation et surcoût réseau.

Consulter le [catalogue des scènes](CATALOGUE.md) pour les liens du laboratoire et les [extraits des contrôles](proofs/v2/recette.txt) pour les résultats. Après installation et compilation, lancer séparément les commandes suivantes à la racine du dépôt. Les parcours navigateur utilisent Chromium Linux ou la variable CHROMIUM.

```sh
npm test
node scripts/validate-v2.js
node scripts/matrix.js
LIGHT=1 node scripts/e2e.js 4 tv
node scripts/soiree.js
node scripts/traffic.js
node scripts/chrono-v2.js
```

## Durées du lancement au podium

Les [neuf sessions](proofs/v2/chrono.jsonl) ont tourné en parallèle sur horloge réelle avec un pas nominal de 50 ms, sans robot et sans intervention humaine. Les joueurs laissent donc expirer les décisions. Le tirage des scènes varie selon la graine. Les temps ne prédisent pas la durée exacte d’une soirée. Le plateau regroupe les choix et les explorations. Les autres phases comprennent notamment les annonces, déplacements, démonstrations, décomptes et résultats. Elles ne correspondent pas toutes à de l’attente inactive. Les arrondis sont indépendants. Pour les volumes réseau, utiliser la mesure de trafic distincte qui intègre les optimisations de transmission ultérieures.

| Joueurs | Tours | Défis | Plateau | Autres phases | Total (min:s) |
|---:|---:|---:|---:|---:|---:|
| 2 | 10 | 7:36 | 2:36 | 5:59 | 16:11 |
| 4 | 10 | 7:45 | 3:00 | 5:59 | 16:44 |
| 8 | 10 | 7:53 | 2:24 | 5:59 | 16:16 |
| 2 | 12 | 10:01 | 3:03 | 7:02 | 20:06 |
| 4 | 12 | 9:59 | 2:48 | 7:02 | 19:50 |
| 8 | 12 | 9:32 | 3:00 | 7:02 | 19:34 |
| 2 | 14 | 12:32 | 3:15 | 8:05 | 23:52 |
| 4 | 14 | 12:12 | 4:01 | 8:05 | 24:17 |
| 8 | 14 | 11:52 | 3:48 | 8:05 | 23:46 |

Les neuf essais sont sous les enveloppes théoriques de 17 min 20, 21 min 30 et 26 min. Une classique comprend treize fenêtres de choix en comptant la finale, soit environ 156 s. Les phases à délai fixe présentent quelques dizaines de millisecondes d’écart par transition, liées au pas de l’horloge. Les cumuls ne permettent pas d’isoler le maximum de chaque prise de parole ni l’attente individuelle des joueurs qui valident immédiatement.
