// Нарезка листа иконок 8×7 (порядок как в design/icon-prompts.md) -> src/assets/ui/game/<имя>.webp
import sharp from 'sharp'
import fs from 'fs'
const NAMES = `moon dew fire sun storm star wood hide
fang slime bone ore ember scale dust mana
hp_big mp_big energy luck invis s_spark s_shield s_fireball
s_frost s_meteor spell-spark spell-shield spell-frost spell-fireball spell-meteor spell-step
fac-fire fac-water fac-earth fac-air biz-stall biz-green biz-work biz-trade
zone-forest zone-swamp zone-caves zone-volcano zone-ruins ui-attack ui-gather ui-flee
ui-auction ui-fast ui-mana ui-hp ui-shield ui-evade ui-frozen ui-luck`.split(/\s+/)
const SRC = process.argv[2] || 'design/icons-new/sheet.png', OUT = 'src/assets/ui/game'
const COLS = 8, ROWS = 7
const meta = await sharp(SRC).metadata()
const cw = meta.width / COLS, ch = meta.height / ROWS
fs.mkdirSync(OUT, { recursive: true })
for (let i = 0; i < NAMES.length; i++) {
  const x = Math.round((i % COLS) * cw), y = Math.round(Math.floor(i / COLS) * ch)
  const cell = await sharp(SRC).extract({ left: x, top: y, width: Math.min(Math.round(cw), meta.width - x), height: Math.min(Math.round(ch), meta.height - y) }).png().toBuffer()
  await sharp(cell).trim({ threshold: 8 }).resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(`${OUT}/${NAMES[i]}.webp`)
}
// иконки, которые уже есть в наборе
fs.copyFileSync('src/assets/ui/icons/crystal.webp', `${OUT}/crystal.webp`)
fs.copyFileSync('src/assets/ui/icons/health-potion.webp', `${OUT}/heal.webp`)
console.log('готово:', fs.readdirSync(OUT).length)
