import { readFile, writeFile } from 'node:fs/promises'
const dir = 'proofs/v2/adventure/'
const data = JSON.parse(await readFile(process.argv[2] || dir + 'compare.json', 'utf8'))
const shops = JSON.parse(await readFile(dir + 'shops.json', 'utf8'))
const probes = JSON.parse(await readFile(dir + 'companions.json', 'utf8'))
const first = JSON.parse(await readFile(dir + 'economy.json', 'utf8'))
const fmt = (x, n = 1) =>
  x.toLocaleString('fr-FR', { maximumFractionDigits: n, minimumFractionDigits: n })
const count = (x) => fmt(x, 0)
const pct = (x, n = 1) => fmt(x * 100, n) + ' %'
const rows = (version, n = 0, rounds = 0, cluster = false) =>
  data.filter(
    (a) =>
      a.version === version &&
      (!n || a.n === n) &&
      (!rounds || a.rounds === rounds) &&
      a.cluster === cluster,
  )
const sums = (list, k, s) => list.reduce((a, x) => a + (s == null ? x[k] : x[k][s] || 0), 0)
const rate = (list, k, total = 'count', s) => sums(list, k, s) / Math.max(1, sums(list, total, s))
const line = (arr) => arr.join(' | ')
const table = (head, body) =>
  [line(head), line(head.map(() => '---')), ...body.map(line)].join('\n')
const both = [1, 2]
const v2 = rows(2),
  nTotal = sums(data, 'count')
