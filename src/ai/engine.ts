// Единая точка входа ИИ. Каждая функция:
//  1) в режиме «llm» идёт в OpenAI-совместимый API (OpenAI, MWS GPT, локальная модель);
//  2) при ошибке или в режиме «demo» отвечает демо-движком.
// Ключ хранится только в localStorage браузера пользователя и никогда не попадает в репозиторий.
// Для продакшена: заменить baseUrl на свой backend-прокси, который сам добавляет ключ.
import type { AISettings, Audience, ComedySet, HallResult, HumorStyle, IdeaDraft, Joke, JokeAnalysis, SetAdvice, Topic } from '../types'
import { AUDIENCES, STYLES, TOPICS } from '../config'
import * as demo from './demo'
import { stageSeconds, words } from './text'

export interface AIResult<T> {
  data: T
  source: 'llm' | 'demo'
  error?: string
}

const EDITOR = `Ты — опытный стендап-редактор и автор, 15 лет пишешь для клубного стендапа в России.
Правила:
- Отвечай только на русском языке.
- Давай конкретные, практичные советы, как на разборе после открытого микрофона.
- Избегай банальностей и заезженных шуток.
- Не переписывай материал без необходимости, сохраняй авторский голос и интонацию комика.
- Используй профессиональные термины: сетап, панч, тег (добивка), коллбэк, LPM.
- Ответ строго в формате JSON по указанной схеме, без пояснений вокруг.`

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
          { role: 'system', content: EDITOR },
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
    const r = await chatJSON<Partial<JokeAnalysis> & { scores?: Record<string, unknown> }>(
      s,
      `Разбери шутку. Тема: ${TOPICS[topic]}. Стиль: ${STYLES[style]}.
Шутка: """${text}"""

Верни JSON:
{
 "structure": {"setup": "точная цитата сетапа", "development": "цитата развития или пустая строка", "punchline": "цитата панча"},
 "scores": {"potential": 1-10, "brevity": 1-10, "surprise": 1-10, "clarity": 1-10},
 "verdict": "одно-два предложения, честный вердикт редактора",
 "weaknesses": ["3-5 конкретных слабых мест"],
 "recommendations": ["3-5 конкретных правок, что именно поменять"],
 "punchlines": [{"text": "полная новая версия шутки с другим панчем", "why": "почему это сильнее"}, ... ровно 3],
 "tags": ["2 добивки после панча"],
 "bayan": {"score": 0-100 (насколько заезжено), "matches": ["заезженные темы/формулы"], "comment": "совет"},
 "improved": "минимально отредактированная версия шутки в авторском стиле"
}`,
    )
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
    const r = await chatJSON<{ ideas: IdeaDraft[] }>(
      s,
      `Придумай ${count} необычных комедийных наблюдений или заходов для стендапа.
Тема: ${TOPICS[topic]}. Стиль: ${STYLES[style]}. Уровень абсурда: ${absurdity} из 5.
Без банальностей (тёща, «мужчины vs женщины», понедельники). Каждое — одно-два предложения, из которых можно вырастить шутку.
JSON: {"ideas": [{"text": "наблюдение", "angle": "комедийный заход в 3-6 словах"}]}`,
      1,
    )
    return arr(r.ideas, fb()).slice(0, count)
  }, 1200)
}

export async function ideaToJoke(s: AISettings, idea: string, topic: Topic) {
  const fb = () => demo.ideaToJoke(idea, topic)
  return run(s, fb, async () => {
    const r = await chatJSON<{ title: string; text: string }>(
      s,
      `Преврати наблюдение в готовую стендап-шутку (сетап + панч + можно одну добивку), 25–50 слов. Тема: ${TOPICS[topic]}.
Наблюдение: """${idea}"""
JSON: {"title": "короткое название 2-4 слова", "text": "текст шутки"}`,
    )
    return { title: r.title || fb().title, text: r.text || fb().text }
  }, 900)
}

export async function developIdea(s: AISettings, idea: string) {
  const fb = () => demo.developIdea(idea)
  return run(s, fb, async () => {
    const r = await chatJSON<{ steps: string[] }>(
      s,
      `Предложи 4 конкретных направления, как развить это наблюдение в стендап-материал: """${idea}"""
JSON: {"steps": ["..."]}`,
    )
    return arr(r.steps, fb())
  }, 800)
}

// ---------- Симулятор зала ----------
export async function simulateHall(s: AISettings, text: string, audience: Audience) {
  const base = demo.analyzeJoke(text, 'free', 'observe')
  const fb = () => demo.simulateHall(text, audience, base)
  return run<HallResult>(s, fb, async () => {
    const r = await chatJSON<Partial<HallResult>>(
      s,
      `Смоделируй реакцию аудитории «${AUDIENCES[audience]}» на шутку. Это симуляция, будь реалистичен и честен.
Шутка: """${text}"""
JSON: {
 "clarity": 1-10,
 "reactions": {"strong": %, "smile": %, "neutral": %, "miss": %} (сумма 100),
 "problems": ["проблемные места"],
 "attentionRisk": "низкий" | "средний" | "высокий",
 "format": "какой формат выступления подходит",
 "verdict": "вывод в 1-2 предложениях",
 "timeline": [{"phrase": "фраза из шутки по порядку", "reaction": "strong|smile|neutral|miss"}],
 "quotes": ["2 короткие сценки из зала"]
}`,
    )
    const f = fb()
    return {
      clarity: num(r.clarity, f.clarity),
      reactions: r.reactions && typeof r.reactions.strong === 'number' ? r.reactions : f.reactions,
      problems: arr(r.problems, f.problems),
      attentionRisk: (['низкий', 'средний', 'высокий'] as const).includes(r.attentionRisk as never) ? r.attentionRisk! : f.attentionRisk,
      format: r.format || f.format,
      verdict: r.verdict || f.verdict,
      timeline: arr(r.timeline, f.timeline),
      quotes: arr(r.quotes, f.quotes),
    }
  }, 1600)
}

// ---------- Конструктор выступлений ----------
export async function adviseSet(s: AISettings, set: ComedySet, jokes: Joke[]) {
  const fb = () => demo.adviseSet(set, jokes)
  return run<SetAdvice>(s, fb, async () => {
    const list = set.items.map((i) => jokes.find((j) => j.id === i.jokeId)).filter(Boolean) as Joke[]
    const r = await chatJSON<Partial<SetAdvice>>(
      s,
      `Помоги выстроить стендап-сет «${set.title}» на ${set.duration} мин для аудитории «${AUDIENCES[set.audience]}».
Шутки (id: текст):
${list.map((j) => `${j.id}: ${j.text}`).join('\n')}
Верни JSON: {"order": ["id в рекомендуемом порядке"], "comments": ["3-4 совета по последовательности"], "callbacks": ["идеи коллбэков между шутками"], "lpm": примерное число смехов в минуту}`,
    )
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
    'Проверка связи. Верни JSON {"ok": true, "joke": "очень короткая шутка про проверку связи"}',
  )
  return r
}
