const rows = (s) => s.split('\n').map((a) => a.split('|'))
export const themes = rows(`Indispensable sur une île ?|🔪|🧭|🪢|🪓
Un animal de compagnie ?|🐈|🐕|🐇|🐢
Un fruit au soleil ?|🍓|🍉|🍍|🍌
Un sport à la plage ?|🏐|🏄|🏊|🤿
Un instrument pour la fête ?|🎸|🥁|🎺|🎻
Une petite douceur ?|🍦|🍫|🍩|🍰
Un véhicule pour partir ?|🚲|🚆|🚗|✈️
Un endroit pour dormir ?|🏕️|🏠|🏰|🛖
Le temps des vacances ?|☀️|🌈|❄️|🌦️
Un cadeau surprise ?|📚|💎|💐|🎧
Une activité du dimanche ?|🎨|🎮|🎣|🚴
Une couleur de fanion ?|🔴|🔵|🟡|🟢
Un habit de pirate ?|🥾|🧤|🧣|👒
Un animal rapide ?|🐎|🐆|🦅|🐬
Un petit déjeuner ?|🥐|🍳|🥞|🥣
Une cachette pour un trésor ?|🌋|🌴|🪨|🧳
Un symbole de chance ?|🍀|🌟|🎲|🧲
Un oiseau de l’île ?|🦜|🦩|🦉|🐧
Un repas entre amis ?|🍕|🍔|🍝|🌮
Un géant des océans ?|🐳|🦈|🐋|🐙
Une boisson à emporter ?|🧃|🥛|☕|🍵
Une promenade en mer ?|⛵|🛶|🚤|🛳️
Un paysage au réveil ?|🏔️|🏜️|🏖️|🌆
Un nouveau métier ?|🧑‍🚀|🧑‍🍳|🧑‍🌾|🧑‍🎨
Une mascotte du camp ?|🐒|🦝|🐼|🐸
Une invention utile ?|🔦|📻|📷|⌚
Un légume à cultiver ?|🥕|🍆|🥦|🌽
Un objet pour s’amuser ?|🪁|🎯|🧩|🪀
Un souvenir de plage ?|🐚|🪸|🦀|⭐
Une destination de rêve ?|🌙|🪐|🏝️|🗻`)
export const dilemmas = rows(`Sauverais-tu…|La carte au trésor|Le perroquet
Pour dormir…|Un hamac|Une cabane
Tu préfères…|Voler|Respirer sous l’eau
Pour naviguer…|Un voilier|Un sous-marin
À volonté…|Glaces|Crêpes
Pour voyager…|Train de nuit|Avion à l’aube
Pour faire la fête…|Karaoké|Bal costumé
Comme compagnon…|Un dragon|Un robot
Un mois entier…|À la plage|À la montagne
Tu explorerais…|Les fonds marins|La Lune
Un seul dessert…|Tarte aux pommes|Mousse au chocolat
Tu pilotes…|Une fusée|Une montgolfière
Pour randonner…|En forêt|Sur la côte
À apprendre…|Le piano|La guitare
Pour la soirée…|Film comique|Film d’aventure
Tu sais parler…|Aux oiseaux|Aux poissons
Au réveil…|Un jus de fruits|Un chocolat chaud
Pour te déplacer…|Trottinette|Patins à roulettes
Tu habites…|Un phare|Un moulin
Comme talent…|Peindre|Jongler
Dans le coffre…|Un bijou ancien|Un livre magique
À choisir…|Un lever de soleil|Une nuit étoilée
Comme capitaine…|Un singe|Un dauphin
Pour partir…|Itinéraire précis|Au hasard
Tu visites…|Un château|Une pyramide
Pour dîner…|Pique-nique|Restaurant
Dans le jardin…|Une piscine|Un trampoline
À inventer…|Un tapis volant|Des bottes de géant
Un sport à tester…|Surf|Escalade
Un animal géant…|Chat|Lapin
Tu préfères trouver…|Un passage secret|Un fossile
Tu vis une journée…|Dans le futur|Dans le passé
Pour une course…|À cheval|À vélo
Comme pouvoir…|Être invisible|Arrêter le temps
Pour s’amuser…|Jeu de société|Jeu vidéo
Une collection…|Coquillages|Cartes postales
Tu rencontres…|Une sirène|Un extraterrestre
Une maison…|Dans les arbres|Sur l’eau
Au goûter…|Sucré|Salé
Une fête surprise…|Sur un bateau|Dans un château
Pour construire…|Du sable|Des briques
Tu crées…|Une chanson|Une BD
Pour traverser…|Une tyrolienne|Un pont suspendu
Un paysage…|Volcan|Glacier
Un parfum…|Vanille|Fraise
Tu préfères gagner…|Une médaille|Un trophée
Un costume…|Pirate|Astronaute
Au camp…|Cuisiner|Monter les tentes
Un souvenir…|Une photo|Un dessin
Une pièce secrète…|Cinéma|Bibliothèque
Pour la sieste…|Chant des oiseaux|Bruit des vagues`)
// Les trois fragments d’une même colonne sont interchangeables entre les phrases.
export const messages = rows(`Le crabe pressé|cache une boussole|sous le pont
La baleine bleue|cherche un chapeau|derrière le phare
Le capitaine endormi|peint une ancre|à minuit
La sirène rousse|répare une radio|près du volcan
Le singe bavard|lance une banane|dans le vent
Le pirate élégant|promène un escargot|à la gare
Le dauphin rose|livre une pizza|sur le quai
La tortue masquée|décore un vélo|devant la grotte
Le cuisinier distrait|prépare une valise|avant la pluie
Le requin souriant|dévore une gaufre|au petit matin
La mouette savante|lit un journal|dans le hamac
Le chat marin|vole une chaussette|au marché
La grenouille timide|porte une couronne|sous un palmier
Le mousse courageux|transporte une citrouille|à travers la jungle
Le panda gourmand|croque une pomme|derrière la tente
La pieuvre géante|soulève un coffre|au coucher du soleil
Le hérisson prudent|dessine un nuage|sur la plage
Le pélican jaune|lave un tapis|à la fontaine
La souris maligne|trouve une clé|au fond du puits
Le homard curieux|collectionne les timbres|depuis mardi
Le lapin blanc|salue un phoque|au sommet du phare
La poule voyageuse|plume un oreiller|dans la cabine
Le renard roux|observe une étoile|au bord du lac
La chèvre musicienne|accorde un violon|sur le toit
Le dragon miniature|allume une bougie|au pied du mât
Le pingouin frileux|tricote une écharpe|dans un igloo
La loutre rêveuse|plie une carte|dans une barque
Le koala tranquille|secoue un cocotier|à l’heure du goûter
Le perroquet vert|commande un taxi|à la sortie du port
La fourmi intrépide|escalade une botte|en pleine nuit
Le lézard orange|réclame un parasol|devant la mairie
La chouette dorée|ouvre un paquet|sur le balcon
Le cachalot joyeux|gonfle un ballon|par temps de brume
Le canard violet|remorque un radeau|près du moulin
La langouste polie|sert un chocolat|à la terrasse du café
Le zèbre acrobate|attrape un frisbee|au-dessus du filet
La cigogne sportive|déploie un cerf-volant|au pied de la falaise
Le hamster pirate|enterre un biscuit|entre deux rochers
La girafe distraite|oublie un foulard|au cinéma
Le gorille peintre|mélange les couleurs|sous la cascade
Le magicien chauve|transforme un caillou|sur la jetée
La grenouille bleue|inspecte une épave|au fond du lagon`)
