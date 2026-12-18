# Промты для изображений монстров

Каждое изображение — монстр **вместе с фоном своей зоны**. В игре картинка лежит в «арене» боя и целиком
увеличивается (замах), уменьшается (получение удара), трясётся и гаснет (смерть).

**Формат:** горизонтально 4:3 (например 1536×1152). Монстр по центру, примерно 60% высоты кадра,
смотрит на зрителя, в нижней трети кадра — спокойный фон (туда ложится имя и полоска здоровья).
**Имя файла:** `design/monsters/<id>.png` → затем `npm run monsters` (сожмёт в `src/assets/monsters/<id>.webp`).

## Общий стиль (добавлять в начало каждого промта)

```
Dark fantasy mobile RPG battle illustration, painterly digital art, rich purple and gold magical color accents,
dramatic rim lighting, soft volumetric fog, high detail, centered full-body creature facing the viewer,
creature occupies about 60% of frame height, calm dark ground in the bottom third, 4:3 landscape composition,
consistent style across the series
```

## Общий негатив (если генератор поддерживает)

```
text, letters, logo, watermark, UI, frame, border, hud, health bar, multiple monsters, cropped body, blurry, low quality, cartoon chibi
```

---

## 🌲 Тёмный лес

**wolf — Волк**
```
A huge feral dark-gray wolf with glowing amber eyes, bared fangs, torn fur on its shoulders, crouched in an aggressive stance, in a dark enchanted forest at dusk, twisted ancient trees, faint green mist, fireflies, moonlight through the canopy
```

**goblin — Гоблин**
```
A sly green goblin raider with pointed ears and yellow eyes, patched leather armor, a rusty curved dagger in one hand and a stolen coin pouch in the other, grinning wickedly, in a dark enchanted forest clearing, wooden camp stakes and a small campfire in the background, deep green shadows
```

## 🌫️ Мглистое болото

**slime — Болотная слизь**
```
A large translucent toxic-green slime monster with floating bones and glowing spores inside its body, glossy wobbling surface, a menacing blob rising up, in a misty swamp, dead trees, murky water, glowing purple marsh lights, thick fog
```

**witch — Болотная ведьма**
```
A sinister swamp witch with a hunched back, tattered hooded cloak, long gnarled fingers holding a gnarled staff with a glowing green orb, pale face with glowing eyes, hanging bottles and herbs on her belt, in a misty swamp at night, rotting wooden hut and lanterns in the background
```

## 🕳️ Хрустальные пещеры

**skel — Скелет-страж**
```
An ancient skeleton guardian in rusted dark armor with a cracked shield and a notched longsword, glowing blue flames in its eye sockets, standing guard, in a crystal cave with glowing violet and blue crystals, stone pillars, cold light reflections
```

**golem — Каменный голем**
```
A massive stone golem made of rough rock slabs with glowing amethyst crystals growing from its shoulders and a glowing rune on its chest, heavy fists, moss in the cracks, towering and imposing, in a vast crystal cavern, glowing purple crystals, dust in the air
```

## 🌋 Вулкан Ашгар

**ele — Огненный элементаль**
```
A fire elemental, a humanoid figure of living flame and molten rock with a glowing white-hot core, ember sparks flying around, cracked obsidian skin, raging fire crown, in a volcanic crater, rivers of lava, dark red sky, ash and smoke
```

**drake — Молодой дракон**
```
A young red-black dragon with spread wings, glowing orange eyes, curved horns, smoke rising from its nostrils, a fiery glow in its throat, scaled armor-like hide, in front of an erupting volcano, lava flows, dark stormy sky with glowing embers, powerful pose ready to attack
```

## 🏛️ Звёздные руины

**wraith — Призрак**
```
A tall spectral wraith in a tattered ethereal robe, translucent body with trailing wisps of violet smoke, hollow glowing white eyes, long clawed hands reaching forward, in ancient ruined temple halls under a starry night sky, broken marble columns, floating runes, mystic purple-blue light
```

**sgolem — Звёздный страж**
```
A colossal celestial guardian construct made of dark blue marble and gold, a glowing starry galaxy inside its chest and eyes, ornate gold engravings, four-pointed star crown, floating stone fragments around it, in ruined star temple ruins on a platform above clouds, cosmic night sky with nebula and stars, majestic and ominous
```
