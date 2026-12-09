import { useState } from 'react'
import type { ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import { completeJoke, generateIdeas, generateJokes } from '../ai/engine'
import { MAX_JOKE } from '../ai/prompts'
import { STYLES, TOPICS } from '../config'
import type { Completion, HumorStyle, Idea, IdeaDraft, JokeDraft, Topic } from '../types'
import { Button, Empty, Field, PageTitle, Section, Segmented, Select, SourceNote, Thinking, ago, cx, inputCls } from '../components/ui'

// Сверху вниз: идея (подтема) → шутки по идее → доработка шутки (панч или сетап)
type Mode = 'ideas' | 'jokes' | 'punch' | 'setup'
const MODES: [Mode, string][] = [
  ['ideas', 'Идеи по теме'],
  ['jokes', 'Шутки'],
  ['punch', 'Дописать панч'],
  ['setup', 'Дописать сетап'],
]
const MODE_HINT: Record<Mode, string> = {
  ideas: 'Есть только тема. Модель предложит идеи: подтемы, о которых можно писать шутки. Лучшие сохраните в Блокнот идей.',
  jokes: 'Есть тема и идея. Модель напишет три шутки, лучшие отправьте в бэклог шуток в Библиотеке.',
  punch: 'Есть начало шутки, но нет поворота. Вставьте сетап, модель предложит три панча разными приёмами.',
  setup: 'Есть смешная фраза, но непонятно, как к ней подвести. Вставьте панч, модель предложит три сетапа.',
}
const IDEAS_COUNT = 6
const JOKES_COUNT = 3
const ABSURD: [string, string][] = [
  ['1', 'Быт'],
  ['2', 'Чуть'],
  ['3', 'Гипербола'],
  ['4', 'Смело'],
  ['5', 'Сюр'],
]

const themeOf = (topic: Topic, theme?: string) => (topic === 'free' && theme?.trim() ? theme.trim() : TOPICS[topic])

export function IdeaGenerator() {
  const { settings, ideas, addIdea, deleteIdea, addJoke, sendTo, toast, log, go } = useStore()
  const [mode, setMode] = useState<Mode>('ideas')
  const [topic, setTopic] = useState<Topic>('it')
  const [theme, setTheme] = useState('')
  const [style, setStyle] = useState<HumorStyle>('observe')
  const [absurd, setAbsurd] = useState('2')
  const [idea, setIdea] = useState('')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [ideaList, setIdeaList] = useState<IdeaDraft[]>([])
  const [jokes, setJokes] = useState<JokeDraft[]>([])
  const [variants, setVariants] = useState<Completion[]>([])
  const [source, setSource] = useState<{ s: 'llm' | 'demo'; e?: string } | null>(null)
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [sent, setSent] = useState<Set<string>>(new Set())

  const freeNoTheme = topic === 'free' && !theme.trim()

  const switchMode = (m: Mode, text = '') => {
    setMode(m)
    setInput(text)
    setVariants([])
    setJokes([])
    setSource(null)
  }

  const runJokes = async (t: Topic, th: string, i: string) => {
    if (i.trim().length < 3) return toast('Напишите идею: о чём шутки', 'error')
    setLoading(true)
    setJokes([])
    const r = await generateJokes(settings, t, i, style, JOKES_COUNT, th)
    setJokes(r.data)
    setSource({ s: r.source, e: r.error })
    log('idea', `Написали шутки по идее «${i.trim()}»`)
    setLoading(false)
  }

  const run = async () => {
    if (mode === 'ideas') {
      if (freeNoTheme) return toast('Напишите свою тему', 'error')
      setLoading(true)
      setIdeaList([])
      const r = await generateIdeas(settings, topic, IDEAS_COUNT, style, +absurd, theme)
      setIdeaList(r.data)
      setSource({ s: r.source, e: r.error })
      log('idea', `Подобрали идеи по теме «${themeOf(topic, theme)}»`)
      setLoading(false)
      return
    }
    if (mode === 'jokes') return runJokes(topic, theme, idea)
    if (input.trim().split(/\s+/).length < 3) {
      return toast(mode === 'punch' ? 'Напишите сетап хотя бы из нескольких слов' : 'Напишите панч хотя бы из нескольких слов', 'error')
    }
    setLoading(true)
    setVariants([])
    const r = await completeJoke(settings, mode, input, topic, style)
    setVariants(r.data)
    setSource({ s: r.source, e: r.error })
    log('idea', mode === 'punch' ? 'Подобрали панч к сетапу' : 'Подобрали сетап к панчу')
    setLoading(false)
  }

  // Из идеи (подтемы) сразу в режим «Шутки»
  const writeJokes = (i: { text: string; topic: Topic; theme?: string }) => {
    setMode('jokes')
    setTopic(i.topic)
    setTheme(i.theme ?? '')
    setIdea(i.text)
    setVariants([])
    setSource(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    runJokes(i.topic, i.theme ?? '', i.text)
  }

  const save = (i: IdeaDraft) => {
    if (saved.has(i.text)) return
    addIdea({ text: i.text, angle: i.angle, topic, theme: topic === 'free' ? theme.trim() : undefined })
    setSaved(new Set(saved).add(i.text))
    toast('Идея в Блокноте идей')
  }

  const toBacklog = (text: string, title?: string) => {
    if (sent.has(text)) return
    addJoke({ title, text, topic, style, status: 'backlog' })
    setSent(new Set(sent).add(text))
    toast('Шутка в бэклоге шуток', 'ok', { label: 'Библиотека', run: () => go('library') })
  }

  const remove = (i: Idea) => {
    deleteIdea(i.id)
    toast('Идея удалена', 'info', { label: 'Вернуть', run: () => addIdea({ text: i.text, angle: i.angle, topic: i.topic, theme: i.theme }) })
  }

  // Блокнот идей по темам
  const groups = ideas.reduce<Record<string, Idea[]>>((acc, i) => {
    const k = themeOf(i.topic, i.theme)
    ;(acc[k] ??= []).push(i)
    return acc
  }, {})

  const btnLabel = loading
    ? 'Думаю…'
    : mode === 'ideas'
      ? ideaList.length
        ? 'Ещё идеи'
        : 'Найти идеи'
      : mode === 'jokes'
        ? jokes.length
          ? 'Ещё шутки'
          : 'Написать шутки'
        : mode === 'punch'
          ? 'Подобрать панч'
          : 'Подобрать сетап'

  return (
    <div>
      <PageTitle title="Генератор идей" subtitle="Тема → идея → шутка. Готовые шутки уходят в бэклог шуток в Библиотеке, разбирает их Доктор шуток." />

      <div className="-mx-4 mb-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Segmented options={MODES} value={mode} onChange={(m) => switchMode(m)} className="flex w-full min-w-max sm:min-w-0" />
      </div>
      <p className="mb-6 px-1 text-[13px] leading-snug text-muted">{MODE_HINT[mode]}</p>

      <Section>
        {(mode === 'punch' || mode === 'setup') && (
          <div className="mb-4">
            <label htmlFor="gen-input" className="mb-1.5 block text-[13px] text-muted">
              {mode === 'punch' ? 'Сетап' : 'Панч'}
            </label>
            <textarea
              id="gen-input"
              value={input}
              maxLength={MAX_JOKE}
              onChange={(e) => setInput(e.target.value)}
              rows={3}
              placeholder={mode === 'punch' ? 'Например: Научил маму пользоваться видеосвязью' : 'Например: Теперь я знаю её потолок лучше, чем свой'}
              className={cx(inputCls, 'resize-y text-[16px] leading-relaxed')}
            />
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Тема">
            <Select value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>
              {Object.entries(TOPICS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Стиль юмора">
            <Select value={style} onChange={(e) => setStyle(e.target.value as HumorStyle)}>
              {Object.entries(STYLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {topic === 'free' && (mode === 'ideas' || mode === 'jokes') && (
          <div className="mt-4">
            <Field label="Своя тема">
              <input value={theme} onChange={(e) => setTheme(e.target.value)} maxLength={80} placeholder="Например: дача, свадьба друга, переезд" className={inputCls} />
            </Field>
          </div>
        )}
        {mode === 'jokes' && (
          <div className="mt-4">
            <label htmlFor="gen-idea" className="mb-1.5 block text-[13px] text-muted">
              Идея (подтема)
            </label>
            <input
              id="gen-idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              maxLength={200}
              list="notebook-ideas"
              placeholder="Например: Релиз в пятницу"
              className={inputCls}
            />
            <datalist id="notebook-ideas">
              {ideas.map((i) => (
                <option key={i.id} value={i.text} />
              ))}
            </datalist>
            {ideas.length > 0 && <p className="mt-1.5 px-1 text-[13px] text-muted">Можно выбрать идею из Блокнота идей: начните печатать.</p>}
          </div>
        )}
        {mode === 'ideas' && (
          <div className="mt-4">
            <span className="mb-1.5 block text-[13px] text-muted">Степень абсурда</span>
            <Segmented options={ABSURD} value={absurd} onChange={setAbsurd} className="flex w-full" />
          </div>
        )}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          {source ? (
            <SourceNote source={source.s} error={source.e} />
          ) : (
            <span className="text-[13px] text-muted">
              {mode === 'ideas' ? `${IDEAS_COUNT} идей за раз` : mode === 'jokes' ? `${JOKES_COUNT} шутки за раз` : `${input.length} из ${MAX_JOKE} знаков`}
            </span>
          )}
          <Button onClick={run} disabled={loading}>
            {btnLabel}
          </Button>
        </div>
      </Section>

      {loading && <Thinking text={mode === 'ideas' ? 'Подбираю идеи' : mode === 'jokes' ? 'Пишу шутки' : 'Пишу варианты'} />}

      {mode === 'ideas' && ideaList.length > 0 && !loading && (
        <Section title={`Идеи · ${themeOf(topic, theme)}`} flush className="fade-in">
          <div className="hairline">
            {ideaList.map((i) => (
              <div key={i.text} className="px-4 py-4">
                <p className="text-[16px] font-medium leading-snug">{i.text}</p>
                <p className="mt-1 text-[13px] text-muted">{i.angle}</p>
                <div className="-ml-3 mt-2 flex flex-wrap">
                  <Button variant="plain" size="sm" onClick={() => writeJokes({ text: i.text, topic, theme })}>
                    Написать шутки
                  </Button>
                  <Button variant="plain" size="sm" onClick={() => save(i)} disabled={saved.has(i.text)}>
                    {saved.has(i.text) ? 'В Блокноте идей' : 'В Блокнот идей'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {mode === 'jokes' && jokes.length > 0 && !loading && (
        <Section title={`Шутки · ${idea.trim()}`} flush className="fade-in">
          <div className="hairline">
            {jokes.map((j) => (
              <JokeRow key={j.text} text={j.text} done={sent.has(j.text)} onBacklog={() => toBacklog(j.text, j.title)} onDoctor={() => sendTo('doctor', j.text)} />
            ))}
          </div>
        </Section>
      )}

      {(mode === 'punch' || mode === 'setup') && variants.length > 0 && !loading && (
        <Section title={mode === 'punch' ? 'Варианты панча' : 'Варианты сетапа'} flush className="fade-in">
          <div className="hairline">
            {variants.map((v) => (
              <JokeRow key={v.text} text={<Highlighted text={v.text} part={v.part} />} why={v.why} done={sent.has(v.text)} onBacklog={() => toBacklog(v.text)} onDoctor={() => sendTo('doctor', v.text)} />
            ))}
          </div>
        </Section>
      )}

      {mode === 'ideas' && (
        <Section title={`Блокнот идей · ${ideas.length}`} flush>
          {ideas.length === 0 ? (
            <Empty title="Пока пусто" text="Нажмите «В Блокнот идей» у идеи, чтобы вернуться к ней позже." />
          ) : (
            Object.entries(groups).map(([g, list]) => (
              <div key={g} className="border-b border-line last:border-0">
                <div className="px-4 pb-1 pt-3 text-[13px] font-medium text-muted">{g}</div>
                <div className="hairline">
                  {list.map((i) => (
                    <div key={i.id} className="flex items-start gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] leading-snug">{i.text}</p>
                        <p className="mt-0.5 text-[13px] text-muted">
                          {i.angle ? `${i.angle} · ` : ''}
                          {ago(i.createdAt)}
                        </p>
                        <div className="-ml-3 mt-1 flex flex-wrap">
                          <Button variant="plain" size="sm" onClick={() => writeJokes(i)}>
                            Написать шутки
                          </Button>
                        </div>
                      </div>
                      <button onClick={() => remove(i)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-fill hover:text-brand cursor-pointer" aria-label="Удалить идею">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </Section>
      )}
    </div>
  )
}

// Одна шутка в результатах: везде одинаковые две кнопки
function JokeRow({ text, why, done, onBacklog, onDoctor }: { text: ReactNode; why?: string; done: boolean; onBacklog: () => void; onDoctor: () => void }) {
  return (
    <div className="px-4 py-4">
      {typeof text === 'string' ? <p className="text-[16px] leading-relaxed">{text}</p> : text}
      {why && <p className="mt-1.5 text-[13px] leading-snug text-muted">{why}</p>}
      <div className="-ml-3 mt-2 flex flex-wrap">
        <Button variant="plain" size="sm" onClick={onBacklog} disabled={done}>
          {done ? 'В бэклоге шуток' : 'В бэклог шуток'}
        </Button>
        <Button variant="plain" size="sm" onClick={onDoctor}>
          В Доктор шуток
        </Button>
      </div>
    </div>
  )
}

// Подсвечиваем ту часть, которую дописала модель
function Highlighted({ text, part }: { text: string; part: string }) {
  const p = part.trim().replace(/[.!?…]+$/, '')
  const i = p ? text.indexOf(p) : -1
  if (i < 0) return <p className="text-[16px] leading-relaxed">{text}</p>
  return (
    <p className="text-[16px] leading-relaxed">
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-ok-tint px-0.5 text-ink">{text.slice(i, i + p.length)}</mark>
      {text.slice(i + p.length)}
    </p>
  )
}
