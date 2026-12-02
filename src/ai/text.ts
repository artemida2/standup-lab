// Небольшие текстовые утилиты для демо-движка

export const words = (t: string) => t.trim().split(/\s+/).filter(Boolean)

export const sentences = (t: string) =>
  t
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?…])\s+(?=[А-ЯЁA-Z«"])/)
    .map((s) => s.trim())
    .filter(Boolean)

// Время чтения вслух: ~140 слов в минуту + паузы между предложениями
export const estimateSeconds = (t: string) => {
  const w = words(t).length
  return Math.max(6, Math.round(w / 2.3 + sentences(t).length * 1.5))
}

// Время на сцене: подача, паузы, актауты — примерно вдвое дольше чтения
export const stageSeconds = (t: string) => Math.round(estimateSeconds(t) * 2.2)

export const clamp = (n: number, a = 1, b = 10) => Math.max(a, Math.min(b, Math.round(n)))

// детерминированный «шум», чтобы одна и та же шутка давала одинаковую оценку
export const hash = (t: string) => {
  let h = 0
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0
  return Math.abs(h)
}

export const pick = <T,>(arr: T[], seed: number, n: number): T[] => {
  const a = [...arr]
  const out: T[] = []
  let s = seed || 1
  while (a.length && out.length < n) {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    out.push(a.splice(s % a.length, 1)[0])
  }
  return out
}

export const shuffle = <T,>(arr: T[]) => pick(arr, Math.floor(Math.random() * 1e9), arr.length)

export const FILLERS = ['вообще', 'просто', 'короче', 'как бы', 'на самом деле', 'в принципе', 'типа', 'вот', 'ну', 'наверное', 'кстати', 'в общем']

export const JARGON = ['деплой', 'джир', 'jira', 'спринт', 'бэклог', 'ревью', 'прод', 'стейкхолдер', 'фича', 'баг', 'пулреквест', 'коммит', 'kpi', 'okr', 'эджайл', 'скрам', 'дейлик', 'ретро', 'тимлид', 'мерж']

export const CONTRAST = [' а ', ' но ', 'в итоге', 'оказалось', 'зато', 'вместо', 'а потом', 'только', 'теперь', 'даже']

export const stripFillers = (t: string) => {
  let out = t
  for (const f of FILLERS) out = out.replace(new RegExp(`(^|[\\s,])${f}(?=[\\s,.!?])`, 'gi'), '$1')
  return out.replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').trim()
}

// разделить текст на сетап / развитие / панч
export const splitJoke = (text: string) => {
  const s = sentences(text)
  if (s.length >= 3) {
    return { setup: s[0], development: s.slice(1, -1).join(' '), punchline: s[s.length - 1] }
  }
  if (s.length === 2) {
    const [a, b] = s
    const m = b.match(/^(.*?)(,\s*(?:а|но|и|что)\s.*)$/i)
    if (m) return { setup: a, development: m[1], punchline: m[2].replace(/^,\s*/, '') }
    return { setup: a, development: '', punchline: b }
  }
  const one = s[0] ?? text
  const markers = [/,\s*а в итоге\s/i, /,\s*а потом\s/i, /,\s*а\s/i, /,\s*но\s/i, /\s—\s/, /,\s*/]
  for (const re of markers) {
    const parts = one.split(re)
    if (parts.length >= 2) {
      const punch = parts.pop()!
      const head = parts.join(', ')
      const dash = head.split(/\s—\s/)
      if (dash.length >= 2) return { setup: dash[0], development: dash.slice(1).join(' — '), punchline: punch }
      return { setup: head, development: '', punchline: punch }
    }
  }
  return { setup: one, development: '', punchline: '' }
}

export const lastWord = (t: string) => {
  const w = words(t.replace(/[.!?…»"]+$/g, ''))
  return (w[w.length - 1] || '').toLowerCase().replace(/[^а-яёa-z0-9-]/gi, '')
}
