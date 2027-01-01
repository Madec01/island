export function change(r, p, delta, label) {
  if (!Number.isSafeInteger(delta) || p.gold + delta < (p.bank || 0)) return false
  p.gold += delta
  ;(p.receipt ??= []).push({ label, delta })
  return true
}
export function give(r, p, name) {
  if (!name || p.item || r.round >= r.rounds) {
    change(r, p, 2, 'Poche · conversion')
    return '+2 pièces'
  }
  p.item = name
  ;(p.receipt ??= []).push({ label: name, delta: 0 })
  return name
}
export function deposit(r, p, amount) {
  const n = Math.max(0, Math.min(p.gold - p.bank, amount))
  p.bank += n
  if (n) p.receipt.push({ label: 'Dépôt ' + n, delta: 0 })
  return n
}
