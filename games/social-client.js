import { render, controls } from './social-display.js'
const list = [
  [
    'Le mot de trop',
    3,
    'Donne un indice sur ton mot. Écoute les autres et démasque la personne qui a reçu un mot différent.',
  ],
  [
    'La question décalée',
    4,
    'Réponds par un nombre. Justifie-le et repère la personne qui a reçu une autre question.',
  ],
  [
    'L’alibi bancal',
    4,
    'Interrogez les deux complices à tour de rôle. Quel détail de leur histoire change ?',
  ],
  [
    'Le commissaire-priseur',
    3,
    'Vends un objet sans le nommer. Les acheteurs interrogent puis choisissent parmi quatre objets.',
  ],
  [
    'Mime à la dérive',
    2,
    'Mime en silence. Les autres regardent, puis choisissent la bonne scène. À deux, réussissez trois mimes sur quatre.',
  ],
  [
    'Le mot interdit',
    2,
    'Fais deviner sans dire les mots interdits. Une personne propose à la fois. À deux ou trois, trouvez trois mots.',
  ],
  [
    'Dessine-moi la carte',
    2,
    'Décris les cases à ton partenaire. Déplace les symboles selon ses indications. À deux, visez six bonnes cases sur huit.',
  ],
  [
    'Sur la même longueur d’onde',
    2,
    'Choisissez en secret. Au signal, donnez votre réponse ensemble. Un point par accord. À deux, visez deux accords.',
  ],
  [
    'La file invisible',
    3,
    'Évoque ta valeur par une image ou un geste, sans chiffre. Choisissez vos places du plus petit au plus grand en deux essais.',
  ],
  [
    'Le chef d’orchestre',
    4,
    'Le détective ferme les yeux. Imitez discrètement le chef dès qu’il change de geste. Le détective doit le reconnaître.',
  ],
  [
    'Le marché des naufragés',
    3,
    'Négociez à voix haute. Proposez et acceptez des trocs pour réunir vos commandes. Une prime si tout le monde réussit.',
  ],
  [
    'Bruit de la jungle',
    2,
    'Imite le son secret. Les autres choisissent la bonne image. À deux, réussissez trois sons sur quatre.',
  ],
  [
    'Le message naufragé',
    4,
    'Chuchote la phrase une fois au suivant. Le dernier la dit puis la recompose. Retrouvez deux éléments sur trois.',
  ],
  [
    'Le compte impossible',
    3,
    'Comptez à voix haute sans ordre fixé. Appuie en parlant. Tout le monde doit participer. Deux voix ensemble coûtent un cœur.',
  ],
  [
    'Le portrait-robot',
    2,
    'Mémorise le portrait en quatre secondes puis décris-le à ton partenaire. À deux, visez six détails sur huit.',
  ],
  [
    'Le pari des copains',
    3,
    'Choisis en secret puis brouille les pistes. Les autres prédisent ton choix. Tu marques si les avis se divisent.',
  ],
]
export const games = Object.fromEntries(
  list.map(([title, min, rule], i) => {
    const code = 'S' + String(i + 1).padStart(2, '0')
    return [
      code,
      { code, title, min, max: 8, even: [7, 15].includes(i + 1), rule, render, controls },
    ]
  }),
)
export function eligible(code, n, o = {}) {
  const g = games[code]
  if (
    !Object.hasOwn(games, code) ||
    !Number.isInteger(n) ||
    n < g.min ||
    n > 8 ||
    (g.even && n % 2)
  )
    return false
  if (code === 'S13' && o.seated === false) return false
  if (o.remote && ['S05', 'S10', 'S13'].includes(code)) return false
  if (o.reading === false && ['S01', 'S02', 'S03', 'S04', 'S06', 'S13', 'S16'].includes(code))
    return false
  if (code === 'S12') return (!o.silent && o.sound !== false) || (!o.remote && o.mime !== false)
  if (['S05', 'S10'].includes(code)) return o.mime !== false
  if (o.silent)
    return ['S08', 'S09'].includes(code) && !o.remote && (code !== 'S09' || o.mime !== false)
  return true
}
export function duration(code, seconds, n = 8) {
  const d = {
    S01: 33 + Math.min(n * 4, 24),
    S02: 34 + Math.min(n * 4, 24),
    S03: 48,
    S04: 45,
    S05: 57,
    S06: 44,
    S07: 52,
    S08: 43,
    S09: 44,
    S10: 40,
    S11: 54,
    S12: 57,
    S13: 18 + 5 * n,
    S14: 54,
    S15: 52,
    S16: 49,
  }
  return d[code] ?? seconds
}
