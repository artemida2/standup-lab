import { useState } from 'react'
import { Bookmark, BookmarkCheck, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import { developIdea, generateIdeas, ideaToJoke } from '../ai/engine'
import { STYLES, TOPICS } from '../config'
import type { HumorStyle, IdeaDraft, Topic } from '../types'
import { Button, Empty, Field, PageTitle, Section, Segmented, Select, SourceNote, Thinking, ago } from '../components/ui'

const COUNT = 6
const ABSURD: [string, string][] = [
  ['1', 'Быт'],
  ['2', 'Чуть'],
  ['3', 'Гипербола'],
  ['4', 'Смело'],
  ['5', 'Сюр'],
]

export function IdeaGenerator() {
  const { settings, ideas, addIdea, deleteIdea, addJoke, sendTo, toast, log } = useStore()
  const [topic, setTopic] = useState<Topic>('it')
  const [style, setStyle] = useState<HumorStyle>('observe')
  const [absurd, setAbsurd] = useState('2')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<IdeaDraft[]>([])
  const [source, setSource] = useState<{ s: 'llm' | 'demo'; e?: string }>({ s: 'demo' })
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<Record<string, string[] | 'loading'>>({})
  const [made, setMade] = useState<Record<string, string>>({})

  const run = async () => {
    setLoading(true)
    setResult([])
    const r = await generateIdeas(settings, topic, COUNT, style, +absurd)
    setResult(r.data)
    setSource({ s: r.source, e: r.error })
    setSaved(new Set())
    setOpen({})
    setMade({})
    setLoading(false)
    log('idea', `Сгенерировали идеи на тему «${TOPICS[topic]}»`)
  }

  const save = (i: IdeaDraft) => {
    if (saved.has(i.text)) return
    addIdea({ text: i.text, angle: i.angle, topic })
    setSaved(new Set(saved).add(i.text))
    toast('Идея сохранена')
  }

  const develop = async (text: string) => {
    if (open[text]) {
      setOpen(({ [text]: _drop, ...rest }) => rest)
      return
    }
    setOpen((o) => ({ ...o, [text]: 'loading' }))
    const r = await developIdea(settings, text)
    setOpen((o) => ({ ...o, [text]: r.data }))
  }

  const toJoke = async (text: string, t: Topic = topic) => {
    setMade((m) => ({ ...m, [text]: 'loading' }))
    const r = await ideaToJoke(settings, text, t)
    const j = addJoke({ title: r.data.title, text: r.data.text, topic: t, style, status: 'draft' })
    setMade((m) => ({ ...m, [text]: j.text }))
    toast('Черновик в библиотеке')
  }

  const remove = (id: string) => {
    const idea = ideas.find((i) => i.id === id)
    deleteIdea(id)
    if (idea) toast('Идея удалена', 'info', { label: 'Вернуть', run: () => addIdea({ text: idea.text, angle: idea.angle, topic: idea.topic }) })
  }

  return (
    <div>
      <PageTitle title="Генератор идей" subtitle="Наблюдения и заходы, из которых вырастают шутки. Без тёщ, понедельников и «мужчин против женщин»." />

      <Section>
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
        <div className="mt-4">
          <span className="mb-1.5 block text-[13px] text-muted">Степень абсурда</span>
          <Segmented options={ABSURD} value={absurd} onChange={setAbsurd} className="w-full" />
        </div>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          {result.length > 0 ? <SourceNote source={source.s} error={source.e} /> : <span className="text-[13px] text-muted">{COUNT} идей за раз</span>}
          <Button onClick={run} disabled={loading}>
            {loading ? 'Ищу…' : result.length ? 'Ещё идеи' : 'Найти идеи'}
          </Button>
        </div>
      </Section>

      {loading && <Thinking text="Подбираю заходы" />}

      {result.length > 0 && !loading && (
        <Section title="Заходы" flush className="fade-in">
          <div className="hairline">
            {result.map((i) => (
              <div key={i.text} className="px-4 py-4">
                <div className="flex items-start gap-3">
                  <p className="flex-1 text-[16px] leading-snug">{i.text}</p>
                  <button
                    onClick={() => save(i)}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-fill hover:text-ink cursor-pointer"
                    aria-label={saved.has(i.text) ? 'Сохранено' : 'Сохранить идею'}
                  >
                    {saved.has(i.text) ? <BookmarkCheck className="size-[18px] text-brand" /> : <Bookmark className="size-[18px]" />}
                  </button>
                </div>
                <p className="mt-1 text-[13px] text-muted">{i.angle}</p>

                {open[i.text] && (
                  <ul className="mt-3 space-y-1.5 rounded-[10px] bg-fill px-3.5 py-3 text-[14px] leading-snug text-ink-2">
                    {open[i.text] === 'loading' ? (
                      <li className="text-muted">Думаю…</li>
                    ) : (
                      (open[i.text] as string[]).map((s) => <li key={s}>{s}</li>)
                    )}
                  </ul>
                )}

                {made[i.text] && made[i.text] !== 'loading' && (
                  <div className="mt-3 rounded-[10px] bg-ok-tint px-3.5 py-3 fade-in">
                    <p className="text-[14px] leading-snug">{made[i.text]}</p>
                    <button onClick={() => sendTo('doctor', made[i.text])} className="mt-1.5 text-[14px] font-medium text-brand hover:underline cursor-pointer">
                      Разобрать черновик
                    </button>
                  </div>
                )}

                <div className="-ml-3 mt-2 flex flex-wrap">
                  <Button variant="plain" size="sm" onClick={() => sendTo('doctor', i.text)}>
                    Разобрать
                  </Button>
                  <Button variant="plain" size="sm" disabled={made[i.text] === 'loading'} onClick={() => toJoke(i.text)}>
                    {made[i.text] === 'loading' ? 'Пишу…' : 'Сделать шутку'}
                  </Button>
                  <Button variant="plain" size="sm" onClick={() => develop(i.text)}>
                    {open[i.text] ? 'Свернуть' : 'Как развить'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title={`Сохранённые идеи · ${ideas.length}`} flush>
        {ideas.length === 0 ? (
          <Empty title="Пока пусто" text="Нажмите на закладку у идеи, чтобы вернуться к ней позже." />
        ) : (
          <div className="hairline">
            {ideas.map((i) => (
              <div key={i.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-snug">{i.text}</p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {TOPICS[i.topic]} · {ago(i.createdAt)}
                  </p>
                  <div className="-ml-3 mt-1 flex">
                    <Button variant="plain" size="sm" onClick={() => sendTo('doctor', i.text)}>
                      Разобрать
                    </Button>
                    <Button variant="plain" size="sm" onClick={() => toJoke(i.text, i.topic)}>
                      Сделать шутку
                    </Button>
                  </div>
                </div>
                <button onClick={() => remove(i.id)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-fill hover:text-brand cursor-pointer" aria-label="Удалить идею">
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
