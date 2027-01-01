export function preferences(dlg, s, games, send) {
  const opt = s.options
  const names = {
    silent: 'Sans parole',
    sound: 'Imitations sonores',
    mime: 'Mimes et gestes',
    reading: 'Jeux de lecture',
    remote: 'À distance',
    boat: 'Bateau casino',
    seated: 'Voisins assis dans l’ordre du salon',
  }
  const opts = [
    ['mix', 'Exploration · Mixte'],
    ['party', 'Exploration · Entre potes'],
    ['I11', '3D · Slalom du lagon'],
    ['I12', '3D · Tour du port'],
    ['series', 'Sans plateau · 5 jeux maximum'],
    ...Object.entries(games)
      .filter(([id]) => /^[SF]/.test(id))
      .map(([id, g]) => [id, g.title + ' · ' + (g.min || 2) + '+']),
  ]
  dlg.innerHTML =
    '<h2>Ambiance</h2><select aria-label="Formule" style="max-width:100%;padding:12px;border-radius:12px;font:inherit">' +
    opts
      .map(
        ([key, title]) =>
          '<option value="' +
          key +
          '" ' +
          ((opt.quick || opt.mode) === key ? 'selected' : '') +
          '>' +
          title +
          '</option>',
      )
      .join('') +
    '</select><small>Les défis 3D acceptent aussi les robots. Les étoiles restent dans ce mode.</small>' +
    Object.entries(names)
      .map(
        ([k, t]) =>
          '<label><input type=checkbox name="' +
          k +
          '" ' +
          (opt[k] ? 'checked' : '') +
          '> ' +
          t +
          '</label>',
      )
      .join('') +
    '<button class="go">Appliquer</button><button data-a="close">Annuler</button>'
  dlg.querySelector('.go').onclick = () => {
    const v = dlg.querySelector('select').value,
      normal = ['mix', 'party'].includes(v)
    const options = { quick: normal ? '' : v, mode: normal ? v : opt.mode }
    for (const input of dlg.querySelectorAll('input')) options[input.name] = input.checked
    send('options', { options })
    dlg.close()
  }
  dlg.showModal()
}
