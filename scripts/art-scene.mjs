import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
export async function showcase(p, dest) {
  await p.evaluate(async () => {
    const { drawBoard } = await import('/board.js')
    const { render } = await import('/games/social-display.js')
    const { draw3D } = await import('/art/activities.js')
    const { secrets } = await import('/games/catalog.js')
    s.players.length = 4
    s.players[0].buddy = 'Tortue'
    const publicWorld = {
      fog: [{ ...secrets[5], open: false }],
      scenes: [],
      merchant: { id: 'M01', place: 'plage', soon: false },
      quest: { name: 'Trésor du capitaine', progress: 1, goal: 3 },
      omen: 'B02',
      buildings: [],
    }
    const sites = [
      ['jungle', 'Jungle', 6, 'Duel'],
      ['grotte', 'Grotte', 12, 'Explorer'],
      ['plage', 'Plage', 4, 'Marché'],
      ['volcan', 'Volcan', 18, ''],
      ['camp', 'Campement', 0, 'Atelier'],
    ]
    Object.assign(s, {
      code: 'test',
      round: 2,
      rounds: 12,
      phase: 'choice',
      places: sites.map(([id, name, gold, tag]) => ({
        id,
        name,
        gold,
        tag,
        crack: id === 'volcan',
      })),
      results: {},
      world: publicWorld,
    })
    s.players.forEach(
      (a, i) => (s.results[a.id] = { place: ['grotte', 'jungle', 'jungle', 'plage'][i], gain: 0 }),
    )
    const example = structuredClone(s)
    const ctx = el.getContext('2d')
    window.demo = (t) => {
      let r = structuredClone(example)
      if (t < 11) {
        el.camp = null
        if (t < 2) r.phase = 'announce'
        else if (t < 4) r.phase = 'reveal'
        else if (t < 7.5) {
          r.phase = 'explore'
          r.world.scenes = [
            { id: 'L06', place: 'grotte', level: t > 5.8 ? 2 : 1, players: ['p0'] },
            { id: 'D01', place: 'jungle', players: ['p1', 'p2'] },
            { id: 'M01', place: 'plage', players: ['p3'] },
          ]
        } else {
          r.phase = 'choice'
          r.world.omen = null
          r.world.fog[0].open = true
          r.world.quest.progress = 2
          r.world.aftermath = { code: 'B02', win: t >= 9 }
          r.world.buildings = [{ id: 'C01', place: 'temple', owner: 'p1' }]
          r.world.merchant = null
        }
        drawBoard(el, r, t < 2 ? t : t < 4 ? t - 2 : t < 7.5 ? t - 4 : t - 7.5)
      } else {
        const q = t - 11,
          stage = q < 1 ? 'clue' : q < 2.65 ? 'vote' : 'verdict'
        r.phase = 'play'
        r.game = 'S01'
        r.view = {
          code: 'S01',
          stage,
          t: q,
          from: stage === 'verdict' ? 2.65 : 0,
          until: 6,
          heading:
            stage === 'clue' ? 'Donne un indice' : stage === 'vote' ? 'Vote en secret' : 'Verdict',
          speaker: stage === 'clue' ? 'p2' : null,
          ...(stage === 'verdict'
            ? {
                major: 'Plage',
                minor: 'Piscine',
                votes: { p0: 'p1', p1: 'p2', p2: 'p1', p3: 'p1' },
                odd: 'p1',
              }
            : {}),
        }
        render(el, r.view, r.players, null, q)
        draw3D(el, r, q)
      }
    }
    demo(0)
  })
  await p.waitForTimeout(600)
  for (const [name, t] of Object.entries({
    presage: 1.9,
    cascade: 6.6,
    defaite: 8.1,
    victoire: 9.5,
    vote: 13,
    verdict: 14.05,
  })) {
    await p.evaluate((t) => demo(t), t)
    await p.waitForTimeout(110)
    await p.evaluate((t) => demo(t), t)
    await p.screenshot({ path: dest + '/' + name + '.png' })
  }
  if (process.env.CLIP) {
    const ff = spawn(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        '16',
        '-i',
        'pipe:0',
        '-an',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-threads',
        '2',
        '-crf',
        '19',
        '-movflags',
        '+faststart',
        dest + '/exploration.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    for (let i = 0; i < 16 * 16; i++) {
      if (i % 32 === 0) console.log(i, '/ 256 images')
      const image = await p.evaluate((t) => {
        demo(t)
        return el.toDataURL('image/jpeg', 0.93).split(',')[1]
      }, i / 16)
      if (!ff.stdin.write(Buffer.from(image, 'base64'))) await once(ff.stdin, 'drain')
    }
    ff.stdin.end()
    assert.equal((await once(ff, 'close'))[0], 0)
  }
  await p.evaluate(() => {
    el.dataset.mobile = '1'
    el.parentNode.style.cssText = 'width:336px;height:360px;position:relative;overflow:hidden'
    el.style.cssText = 'width:100%;height:100%;position:absolute;inset:0;object-fit:contain'
    demo(1.9)
  })
  await p.waitForTimeout(300)
  await p.evaluate(() => demo(1.9))
  await p.locator('section').screenshot({ path: dest + '/carte-mobile.png' })
  await p.evaluate(() => demo(6.6))
  await p.locator('section').screenshot({ path: dest + '/exploration-mobile.png' })
}
