// design/monsters/<id>.(png|jpg|webp) -> src/assets/monsters/<id>.webp (ширина 768)
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
const SRC = 'design/monsters', OUT = 'src/assets/monsters'
fs.mkdirSync(OUT, { recursive: true })
for (const f of fs.readdirSync(SRC)) {
  if (!/\.(png|jpe?g|webp)$/i.test(f)) continue
  const out = path.join(OUT, f.replace(/\.\w+$/, '.webp'))
  await sharp(path.join(SRC, f)).resize({ width: 768, withoutEnlargement: true }).webp({ quality: 84 }).toFile(out)
  console.log('✓', out)
}
