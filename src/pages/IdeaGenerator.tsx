import { useState } from 'react'
import { Bookmark, BookmarkCheck, ChevronDown, Lightbulb, PenLine, Sparkles, Stethoscope, Trash2, Wand2 } from 'lucide-react'
import { useStore } from '../store/store'
import { developIdea, generateIdeas, ideaToJoke } from '../ai/engine'
import { STYLES, TOPICS } from '../config'
import type { HumorStyle, IdeaDraft, Topic } from '../types'
import { Button, Card, Chips, Empty, Label, PageHeader, SourceNote, Thinking, ago, cx } from '../components/ui'

const ABSURD = ['', 'Бытовая правда', 'Лёгкое преувеличение', 'Гипербола', 'Смелый абсурд', 'Полный сюр']

export function IdeaGenerator() {
  const { settings, ideas, addIdea, deleteIdea, addJoke, sendTo, toast, log } = useStore()
  const [topic, setTopic] = useState<Topic>('it')
  const [count, setCount] = useState(6)
  const [style, setStyle] = useState<HumorStyle>('observe')
  const [absurd, setAbsurd] = useState(2)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<IdeaDraft[]>([])
  const [source, setSource] = useState<{ s: 'llm' | 'demo'; e?: string }>({ s: 'demo' })
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<Record<string, string[] | 'loading'>>({})
  const [made, setMade] = useState<Record<string, string>>({})

  const run = async () => {
    setLoading(true)
    setResult([])
    const r = await generateIdeas(settings, topic, count, style, absurd)
    setResult(r.data)
    setSource({ s: r.source, e: r.error })
    setSaved(new Set())
    setOpen({})
    setMade({})
    setLoading(false)
    log('idea', `Сгенерировали ${r.data.length} идей на тему «${TOPICS[topic]}»`)
  }

  const save = (i: IdeaDraft) => {
    if (saved.has(i.text)) return
    addIdea({ text: i.text, angle: i.angle, topic })
    setSaved(new Set(saved).add(i.text))
    toast('Идея сохранена')
  }

  const develop = async (text: string) => {
    if (open[text]) {
      const { [text]: _, ...rest } = open
      setOpen(rest)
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
    toast('Черновик шутки добавлен в библиотеку')
  }

  return (
    <div>
      <PageHeader
        icon={<Lightbulb className="size-6" />}
        title="Генератор идей"
        subtitle="Необычные наблюдения и комедийные заходы, из которых вырастают шутки. Без тёщ, понедельников и «мужчин против женщин»."
      />

      <Card className="p-5 sm:p-6">
        <Label>Тема</Label>
        <Chips options={TOPICS} value={topic} onChange={setTopic} />
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div>
            <Label>Стиль юмора</Label>
            <Chips options={STYLES} value={style} onChange={setStyle} size="sm" />
          </div>
          <div>
            <Label>Количество идей: {count}</Label>
            <input type="range" min={5} max={10} value={count} onChange={(e) => setCount(+e.target.value)} className="w-full accent-[#ff0032] cursor-pointer" />
            <div className="mt-1 flex justify-between text-xs text-muted">
              <span>5</span>
              <span>10</span>
            </div>
          </div>
          <div>
            <Label>Уровень абсурда: {ABSURD[absurd]}</Label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => setAbsurd(n)}
                  className={cx('h-9 flex-1 rounded-lg border text-sm font-bold transition cursor-pointer', n <= absurd ? 'border-brand bg-brand text-white' : 'border-line bg-white text-muted hover:border-ink/30')}
                  aria-label={ABSURD[n]}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={run} disabled={loading} icon={<Sparkles className="size-5" />}>
            {loading ? 'Генерирую…' : 'Сгенерировать идеи'}
          </Button>
          {result.length > 0 && <SourceNote source={source.s} error={source.e} />}
        </div>
      </Card>

      {loading && (
        <div className="mt-6">
          <Thinking text="Ищу неочевидные заходы" />
        </div>
      )}

      {result.length > 0 && !loading && (
        <div className="mt-6 grid gap-3 md:grid-cols-2 stagger">
          {result.map((i, n) => (
            <Card key={i.text} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="font-display text-2xl font-bold text-line">{String(n + 1).padStart(2, '0')}</span>
                <div className="flex-1">
                  <p className="text-[16px] font-medium leading-relaxed">{i.text}</p>
                  <p className="mt-2 text-xs font-medium text-brand">{i.angle}</p>
                </div>
              </div>

              {open[i.text] && (
                <div className="mt-4 rounded-xl bg-canvas p-4">
                  {open[i.text] === 'loading' ? (
                    <div className="text-sm text-muted">Думаю, куда развить…</div>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {(open[i.text] as string[]).map((s) => (
                        <li key={s} className="flex gap-2">
                          <span className="text-brand">→</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {made[i.text] && made[i.text] !== 'loading' && (
                <div className="mt-4 rounded-xl border border-ok/30 bg-[#f0fbf5] p-4 animate-fade-up">
                  <div className="mb-1 text-xs font-semibold text-[#067647]">Черновик в библиотеке</div>
                  <p className="text-sm">{made[i.text]}</p>
                  <Button className="mt-3" size="sm" variant="dark" onClick={() => sendTo('doctor', made[i.text])} icon={<Stethoscope className="size-3.5" />}>
                    Разобрать у Доктора
                  </Button>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Button size="sm" variant={saved.has(i.text) ? 'soft' : 'outline'} onClick={() => save(i)} icon={saved.has(i.text) ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}>
                  {saved.has(i.text) ? 'Сохранено' : 'Сохранить'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => develop(i.text)} icon={<ChevronDown className={cx('size-3.5 transition', open[i.text] && 'rotate-180')} />}>
                  Доработать
                </Button>
                <Button size="sm" variant="outline" disabled={made[i.text] === 'loading'} onClick={() => toJoke(i.text)} icon={<Wand2 className="size-3.5" />}>
                  {made[i.text] === 'loading' ? 'Пишу…' : 'В шутку'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => sendTo('doctor', i.text)} icon={<Stethoscope className="size-3.5" />}>
                  Доктору
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Сохранённые идеи */}
      <section className="mt-10">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold">Мои идеи</h2>
          <span className="text-sm text-muted">{ideas.length} сохранено</span>
        </div>
        {ideas.length === 0 ? (
          <Empty icon={<Lightbulb className="size-5" />} title="Пока пусто" text="Сохраняйте понравившиеся идеи, чтобы вернуться к ним позже." />
        ) : (
          <Card className="divide-y divide-line">
            {ideas.map((i) => (
              <div key={i.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <p className="text-[15px]">{i.text}</p>
                  <p className="mt-1 text-xs text-muted">
                    {TOPICS[i.topic]} {i.angle && `· ${i.angle}`} · {ago(i.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => toJoke(i.text, i.topic)} icon={<PenLine className="size-3.5" />}>
                    В шутку
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => sendTo('doctor', i.text)} icon={<Stethoscope className="size-3.5" />}>
                    Доктору
                  </Button>
                  <button onClick={() => deleteIdea(i.id)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-brand cursor-pointer" aria-label="Удалить идею">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  )
}
