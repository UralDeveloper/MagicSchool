// Нарезка листа снаряжения (design/other/done/gear-sheet.png) -> src/assets/ui/game/gear-<id>.webp
// Фон листа — размытый градиент: вырезаем заливкой от краёв ячейки по гладким областям.
import sharp from 'sharp'
import fs from 'fs'
const SRC = process.argv[2] || 'design/other/done/gear-sheet.png', OUT = 'src/assets/ui/game'
const ROWS = [
  [0, 255, ['staff_oak', 'staff_fang', 'staff_ore', 'staff_scale', 'staff_star', 'staff_duel', 'staff_champ']],
  [255, 530, ['robe_hide', 'robe_wolf', 'robe_bone', 'robe_scale', 'robe_star', 'robe_duel', 'robe_champ']],
  [530, 775, ['amu_fang', 'amu_slime', 'amu_crystal', 'amu_ember', 'amu_star', 'amu_duel']],
  [775, 1024, ['ring_fang', 'ring_ore', 'ring_scale', 'ring_ember', 'ring_star', 'ring_champ']],
]
const SLOTS = [['slot-weapon', 1274, 687, 130], ['slot-robe', 1406, 687, 126], ['slot-amulet', 1274, 830, 130], ['slot-ring', 1406, 830, 126]] // плитки пустых слотов (свой альфа-канал)
const meta = await sharp(SRC).metadata()
const cw = meta.width / 7
async function cut(left, top, width, height, name, tol, size = 256) {
  const { data, info } = await sharp(SRC).extract({ left, top, width, height }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width, H = info.height, bg = new Uint8Array(W * H), st = []
  const d = (a, b) => Math.abs(data[a * 3] - data[b * 3]) + Math.abs(data[a * 3 + 1] - data[b * 3 + 1]) + Math.abs(data[a * 3 + 2] - data[b * 3 + 2])
  const seed = i => { if (!bg[i]) { bg[i] = 1; st.push(i) } }
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x) }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1) }
  while (st.length) {
    const i = st.pop(), x = i % W, y = (i / W) | 0
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
      if (j >= 0 && !bg[j] && d(i, j) <= tol) { bg[j] = 1; st.push(j) }
  }
  const alpha = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) alpha[i] = bg[i] ? 0 : 255
  // убрать мелкие обрывки соседних предметов: оставляем крупные связные области
  const lab = new Int32Array(W * H), comps = []
  for (let i = 0; i < W * H; i++) {
    if (bg[i] || lab[i]) continue
    const id = comps.length + 1, q = [i], cells = []; lab[i] = id
    while (q.length) {
      const k = q.pop(), x = k % W, y = (k / W) | 0; cells.push(k)
      for (const j of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1])
        if (j >= 0 && !bg[j] && !lab[j]) { lab[j] = id; q.push(j) }
    }
    comps.push(cells)
  }
  const big = Math.max(...comps.map(c => c.length))
  for (const c of comps) if (c.length < big * 0.25) for (const k of c) alpha[k] = 0
  // сглаживание края: убрать одиночные пиксели, чуть размыть
  const mo = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).median(5).blur(0.8).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true })
  const mask = mo.data, mc = mo.info.channels
  if (process.env.DBG) console.log(name, 'bg%', Math.round(100 * bg.reduce((a, b) => a + b, 0) / bg.length), 'ch', mc)
  const rgba = Buffer.alloc(W * H * 4)
  for (let i = 0; i < W * H; i++) { rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = mask[i * mc] }
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 5 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 92 }).toFile(`${OUT}/gear-${name}.webp`)
}
fs.mkdirSync(OUT, { recursive: true })
for (const [y0, y1, ids] of ROWS)
  for (let i = 0; i < ids.length; i++) {
    const w = ids.length === 6 ? 1274 / 6 : cw   // в рядах из 6 предметов колонки уже (справа плитки слотов)
    const l = Math.round(i * w), r = Math.round((i + 1) * w)
    await cut(l, y0, r - l, y1 - y0, ids[i], 7)
  }
for (const [n, x, y, w] of SLOTS)
  await sharp(SRC).extract({ left: x, top: y, width: w, height: 138 })
    .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 92 }).toFile(`${OUT}/gear-${n}.webp`)
console.log('готово')
