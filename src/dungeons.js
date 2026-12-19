// Подземелья (GDD §10.2): данные и чистые расчёты. Новое подземелье = новая строка в DUNGEONS (зона z должна быть в ZONES).
import { ZONES } from './data.js'

export const DG = { energy: 20, perDay: 3, items: 5, hours: 24, mpBonus: 0.1, room: 0.3, repeat: 0.5, firstGems: 2, maxLvl: 40, eventHp: 0.2, eventRes: 1 }
// stages — число этапов; dl — прибавка к входному уровню; hp/atk — множители врагов; chest — множитель сундука; gear — шанс предмета комплекта; dust — пыль зачарования
export const DIFFS = {
  normal: { n: 'Обычная', e: '🥉', stages: 3, dl: 0, hp: 1, atk: 1, chest: 1, gear: 0.1, dust: 1 },
  hero: { n: 'Героическая', e: '🥈', stages: 5, dl: 5, hp: 1.5, atk: 1.25, chest: 1.5, gear: 0.2, dust: 2 },
  night: { n: 'Кошмар', e: '🥇', stages: 7, dl: 10, hp: 2.2, atk: 1.5, chest: 2, gear: 0.3, dust: 3 }
}
// lvl — вход на обычной сложности, z — зона-эталон, gold/xp — сундук обычной сложности, res — [материал, кол-во]
export const DUNGEONS = {
  roots: { n: 'Корни древнего древа', e: '🌳', lvl: 5, z: 'forest', gold: 150, xp: 120, res: ['wood', 5] },
  temple: { n: 'Затопленный храм', e: '🏺', lvl: 7, z: 'swamp', gold: 250, xp: 180, res: ['slime', 5] },
  crypt: { n: 'Забытая крипта', e: '⚰️', lvl: 10, z: 'caves', gold: 400, xp: 300, res: ['crystal', 3] },
  forge: { n: 'Горнило Ашгара', e: '🌋', lvl: 12, z: 'volcano', gold: 650, xp: 450, res: ['scale', 2] },
  observ: { n: 'Обсерватория', e: '🔭', lvl: 15, z: 'ruins', gold: 900, xp: 600, res: ['dust', 3] }
}
export const dgLevel = (id, diff) => Math.min(DG.maxLvl, DUNGEONS[id].lvl + DIFFS[diff].dl)
// план этапов: последний — финальный босс, один элитный в середине, остальные — обычные враги
export function dgPlan(diff) {
  const n = DIFFS[diff].stages, p = Array(n).fill('mob')
  p[n - 1] = 'boss'; p[n === 3 ? 1 : Math.floor(n / 2)] = 'elite'
  return p
}
// враг этапа по эталону зоны; r — число [0,1) для выбора обычного монстра
export function dgMonster(id, diff, type, r) {
  const D = DIFFS[diff], mons = ZONES[DUNGEONS[id].z].mons
  const top = mons.reduce((a, b) => b.hp > a.hp ? b : a, mons[0])
  const m = type === 'mob' ? mons[Math.min(mons.length - 1, Math.floor(r * mons.length))] : top
  const k = type === 'mob' ? [1.1, 1] : type === 'elite' ? [1.5, 1.1] : [2, 1.25]
  const hp = Math.max(1, Math.round(m.hp * k[0] * D.hp))
  return { ...m, hp, atk: m.atk.map(a => Math.max(1, Math.round(a * k[1] * D.atk))), n: (type === 'elite' ? 'Элитный: ' : type === 'boss' ? 'Страж: ' : '') + m.n, kind: type }
}
