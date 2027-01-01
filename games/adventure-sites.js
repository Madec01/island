import { tools, buddies } from './catalog.js'
import { change } from './wallet.js'
import { clue } from './adventure-encounter.js'
import {
  adopt,
  award,
  bag,
  close,
  earn,
  form,
  itemOffer,
  mark,
  random,
  replacePet,
  sale,
} from './adventure-core.js'

const powers = [
  '+1 lors d’un partage',
  'Prévient d’un danger',
  'Protège d’une vague',
  '+2 sur un lieu inédit',
  'Franchit un chemin coupé',
  'Neutralise un piège',
  'Révèle une piste',
  'Bloque un vol',
  'Protège le sac de la lave',
]
export const pets = buddies.map((name, i) => ({
  id: 'A0' + (i + 1),
  title: name,
  icon: ['🐒', '🦜', '🐢', '🐶', '🐸', '🦀', '🦅', '🦎', '🐉'][i],
  power: powers[i],
  place: ['jungle', 'epave', 'plage', 'camp', 'temple', 'epave', 'grotte', 'jungle', 'volcan'][i],
}))
export function companion(r, s, p) {
  const i = +s.id.slice(1) - 1
  return form(powers[i] + ' · dès le prochain tour, pour 3 manches.')
    .add('adopt', replacePet(p, buddies[i]), () => adopt(r, s, p, i), {
      good: true,
      disabled: r.round >= r.rounds,
    })
    .pass(s, 'Laisser partir')
}
function contract(r, s, p) {
  return {
    key: 'pact',
    label: 'Contrat · 15 en attente',
    price: 0,
    detail: 'Visite deux fois le volcan avant la fin pour +15. Sinon, aucune dette.',
    apply: () => mark(s, p, 'contract', 2, '15 en attente · encore 2 visites au volcan.'),
  }
}
export function shop(r, s, p) {
  const offers = []
  const add = (key, label, price, detail, apply) =>
    offers.push({ key, label, price, detail, apply })
  const tool = (i) => offers.push(itemOffer(s, p, tools[i]))
  const signal = (key, title, detail) =>
    add(key, title, 2, 'Indice privé · ' + title, () => {
      change(r, p, 0, detail)
      close(s, detail)
    })
  if (s.id === 'M02') {
    add(
      'loot',
      'Coffre surprise',
      5,
      '75 % objet, 25 % coffre vide. ' + (p.item ? 'Poche pleine · objet converti en +2.' : ''),
      () => {
        if (random(r, 4) < 3) award(r, s, p, tools[random(r, 20)].name)
        else close(s, 'Coffre vide…')
      },
    )
    tool(12)
    if (r.round % 3 === 0) tool(15)
    else if (r.round % 3 === 1) tool(s.stock[0])
    else
      signal('smuggle', 'Contrebande', clue(r) || r.world.nextDanger || 'Prochain dépôt au camp.')
  } else if (s.id === 'M03' || s.id === 'L07') {
    if (p.flags.curse)
      add('cure', 'Lever le sort', 0, 'Supprime la malédiction.', () =>
        mark(s, p, 'curse', 0, 'Sort levé'),
      )
    if (!p.flags.blessing && r.round < r.rounds)
      add('heal', 'Bénédiction +9', 5, 'À la prochaine collecte réussie.', () =>
        mark(s, p, 'blessing', 9, 'Prochaine collecte réussie · +9'),
      )
    if (!p.flags.contract && r.world.volcanoVisits >= 2 && r.rounds - r.round >= 2)
      offers.push(contract(r, s, p))
  } else if (s.id === 'M04') {
    if (r.world.nextDanger) signal('danger', 'Prochain danger', r.world.nextDanger)
    if (clue(r)) signal('clue', 'Piste secrète', clue(r))
    if (p.mission != null)
      signal(
        'mission',
        'Conseil de mission',
        [
          'Vise un petit trésor peu convoité.',
          'Invite un ami sur un terrain sûr.',
          'Vise une fissure en solitaire.',
          'Change de destination à chaque manche.',
          'Retourne là où tu es déjà allé.',
          'Prends le sentier des cristaux.',
          'Récupère un objet à l’épave.',
          'Cherche un gros pot en solitaire.',
          'Donne rendez-vous à ton partenaire.',
          'Gagne une épreuve en solo.',
          'Synchronise-toi avec ton équipe.',
          'Suis les signaux du groupe.',
          'Évite les fissures trois fois de suite.',
          'Varie les trésors sans tomber.',
          'Vise un pot délaissé deux fois.',
          'Suis deux indices brumeux.',
          'Rejoins le camp avec le sac plein.',
          'Cherche deux marchands différents.',
          'Atteins une galerie à 14.',
          'Participe à deux étapes de quête.',
        ][p.mission] || 'Consulte ta mission sur le plateau.',
      )
    if (offers.length < 3)
      signal('box', 'Butin à venir', 'Coffres finaux · 8 et 15 sûrs, 30 fissuré.')
  } else if (s.id === 'M05') for (let i = 0; i < 3; i++) tool(20 + ((r.round + i) % 5))
  return sale(r, s, p, offers)
}
export function secretForm(r, s, p) {
  const ui = form('Le passage est ouvert.')
  switch (s.id) {
    case 'L02':
      ui.text = 'Le singe rapporte +1 lors des partages.'
      if (r.round < r.rounds) ui.add('adopt', replacePet(p, 'Singe'), () => adopt(r, s, p, 0))
      if (p.item && r.round < r.rounds) {
        const next = p.item === 'Aimant' ? 'Pelle' : 'Aimant'
        ui.add('swap', 'Remplacer ' + p.item + ' par ' + next, () => {
          p.item = next
          close(s, 'Troc · ' + next)
        })
      }
      ui.add('find', 'Récupérer une caisse', () => award(r, s, p, tools[random(r, 20)].name))
      return ui.pass(s)
    case 'L04':
      return form('Le bateau te ramènera avant la marée.')
        .add('chest', 'Ouvrir le grand coffre +12', () => earn(r, s, p, 12), { good: true })
        .pass(s)
    case 'L05':
      return form('Prototype · une chance sur deux de recevoir un gadget, sinon rien.')
        .add('safe', 'Caisse certaine', () => award(r, s, p, tools[random(r, 20)].name), {
          good: true,
        })
        .add(
          'risk',
          'Tester · 50 % gadget',
          () =>
            random(r, 2)
              ? award(r, s, p, tools[20 + random(r, 5)].name)
              : close(s, 'Panne du prototype'),
          { risk: true },
        )
    case 'L07':
      return shop(r, s, p)
    case 'L08': {
      const o = tools[20 + (r.round % 5)]
      return form(o.effect)
        .add('gift', 'Recevoir ' + o.name, () => award(r, s, p, o.name), { good: true })
        .pass(s)
    }
    case 'L09':
      return form('Deux rails. La descente commence à 4 et peut atteindre 35.')
        .add('mine', 'Pioche · +4 garantis', () => earn(r, s, p, 4))
        .add('stairs', 'Prendre le wagonnet', () => {
          s.stairs = true
        })
    case 'L10':
      return form('Le tunnel évite le danger en surface.')
        .add('left', 'Vers la plage · +4', () => earn(r, s, p, 4, 'Sortie plage'))
        .add('right', 'Vers le temple · objet', () => award(r, s, p, tools[11].name))
    default:
      return ui.pass(s)
  }
}
