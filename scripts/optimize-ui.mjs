// Оптимизация графики: design/ui-original -> src/assets/ui (обрезка прозрачных полей, уменьшение, webp)
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
const SRC = 'design/ui-original', OUT = 'src/assets/ui'
// ширина результата по папкам/файлам
const W = { icons: 96, badges: 420, buttons: 560, navigation: 900, panels: 760, progress: 560, backgrounds: 900 }
const NOTRIM = ['backgrounds']
fs.rmSync(OUT, { recursive: true, force: true })
for (const dir of fs.readdirSync(SRC)) {
  fs.mkdirSync(path.join(OUT, dir), { recursive: true })
  for (const f of fs.readdirSync(path.join(SRC, dir))) {
    if (f.startsWith('ornate')) continue // чёрный фон без прозрачности
    let img = sharp(path.join(SRC, dir, f))
    if (!NOTRIM.includes(dir)) img = img.trim({ threshold: 12 })
    let w = W[dir]; if (f === 'academy-screen.png') w = 720; if (f === 'active-tab.png') w = 160
    const out = path.join(OUT, dir, f.replace('.png', '.webp'))
    await img.resize({ width: w, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 90 }).toFile(out)
  }
}
