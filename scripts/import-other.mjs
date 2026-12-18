// Входящие картинки: design/other/<имя>.png -> src/assets/ui/game/<имя>.webp (256px, прозрачность сохраняется),
// исходник переносится в design/other/done/. Имя файла = имя иконки в <GI n="...">.
// Листы с несколькими предметами режутся отдельно (см. scripts/slice-gear-sheet.mjs).
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
const IN = 'design/other', DONE = path.join(IN, 'done'), OUT = 'src/assets/ui/game', SIZE = 256
fs.mkdirSync(DONE, { recursive: true }); fs.mkdirSync(OUT, { recursive: true })
let n = 0
for (const f of fs.readdirSync(IN)) {
  if (!/\.(png|jpe?g|webp)$/i.test(f)) continue
  const name = f.replace(/\.[^.]+$/, '')
  if (!/^[a-z0-9_-]+$/i.test(name)) { console.log('пропуск (лист или нестандартное имя):', f); continue }
  await sharp(path.join(IN, f)).trim({ threshold: 8 })
    .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 92 }).toFile(path.join(OUT, name + '.webp'))
  fs.renameSync(path.join(IN, f), path.join(DONE, f)); n++
  console.log('+', name)
}
console.log('обработано:', n)
