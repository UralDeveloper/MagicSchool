// Подписи стихий и статусов боя для интерфейса (числа и правила — ELEM и el/st в data.js, логика — engine.js)
export const EL_ICO = { fire: '🔥', ice: '❄️', lightning: '⚡', nature: '🌿', light: '✨' }
export const EL_NAME = { fire: 'огонь', ice: 'лёд', lightning: 'молния', nature: 'природа', light: 'свет' }
// слабости и сопротивления монстра: { weak: [{k, e, n, p}], res: [...] }
export function elTags(m) {
  const r = { weak: [], res: [] }
  for (const k of Object.keys(EL_ICO)) { const p = m && m.el ? m.el[k] || 0 : 0; if (p > 0) r.weak.push({ k, e: EL_ICO[k], n: EL_NAME[k], p }); else if (p < 0) r.res.push({ k, e: EL_ICO[k], n: EL_NAME[k], p }) }
  return r
}
export const elText = m => { const t = elTags(m); return [t.weak.length ? 'слабость: ' + t.weak.map(x => x.e + x.n).join(' ') : '', t.res.length ? 'сопротивление: ' + t.res.map(x => x.e + x.n).join(' ') : ''].filter(Boolean).join('; ') }
const row = (e, n, t, k) => ({ e, n, t, k })
// статусы монстра в бою: [{e, n, t (ходов)}]
export function monStatuses(f) {
  const o = [], st = f.st || {}, d = f.dots || {}
  if (f.frozen > 0 || st.crust > 0) o.push(row('❄️', 'Заморожен', f.frozen || 1, 'freeze'))
  if (d.burn) o.push(row('🔥', 'Горение', d.burn.n, 'burn'))
  if (d.poison) o.push(row('☠️', 'Яд ×' + (d.poison.k || 1), d.poison.n, 'poison'))
  if (st.shock > 0) o.push(row('⚡', 'Шок', st.shock, 'shock'))
  if (st.wet > 0) o.push(row('💧', 'Мокрый', st.wet, 'wet'))
  return o
}
// статусы героя в бою
export function heroStatuses(f) {
  const o = [], h = f.hs || {}
  if (h.burn) o.push(row('🔥', 'Горение', h.burn.n, 'burn'))
  if (h.poison) o.push(row('☠️', 'Яд ×' + (h.poison.k || 1), h.poison.n, 'poison'))
  if (h.freeze > 0) o.push(row('❄️', 'Замедление', h.freeze, 'freeze'))
  if (h.shock > 0) o.push(row('⚡', 'Оглушение', h.shock, 'shock'))
  if (h.wet > 0) o.push(row('💧', 'Мокрый', h.wet, 'wet'))
  return o
}
