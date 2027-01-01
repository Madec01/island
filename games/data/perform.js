// Une ligne regroupe quatre réponses plausibles d’une même famille.
function rows(text) {
  return text.split('\n').map((line) => line.split('|'))
}
export const objects = rows(`Parapluie troué|Parasol de poche|Imperméable en papier|Bottes percées
Réveil muet|Montre à reculons|Minuteur éternel|Horloge sans chiffres
Tasse qui fuit|Théière glacée|Bol à roulettes|Verre en glace
Vélo carré|Trottinette molle|Monocycle gonflable|Patins à freins fixes
Lampe à ombre|Bougie sous-marine|Lanterne aveuglante|Torche en chocolat
Oreiller sonore|Matelas à bosses|Couette en acier|Hamac éjectable
Téléphone à ficelle|Radio sourde|Micro à écho|Casque bavard
Fourchette souple|Cuillère à trous|Couteau en mousse|Baguettes aimantées
Chaise à ressort|Fauteuil de poche|Tabouret roulant|Canapé trampoline
Chapeau arrosoir|Bonnet ventilé|Casquette girouette|Couronne à grelots`)
export const mimes =
  rows(`Pingouin sur une brique|Pingouin sur la glace|Canard sur une brique|Poule dans la neige
Pêcher une botte|Pêcher un requin|Remonter une ancre|Ramer à reculons
Éplucher un citron|Croquer un citron|Manger une banane|Presser une orange
Robot qui danse|Robot en panne|Marionnette qui danse|Astronaute en apesanteur
Chat qui se lave|Chat qui chasse|Chien qui se gratte|Tigre qui s’étire
Ouvrir un bocal|Secouer une bouteille|Déboucher une bouteille|Moudre du poivre
Planter un arbre|Cueillir des pommes|Arroser un cactus|Creuser un puits
Jouer du violon|Accorder une guitare|Diriger un orchestre|Jouer de la flûte
Enfiler une botte|Lacer une chaussure|Retirer une palme|Mettre une chaussette
Chercher ses lunettes|Observer à la jumelle|Nettoyer ses lunettes|Faire une photo
Chasser un moustique|Attraper un papillon|Fuir une abeille|Caresser un oiseau
Monter à cheval|Conduire un tracteur|Rouler à vélo|Pousser une brouette
Porter un gâteau|Faire sauter une crêpe|Lancer une pizza|Battre des œufs
Gonfler un ballon|Souffler des bougies|Faire des bulles|Jouer de la trompette
Ours qui dort|Panda qui mange|Gorille qui parade|Koala qui grimpe
Nager la brasse|Nager le crawl|Faire du surf|Plonger du bateau`)
export const sounds =
  rows(`🚤 Bateau en panne|🏍️ Moto au départ|🚜 Tracteur au ralenti|🚗 Auto qui freine
🐤 Poussin|🐔 Poule|🦆 Canard|🐦 Moineau
🌧️ Pluie sur le toit|🌊 Vague|💨 Vent|⛈️ Tonnerre
🚂 Train à vapeur|🛫 Avion au départ|🚁 Hélicoptère|🚀 Fusée
🐕 Chien qui aboie|🐺 Loup qui hurle|🐈 Chat qui ronronne|🦁 Lion
🪘 Tam-tam|🥁 Caisse claire|🎸 Guitare électrique|🎺 Trompette
🚿 Douche|🚰 Robinet qui fuit|🫧 Bulles|🫖 Bouilloire
🐸 Grenouille|🦗 Grillon|🐝 Abeille|🐍 Serpent
☎️ Téléphone|🔔 Cloche|⏰ Réveil|🚨 Sirène
🐄 Vache|🐴 Cheval|🐑 Mouton|🐖 Cochon
🔨 Marteau|🪚 Scie|✂️ Ciseaux|🧹 Balai`)
export const taboo = rows(`Volcan|lave|feu|montagne
Mer|eau|plage|vague
Pirate|trésor|bateau|crochet
Requin|dents|mer|poisson
Banane|jaune|fruit|singe
Avion|voler|aile|ciel
Soleil|chaud|jour|jaune
Neige|blanc|froid|ski
Boussole|nord|aiguille|direction
Tortue|lent|carapace|animal
Château|roi|tour|princesse
Cinéma|film|écran|pop-corn
Train|gare|rail|wagon
Guitare|corde|musique|jouer
Forêt|arbre|bois|promenade
Café|matin|boire|noir
Ballon|rond|foot|gonfler
Livre|page|lire|histoire
École|classe|élève|professeur
Miel|abeille|sucre|ruche
Nuage|ciel|pluie|blanc
Bateau|mer|voile|port
Cactus|pique|désert|plante
Pizza|pâte|fromage|Italie
Montre|heure|poignet|aiguille
Rivière|eau|couler|pont
Lapin|oreille|carotte|sauter
Lune|nuit|ciel|étoile
Chapeau|tête|soleil|porter
Éléphant|trompe|gris|animal
Lettre|poste|enveloppe|écrire
Jardin|fleur|plante|herbe
Chocolat|cacao|noir|lait
Pomme|fruit|rouge|arbre
Lampe|lumière|éclairer|ampoule
Glace|froid|cornet|vanille
Escargot|lent|coquille|bave
Clé|porte|ouvrir|serrure
Arc-en-ciel|couleur|pluie|soleil
Crocodile|dents|vert|eau
Île|mer|terre|désert
Perroquet|oiseau|parler|couleur
Échelle|monter|barreau|haut
Parapluie|pluie|mouillé|ouvrir
Vélo|roue|pédale|guidon
Balle|rond|lancer|tennis
Montagne|sommet|neige|haut
Chien|aboyer|chat|animal
Chaise|assis|table|dossier
Crêpe|poêle|pâte|sucre
Brosse|cheveu|dent|peigne
Téléphone|appeler|écran|portable
Fromage|lait|souris|pain
Feu|chaud|flamme|brûler
Valise|voyage|vacances|vêtement
Dauphin|mer|sauter|poisson
Miroir|reflet|voir|glace
Voiture|route|roue|conduire
Vache|lait|ferme|meugler
Piano|touche|musique|jouer
Orange|fruit|jus|couleur
Pont|traverser|rivière|route
Plage|sable|mer|vacances
Girafe|cou|grand|tache
Étoile|nuit|ciel|briller
Pêche|poisson|canne|eau
Poire|fruit|pomme|arbre
Tableau|peinture|mur|dessin
Camion|route|roue|gros
Oiseau|voler|aile|bec
Cascade|eau|tomber|rivière
Grenouille|vert|sauter|mare
Gâteau|anniversaire|bougie|sucre
Fantôme|blanc|peur|drap
Pain|baguette|farine|boulanger
Cheval|monter|galop|selle
Lunettes|yeux|voir|verre
Coussin|dormir|canapé|tête
Lit|dormir|nuit|matelas
Crabe|pince|mer|rouge
Coco|noix|palmier|lait
Moustique|piquer|insecte|sang
Grotte|roche|noir|caverne
Corde|nœud|attacher|ficelle`)
