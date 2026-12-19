// картинки монстров и боссов: src/assets/monsters/<id>.webp (боссы: boss-<id>); нет файла — показываем эмодзи
const pics = import.meta.glob('./assets/monsters/*.{webp,png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' })
export const pic = id => Object.entries(pics).find(([k]) => k.split('/').pop().split('.')[0] === id)?.[1]
