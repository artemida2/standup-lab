// Единая точка входа ИИ. Каждая функция:
//  1) в режиме «llm» идёт в OpenAI-совместимый API (MWS GPT, OpenAI, свой прокси);
//  2) при ошибке или в режиме «demo» отвечает демо-движком.
// Защита от ошибок модели: ответ только JSON, каждое поле проверяется и при сбое
// подменяется демо-значением, длина входа ограничена, личные данные вырезаются до отправки.
// Ключ хранится только в localStorage браузера и никогда не попадает в репозиторий.
// В рабочей версии адрес API указывает на свой сервер, который сам добавляет ключ.
import type { AISettings, Audience, ComedySet, Completion, HallResult, HumorStyle, IdeaDraft, Joke, JokeAnalysis, SetAdvice, Topic } from '../types'
import * as demo from './demo'
import * as P from './prompts'
import { stageSeconds, words } from './text'

export interface AIResult<T> {
  data: T
  source: 'llm' | 'demo'
  error?: string
}

// Вырезаем то, что похоже на персональные данные, до отправки во внешнюю модель
export function redact(t: string) {
  return t
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[почта]')
    .replace(/(\+7|8)[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/g, '[телефон]')
    .replace(/https?:\/\/\S+/g, '[ссылка]')
}
const prep = (t: string, max = P.MAX_JOKE) => redact(t.slice(0, max))

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function chatJSON<T>(s: AISettings, user: string, temperature = 0.8): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45000)
  try {
    const res = await fetch(`${s.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(s.apiKey ? { Authorization: `Bearer ${s.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: s.model,
        temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: P.SYSTEM },
          { role: 'user', content: user },
        ],
      }),
    })
    if (!res.ok) {
      const t = await res.text()
      throw new Error(`API ${res.status}: ${t.slice(0, 160)}`)
    }
    const json = await res.json()
    const content: string = json.choices?.[0]?.message?.content ?? ''
    return JSON.parse(content.replace(/^```json|```$/g, '').trim()) as T
  } finally {
    clearTimeout(timer)
  }
}

async function run<T>(s: AISettings, demoFn: () => T, llmFn: () => Promise<T>, delay = 1100): Promise<AIResult<T>> {
  if (s.mode === 'llm' && s.baseUrl) {
    try {
      return { data: await llmFn(), source: 'llm' }
    } catch (e) {
      return { data: demoFn(), source: 'demo', error: e instanceof Error ? e.message : String(e) }
    }
  }
  await wait(delay)
  return { data: demoFn(), source: 'demo' }
}

const num = (v: unknown, fb: number) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(1, Math.min(10, Math.round(n))) : fb
}
const arr = <T,>(v: unknown, fb: T[]): T[] => (Array.isArray(v) && v.length ? (v as T[]) : fb)

// ---------- Доктор шуток ----------
export async function analyzeJoke(s: AISettings, text: string, topic: Topic, style: HumorStyle) {
  const fb = () => demo.analyzeJoke(text, topic, style)
  return run<JokeAnalysis>(s, fb, async () => {
    const r = await chatJSON<Partial<JokeAnalysis> & { scores?: Record<string, unknown> }>(s, P.analyzePrompt(prep(text), topic, style))
    const f = fb()
    return {
      structure: { ...f.structure, ...(r.structure ?? {}) },
      scores: {
        potential: num(r.scores?.potential, f.scores.potential),
        brevity: num(r.scores?.brevity, f.scores.brevity),
        surprise: num(r.scores?.surprise, f.scores.surprise),
        clarity: num(r.scores?.clarity, f.scores.clarity),
      },
      verdict: r.verdict || f.verdict,
      weaknesses: arr(r.weaknesses, f.weaknesses),
      recommendations: arr(r.recommendations, f.recommendations),
      punchlines: arr(r.punchlines, f.punchlines).slice(0, 3),
      tags: arr(r.tags, f.tags),
      bayan: { ...f.bayan, ...(r.bayan ?? {}) },
      improved: r.improved || f.improved,
      wordCount: words(text).length,
      seconds: stageSeconds(text),
    }
  }, 1400)
}

