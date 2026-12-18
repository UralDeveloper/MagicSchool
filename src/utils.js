export const fmt = n => Math.floor(n).toLocaleString('ru')
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
export const tm = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + 'с' }
export const uid = () => Math.random().toString(36).slice(2)
