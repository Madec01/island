// Chaque couple partage la même unité et la même amorce.
export const questions = `minutes pour|te préparer le matin|faire ta valise
minutes pour|préparer une salade|prendre le petit déjeuner
minutes pour|trouver une place de parking|choisir un film
minutes pour|faire la vaisselle|promener un chien
minutes pour|te rendre au cinéma|rejoindre une gare
minutes pour|ranger une chambre|monter une tente
minutes pour|préparer des crêpes|faire les courses
minutes pour|lire une BD|terminer une grille de mots croisés
minutes pour|planter un rosier|gonfler un matelas à la main
minutes pour|te sécher après la pluie|laver un vélo
minutes pour|déjeuner en terrasse|traverser une ville en bus
minutes pour|rejoindre la mer depuis un camping|attendre le prochain métro
minutes pour|apprendre une chanson|finir un puzzle de cent pièces
minutes pour|dessiner un bateau|emballer un cadeau
minutes pour|t’endormir dans un train|trouver des clés perdues
minutes pour|écrire une carte postale|allumer un barbecue
heures pour|visiter un musée|monter une armoire
heures pour|traverser la France en voiture|dormir après une longue marche
heures pour|marcher dix kilomètres|voir un film au cinéma
heures pour|organiser un pique-nique|préparer une tarte
jours pour|visiter Paris|explorer une île à vélo
jours pour|lire un roman|apprendre à jongler
jours pour|traverser un océan à la voile|faire pousser des radis
jours pour|repeindre une maison|parcourir une région en train
euros pour|une glace artisanale|un jus de fruits frais
euros pour|un repas au restaurant|un billet de concert en plein air
euros pour|une nuit à l’hôtel|un vélo d’occasion
euros pour|un parapluie|une entrée au musée
euros pour|un gâteau d’anniversaire|une place de théâtre
euros pour|une paire de baskets|un gros sac à dos
personnes|autour d’une table de fête|dans une équipe de quiz
personnes|dans un petit bus|dans une classe
personnes|sur un radeau|dans une tente de groupe
litres dans|une grande casserole|un arrosoir
litres dans|une baignoire|un aquarium de salon
mètres pour|la hauteur d’un pin|la longueur d’une piscine
mètres pour|la largeur d’une rivière|la hauteur d’un phare
kilos pour|une grosse pastèque|un chat adulte
kilos pour|une valise pleine|un labrador adulte
secondes pour|nouer tes lacets|verser six verres d’eau`
  .split('\n')
  .map((line) => {
    const [unit, ...parts] = line.split('|')
    return parts.map((a) => 'Combien de ' + unit + ' ' + a + ' ?')
  })
// Chaque ligne contient deux alternatives pour chacun des trois indices.
export const alibis = `Au port|Au marché|8 h|9 h|Filet|Panier
Au cinéma|Au théâtre|19 h|20 h|Billet|Programme
À la gare|À l’aéroport|6 h|7 h|Valise|Sac
Sur le pont|Sur le quai|Midi|14 h|Parapluie|Canne
Au zoo|Au cirque|16 h|15 h|Ballon|Glace
Au parc|Au square|17 h|18 h|Frisbee|Cerf-volant
À la piscine|À la plage|10 h|11 h|Bouée|Planche
Au musée|À la galerie|14 h|13 h|Photo|Tableau
Au chalet|Au refuge|19 h|21 h|Bonnet|Écharpe
En forêt|Dans un champ|7 h|8 h|Boussole|Carte
À la fête|Au concert|23 h|Minuit|Tambour|Sifflet
Au restaurant|Au café|13 h|Midi|Tasse|Assiette
Au phare|À la jetée|18 h|17 h|Lampe|Jumelles
À la ferme|Au moulin|9 h|10 h|Botte|Seau
À la mairie|À la poste|15 h|16 h|Colis|Lettre
À la patinoire|Au stade|20 h|21 h|Casque|Gant
Au camping|À l’hôtel|22 h|23 h|Oreiller|Couverture
Au garage|À l’atelier|11 h|Midi|Clé|Pince
Sur la terrasse|Au jardin|16 h|17 h|Arrosoir|Râteau
À la fontaine|Au lavoir|8 h|10 h|Savon|Serviette`
  .split('\n')
  .map((line) => line.split('|'))