// ---------- Генератор идей ----------
export async function generateIdeas(s: AISettings, topic: Topic, count: number, style: HumorStyle, absurdity: number) {
  const fb = () => demo.generateIdeas(topic, count, style, absurdity)
  return run<IdeaDraft[]>(s, fb, async () => {
    const r = await chatJSON<{ ideas: IdeaDraft[] }>(s, P.ideasPrompt(topic, count, style, absurdity), 1)
    return arr(r.ideas, fb()).slice(0, count)
  }, 1200)
}

export async function ideaToJoke(s: AISettings, idea: string, topic: Topic) {
  const fb = () => demo.ideaToJoke(idea, topic)
  return run(s, fb, async () => {
    const r = await chatJSON<{ title: string; text: string }>(s, P.ideaToJokePrompt(prep(idea), topic))
    return { title: r.title || fb().title, text: r.text || fb().text }
  }, 900)
}

// Соавтор: дописать панч к сетапу или сетап к панчу
export async function completeJoke(s: AISettings, mode: 'punch' | 'setup', input: string, topic: Topic, style: HumorStyle) {
  const fb = () => demo.completeJoke(mode, input, topic)
  return run<Completion[]>(s, fb, async () => {
    const r = await chatJSON<{ variants: Completion[] }>(s, P.completePrompt(mode, prep(input), topic, style), 0.95)
    const ok = arr<Completion>(r.variants, []).filter((v) => v && typeof v.text === 'string' && v.text.length > 5)
    return ok.length ? ok.slice(0, 3).map((v) => ({ text: v.text, part: v.part || '', why: v.why || '' })) : fb()
  }, 1000)
}

// ---------- Симулятор зала ----------
export async function simulateHall(s: AISettings, text: string, audience: Audience) {
  const base = demo.analyzeJoke(text, 'free', 'observe')
  const fb = () => demo.simulateHall(text, audience, base)
  return run<HallResult>(s, fb, async () => {
    const r = await chatJSON<Partial<HallResult>>(s, P.hallPrompt(prep(text), audience))
    const f = fb()
    return {
      clarity: num(r.clarity, f.clarity),
      reactions: r.reactions && typeof r.reactions.strong === 'number' ? r.reactions : f.reactions,
      problems: arr(r.problems, f.problems),
      attentionRisk: (['низкий', 'средний', 'высокий'] as const).includes(r.attentionRisk as never) ? r.attentionRisk! : f.attentionRisk,
      format: r.format || f.format,
      verdict: r.verdict || f.verdict,
      timeline: arr(r.timeline, f.timeline),
      panel: arr<HallResult['panel'][number]>(r.panel, f.panel).filter((x) => x && x.text).slice(0, 3),
    }
  }, 1600)
}

// ---------- Конструктор выступлений ----------
export async function adviseSet(s: AISettings, set: ComedySet, jokes: Joke[]) {
  const fb = () => demo.adviseSet(set, jokes)
  return run<SetAdvice>(s, fb, async () => {
    const list = set.items.map((i) => jokes.find((j) => j.id === i.jokeId)).filter(Boolean) as Joke[]
    const r = await chatJSON<Partial<SetAdvice>>(s, P.setPrompt(set, list.map((j) => ({ ...j, text: prep(j.text) }))))
    const f = fb()
    const order = arr<string>(r.order, f.order).filter((id) => list.some((j) => j.id === id))
    const sections: SetAdvice['sections'] = {}
    order.forEach((id, i) => (sections[id] = i === 0 ? 'opening' : i === order.length - 1 ? 'closing' : 'main'))
    return {
      order: order.length === list.length ? order : f.order,
      sections: order.length === list.length ? sections : f.sections,
      comments: arr(r.comments, f.comments),
      callbacks: arr(r.callbacks, f.callbacks),
      lpm: typeof r.lpm === 'number' ? r.lpm : f.lpm,
    }
  }, 1200)
}

// ---------- Проверка подключения ----------
export async function ping(s: AISettings) {
  const r = await chatJSON<{ ok: boolean; joke?: string }>(
    { ...s, mode: 'llm' },
    P.pingPrompt,
  )
  return r
}