const base = first.periods.find((x) => x.n === 4 && x.rounds === 12)
const full = rows(2, 4, 12)
const mixed = rows(2, 4, 12, true)
const maxShare = (set, n) => pct(rate(set, 'maxWins', 'maxPlayers', n))
const styles = [...new Set(v2.flatMap((x) => Object.keys(x.won)))].sort()
const examples = first.summary
const report = `# Équilibre de l’île et de la finale

## Ce que montrent les simulations

Dans la première expérience à quatre sur douze manches, le seul profil qui fonçait sur le plus gros pot a terminé en tête dans **${pct(base.profiles.find((p) => p.profile === 'audace').top)}** des cas avant la finale, égalités incluses. Ses adversaires choisissaient souvent au hasard ou cherchaient des annexes. Ce profil a bénéficié du peu de concurrence sur les gros pots.

Dans la seconde expérience à quatre, deux ou trois joueurs peuvent convoiter le même pot. Le profil « maximum » gagne ${maxShare(mixed, 1)} des parties où il est le seul représentant de cette stratégie, ${maxShare(mixed, 2)} quand deux la suivent et ${maxShare(mixed, 3)} quand trois la suivent. Ces pourcentages sont individuels, avec partage des victoires ex æquo. Ils portent respectivement sur ${mixed[0].maxPlayers[1]}, ${mixed[0].maxPlayers[2] / 2} et ${mixed[0].maxPlayers[3] / 3} parties. Les joueurs qui visent systématiquement le maximum se retrouvent ensemble sur chaque site fissuré.

${table(
  ['Stratégie', 'V1', 'Exploration', 'Exploration, plusieurs chasseurs'],
  styles.map((style) => [
    style,
    ...[rows(1, 4, 12), full, mixed].map((a) =>
      sums(a, 'played', style) ? pct(rate(a, 'won', 'played', style)) : '—',
    ),
  ]),
)}

« Sûr » vise le plus gros pot stable, « second » vise le deuxième pot et « alternance » passe de l’un des deux premiers à l’autre à chaque tour. « Opportuniste » ne vise le plus gros pot que s’il vaut au moins 1,5 fois le meilleur choix sûr. « Variable » choisit parmi les trois premiers. « Explo » et « marché » privilégient leur annexe respective lorsqu’elle existe. Les profils sont répartis par permutation, sans accès aux intentions adverses.

## Part de chaque source dans l’or final

${table(
  [
    'Version',
    'Plateau net',
    'Défis et fin de manche',
    'Coffres finaux',
    'Sauvetage',
    'Missions',
    'Moyenne par joueur',
  ],
  both.map((v) => {
    const a = rows(v)
    return [
      v === 1 ? 'V1' : 'Exploration',
      ...['board', 'challenge', 'box', 'rescue', 'mission'].map((k) => pct(rate(a, k, 'gold'))),
      fmt(rate(a, 'gold', 'seats')),
    ]
  }),
)}

Le plateau net inclut achats, constructions, transactions et pertes. La fin de manche comprend notamment les revenus de cabane et la conversion des objets restants. Le sauvetage simule un gain de 0 à 6 pour chaque joueur. Les coffres suivent les règles normales et les missions valent 8 si le compteur serveur est atteint.

${table(
  [
    'Version',
    'Tête changée par les coffres',
    'Puis par le sauvetage',
    'Puis par les missions',
    'Entre la dernière manche et le podium',
  ],
  both.map((v) => {
    const a = rows(v)
    return [
      v === 1 ? 'V1' : 'Exploration',
      ...['swapBox', 'swapRescue', 'swapMission', 'swapTotal'].map((k) => pct(rate(a, k))),
    ]
  }),
)}

Un changement du groupe des gagnants compte une fois, y compris lors d’une égalité. Le calcul utilise les départages du serveur. Les colonnes ne s’additionnent pas car une première inversion peut être annulée plus tard.

## Position à la table

${table(
  [
    'Effectif',
    'Référence 1/n',
    'Premier siège V1',
    'Premier siège Exploration',
    'Chutes V1',
    'Chutes Exploration',
  ],
  [2, 3, 4, 5, 6, 7, 8].map((n) => [
    n,
    pct(1 / n),
    ...both.map((v) => pct(rate(rows(v, n), 'first'))),
    ...both.map((v) => pct(rate(rows(v, n), 'falls', 'visits'))),
  ]),
)}

Les proportions de chutes sont rapportées aux visites sur le plateau avant la finale. Les places sont permutées à chaque simulation. Les écarts au taux de référence incluent le hasard d’échantillonnage, les choix secrets et les effets d’ordre du moteur.

## Rencontres et compagnons

Sur ${count(sums(v2, 'visits'))} visites des tables ordinaires d’Exploration, ${count(sums(v2, 'encounters'))} rencontres personnelles ont été ouvertes (${pct(rate(v2, 'encounters', 'visits'))} des visites, toutes visites confondues). Le tirage de 35 % porte sur les seules visites ordinaires éligibles. Les marchands ont reçu ${count(sums(v2, 'market'))} visites et ${count(sums(v2, 'buys'))} achats avec débit net (${pct(rate(v2, 'buys', 'market'))}). Dans cette simulation, le comportement automatique de sortie des bots interrompt les achats en deux temps. Ce résultat mesure le fonctionnement des bots et ne permet pas de conclure que les joueurs délaisseront le marché.

Dans un contrôle complémentaire de 5 000 visites, les acheteurs simulés sélectionnent une proposition accessible hors revente puis confirment. Les cinq marchands ont le même nombre de visites. Un achat payant implique un débit strictement positif, même si un bonus compense ensuite son coût. Les offres gratuites sont décomptées à part.

${table(
  [
    'Sac au départ',
    'Visites',
    'Achats payants',
    'Taux',
    'Offres gratuites acceptées',
    'Prix moyen payé',
  ],
  [0, 3, 35, 100].map((n) => {
    const a = shops.filter((x) => x.initial === n),
      debits = sums(a, 'paid')
    return [
      n,
      count(sums(a, 'visits')),
      count(debits),
      pct(rate(a, 'paid', 'visits')),
      count(sums(a, 'orders') - debits),
      debits ? fmt(rate(a, 'total', 'paid')) : '—',
    ]
  }),
)}

${table(
  ['Compagnon', 'Manches de présence', 'Aides enregistrées', 'Or direct'],
  [
    'Singe',
    'Perroquet',
    'Tortue',
    'Chien',
    'Grenouille',
    'Crabe',
    'Aigle',
    'Caméléon',
    'Bébé dragon',
  ].map((name) => [
    name,
    ...['buddyTurns', 'buddyUses', 'buddyGold'].map((k) => count(sums(v2, k, name))),
  ]),
)}

Seuls les bonus directs du chien et du singe sont monétisés dans cette colonne. Pour les compagnons d’information, une indication affichée compte comme une aide potentielle. Aucune valeur monétaire n’est attribuée aux informations ni aux pertes évitées. Les profils ne cherchent pas spécialement les animaux. Un faible nombre de présences limite l’interprétation, notamment pour les compagnons rares.

Un contrôle ciblé de 128 paires de visites par compagnon complète ces observations. Chaque paire rejoue le tour avec et sans animal dans une situation où son pouvoir peut servir. Les sacs de 0, 3, 35 et 100 pièces sont répartis à parts égales. Les tirages de décor et de rencontre restent fixes dans les deux branches. Ces gains nets incluent les pertes évitées et sont conditionnels à la présence de la menace.

${table(
  [
    'Compagnon',
    'Gain moyen sur la visite ciblée',
    'Visites avec gain ou perte évitée',
    'Aides d’information',
  ],
  probes.map((x) => [x.buddy, fmt(x.gain / x.trials, 2), x.changed, x.hints]),
)}

## Protocole et limites

- Le relevé initial [economy.json](economy.json) conserve ${count(examples.runCount)} parties de plateau avant finale et missions, réparties sur 2 à 8 joueurs et 10, 12 ou 14 manches. Les ${count(examples.visits)} visites ont entraîné ${count(examples.losses)} pertes involontaires (${pct(examples.losses / examples.visits, 2)}), avec un maximum de ${examples.maxLoss} pièces. Aucun solde négatif, dépassement du plafond, écart de journal ou partie sans découverte n’a été détecté. Le script contrôle le coffre à chaque visite.
- Le second relevé [compare.json](compare.json) rassemble ${count(nTotal)} parties. Les tableaux globaux utilisent ${count(sums(v2, 'count'))} parties par version, soit ${count(v2[0].count)} parties pour chaque combinaison. Le scénario supplémentaire de douze manches contient trois profils « maximum » dans un vivier de huit, avec tirage sans remise selon l’effectif.
- Les deux versions utilisent le moteur du projet en mode 1 ou 2, le même paramétrage des durées, les mêmes graines de départ et les règles de récompense correspondantes. La composition des calendriers peut diverger. Les défis, y compris le sauvetage, reçoivent des scores synthétiques indépendants du profil. La simulation reproduit les paiements, les objets, les duels et les missions. Elle ne mesure ni l’adresse tactile ni la compréhension humaine.
- Les totaux par source sont rapprochés du score final. Les rejouements de commandes sont rejetés. Le journal des mouvements du plateau est recalculé à chaque visite d’Exploration. Les tests de quête effectuent 672 parcours orientés vers les objectifs, distincts des agents de cette simulation. Une quête ignorée par les joueurs peut rester inachevée.
- Le [contrôle des scènes](audit.json) rejoue 5 040 paires sur données synthétiques. Le [contrôle Chromium](adventure.json) vérifie les dimensions et actions de 83 scènes. La [planche de captures](contact.jpg) donne six exemples de commandes privées. Ces tests ne constituent pas une recette sur appareils physiques.
- Les données sont un relevé du développement. Les dernières corrections des itinéraires protégés contre la météo et du laboratoire peuvent faire varier des valeurs lors d’une nouvelle exécution. Les probabilités des paliers et du casino restent fixes pour tous.

## Commandes depuis la racine

\`\`\`sh
node --test test/adventure*.test.js
node scripts/adventure-check.mjs proofs/v2/adventure
node scripts/adventure-audit.mjs proofs/v2/adventure/audit.json
node scripts/adventure-economy.mjs 1000 proofs/v2/adventure/economy.json
node scripts/adventure-compare.mjs 1000 proofs/v2/adventure/compare.json
node scripts/adventure-companions.mjs
node scripts/adventure-shops.mjs
node scripts/adventure-report.mjs
\`\`\`
`
await writeFile(process.argv[3] || dir + 'BILAN.md', report)
