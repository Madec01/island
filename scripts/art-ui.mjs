import assert from 'node:assert/strict'
export async function controls(p, dest) {
  await p.setViewportSize({ width: 360, height: 640 })
  await p.evaluate(async () => {
    await import('/style.css')
    await import('/node_modules/@fontsource/fredoka/500.css')
    const { plateau } = await import('/voyage-ui.js')
    const { drawBoard } = await import('/board.js')
    document.body.innerHTML =
      '<main class="phone choice"><header><h2>Manche 2 / 12</h2><b id="money">42 ●</b><b id="time">12 s</b><button class="settings">☼</button></header><section class="scene"><canvas data-mobile="1"></canvas></section><div id="brief"></div><div id="details"></div><div id="people"></div><div id="mission"></div><section id="actions"></section></main>'
    const canvas = document.querySelector('canvas')
    delete s.game
    s.ready = 2
    s.me = {
      id: 'p0',
      item: 'Boomerang',
      pocket: 35,
      flags: {},
      receipt: [
        { label: 'Cascade', delta: 14 },
        { label: 'Dépôt 10', delta: 0 },
      ],
    }
    Object.assign(s.players[0], { gold: 42, bank: 7 })
    s.world.quest.hint = 'Sur les côtes'
    for (const site of s.places) site.offers = []
    s.places[1].offers = [
      {
        id: 'L06',
        label: 'Explorer · Empreintes humides et rideau d’eau qui s’ouvre · 8→35 · risque 0 gagné',
        replace: true,
      },
    ]
    s.places[1].tag = '✦'
    s.places[0].danger = true
    s.places[0].tag = '⚠ Duel'
    s.places[2].offers = [
      { id: 'M01', label: 'Marché · Pirate au perroquet' },
      { id: 'A03', label: 'Adopter · Tortue' },
    ]
    for (const [i, r] of Object.values(s.results).entries()) {
      r.gain = [14, 3, 3, 4][i]
      r.text = ['Cascade · +14', 'Jungle · +3', 'Jungle · +3', 'Plage · +4'][i]
    }
    window.sent = []
    const send = (type, payload) => sent.push({ type, ...payload })
    const main = document.querySelector('main')
    window.showPhase = (phase = 'choice') => {
      if (s.phase !== phase) {
        document.querySelector('#details').replaceChildren()
        document.querySelector('#actions').replaceChildren()
      }
      s.phase = phase
      main.className = 'phone ' + phase
      plateau(s, s.me, send, document.querySelector('#actions'))
      drawBoard(canvas, s, 1.6)
    }
    showPhase()
    window.refresh = () => drawBoard(canvas, s, 1.6)
  })
  await p.waitForTimeout(180)
  const click = async (sel) => {
    const b = p.locator(sel),
      box = await b.boundingBox()
    assert.ok(box.height >= 48 && box.width >= 48, sel + ' taille')
    await b.click({ timeout: 15000 })
    await p.evaluate(() => refresh())
  }
  await click('[data-a=placejungle]')
  assert.match(await p.locator('#selection').textContent(), /−8/)
  await click('[data-a=placegrotte]')
  await click('[data-scene=L06]')
  await p.screenshot({ path: dest + '/choix.png' })
  await click('[data-a=use]')
  assert.equal(await p.locator('[data-a=lock]').isDisabled(), true)
  await p.locator('#target').selectOption('p2')
  for (const [width, height] of [
    [320, 568],
    [640, 360],
    [360, 640],
  ]) {
    await p.setViewportSize({ width, height })
    await p.evaluate(() => refresh())
    const panel = await p.locator('.voy-panel').evaluate((el) => [el.clientHeight, el.scrollHeight])
    console.log('Annexe + cible', width, height, panel)
    assert.equal(panel[0], panel[1])
    for (const sel of ['.island-pin', '#target', '[data-a=lock]']) {
      const b = await p.locator(sel).first().boundingBox()
      assert.ok(b.y >= 0 && b.y + b.height <= height, sel + JSON.stringify(b))
    }
  }
  await click('[data-a=lock]')
  assert.deepEqual(await p.evaluate(() => sent.at(-1)), {
    type: 'pick',
    place: 'grotte',
    scene: 'L06',
    exit: '',
    use: true,
    target: 'p2',
    ready: true,
  })
  assert.equal(await p.evaluate(() => sent.length), 6)
  await p.evaluate(() => {
    const root = document.querySelector('#actions')
    root.replaceWith(root.cloneNode(false))
    Object.assign(s.me, {
      item: 'Longue-vue',
      choice: { place: 'grotte', use: true },
      zoom: 'Sanctuaire derrière la cascade',
      flags: { fake: 2 },
    })
    s.places[1].offers.push({ id: 'L10', label: 'Passage souterrain' })
    showPhase()
  })
  assert.match(await p.locator('.voy-effect').textContent(), /Sanctuaire/)
  await click('[data-scene=L10]')
  await p.locator('#exit').selectOption('temple')
  await p.locator('#path').selectOption('B')
  await click('[data-a=lock]')
  assert.deepEqual(await p.evaluate(() => sent.at(-1)), {
    type: 'pick',
    place: 'grotte',
    scene: 'L10',
    use: true,
    exit: 'temple',
    path: 'B',
    ready: true,
  })
  await p.evaluate(() => showPhase('loot'))
  await p.screenshot({ path: dest + '/butin.png' })
  await p.evaluate(() => {
    s.world.scenes = [{ id: 'L06', place: 'grotte', players: ['p0'], level: 2 }]
    s.scene = {
      id: 'L06',
      title: 'Sanctuaire derrière la cascade',
      icon: '💦',
      scene: 'preuve',
      seq: 1,
      track: { levels: [4, 8, 14, 22, 35], index: 2 },
      text: 'Seule la somme en jeu est exposée.',
      actions: [
        { key: 'take', label: 'Encaisser 14', good: true },
        { key: 'next', label: 'Tenter 22 · risque 50 %', risk: true },
      ],
    }
    showPhase('explore')
  })
  await p.waitForTimeout(120)
  await p.evaluate(() => refresh())
  await p.screenshot({ path: dest + '/sanctuaire.png' })
  assert.equal(await p.locator('#details > div').count(), 0)
  await click('[data-scene-key=take]')
  assert.deepEqual(await p.evaluate(() => sent.at(-1)), {
    type: 'scene',
    a: { scene: 'preuve', seq: 1, key: 'take' },
  })
  await p.evaluate(() => {
    s.scene = null
    s.me = null
    s.world.scenes = [{ id: 'L06', place: 'grotte', players: ['p0'], level: 2 }]
    showPhase('explore')
  })
  assert.equal(await p.locator('button[data-a]').count(), 0)
  assert.ok(await p.locator('.expSpectate').isVisible())
}
