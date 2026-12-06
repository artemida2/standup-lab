import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import { completeJoke, generateIdeas, ideaToJoke } from '../ai/engine'
import { MAX_JOKE } from '../ai/prompts'
import { STYLES, TOPICS } from '../config'
import type { Completion, HumorStyle, IdeaDraft, Topic } from '../types'
import { Button, Empty, Field, PageTitle, Section, Segmented, Select, SourceNote, Thinking, ago, cx, inputCls } from '../components/ui'

type Mode = 'ideas' | 'punch' | 'setup'
const MODES: [Mode, string][] = [
  ['ideas', 'Идеи по теме'],
  ['punch', 'Дописать панч'],
  ['setup', 'Дописать сетап'],
]
const MODE_HINT: Record<Mode, string> = {
  ideas: 'Нет текста, есть только тема. Модель предложит наблюдения, из которых вырастают шутки.',
  punch: 'Есть начало, но не хватает поворота. Вставьте сетап, модель предложит три панча разными приёмами.',
  setup: 'Есть смешная фраза, но непонятно, как к ней подвести. Вставьте панч, модель предложит три сетапа.',
}
const COUNT = 6
const ABSURD: [string, string][] = [
  ['1', 'Быт'],
  ['2', 'Чуть'],
  ['3', 'Гипербола'],
  ['4', 'Смело'],
  ['5', 'Сюр'],
]

export function IdeaGenerator() {
  const { settings, ideas, addIdea, deleteIdea, addJoke, sendTo, toast, log, go } = useStore()
  const [mode, setMode] = useState<Mode>('ideas')
  const [topic, setTopic] = useState<Topic>('it')
  const [style, setStyle] = useState<HumorStyle>('observe')
  const [absurd, setAbsurd] = useState('2')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<IdeaDraft[]>([])
  const [variants, setVariants] = useState<Completion[]>([])
  const [source, setSource] = useState<{ s: 'llm' | 'demo'; e?: string } | null>(null)
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [made, setMade] = useState<Record<string, string>>({})

  const switchMode = (m: Mode, text = '') => {
    setMode(m)
    setInput(text)
    setVariants([])
    setSource(null)
  }

  const run = async () => {
    setLoading(true)
    if (mode === 'ideas') {
      setResult([])
      const r = await generateIdeas(settings, topic, COUNT, style, +absurd)
      setResult(r.data)
      setSource({ s: r.source, e: r.error })
      setSaved(new Set())
      setMade({})
      log('idea', `Сгенерировали идеи на тему «${TOPICS[topic]}»`)
    } else {
      if (input.trim().split(/\s+/).length < 3) {
        setLoading(false)
        return toast(mode === 'punch' ? 'Напишите сетап хотя бы из нескольких слов' : 'Напишите панч хотя бы из нескольких слов', 'error')
      }
      setVariants([])
      const r = await completeJoke(settings, mode, input, topic, style)
      setVariants(r.data)
      setSource({ s: r.source, e: r.error })
      log('idea', mode === 'punch' ? 'Подобрали панч к сетапу' : 'Подобрали сетап к панчу')
    }
    setLoading(false)
  }

  const save = (i: IdeaDraft) => {
    if (saved.has(i.text)) return
    addIdea({ text: i.text, angle: i.angle, topic })
    setSaved(new Set(saved).add(i.text))
    toast('Идея в блокноте')
  }

  const toJoke = async (text: string, t: Topic = topic) => {
    setMade((m) => ({ ...m, [text]: 'loading' }))
    const r = await ideaToJoke(settings, text, t)
    addJoke({ title: r.data.title, text: r.data.text, topic: t, style, status: 'draft' })
    setMade((m) => ({ ...m, [text]: r.data.text }))
    toast('Черновик в библиотеке', 'ok', { label: 'Открыть', run: () => go('library') })
  }

  const keep = (v: Completion) => {
    addJoke({ text: v.text, topic, style, status: 'draft' })
    toast('Черновик в библиотеке', 'ok', { label: 'Открыть', run: () => go('library') })
  }

  const remove = (id: string) => {
    const idea = ideas.find((i) => i.id === id)
    deleteIdea(id)
    if (idea) toast('Идея удалена', 'info', { label: 'Вернуть', run: () => addIdea({ text: idea.text, angle: idea.angle, topic: idea.topic }) })
  }

  return (
    <div>
      <PageTitle title="Генератор идей" subtitle="Здесь рождается материал. Когда текст шутки готов, его разбирает Доктор шуток." />

      <Segmented options={MODES} value={mode} onChange={(m) => switchMode(m)} className="mb-2 flex w-full" />
      <p className="mb-6 px-1 text-[13px] leading-snug text-muted">{MODE_HINT[mode]}</p>

      <Section>
        {mode !== 'ideas' && (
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
            <span className="text-[13px] text-muted">{mode === 'ideas' ? `${COUNT} идей за раз` : `${input.length} из ${MAX_JOKE} знаков`}</span>
          )}
          <Button onClick={run} disabled={loading}>
            {loading ? 'Думаю…' : mode === 'ideas' ? (result.length ? 'Ещё идеи' : 'Найти идеи') : mode === 'punch' ? 'Подобрать панч' : 'Подобрать сетап'}
          </Button>
        </div>
      </Section>

      {loading && <Thinking text={mode === 'ideas' ? 'Подбираю заходы' : 'Пишу варианты'} />}

      {mode === 'ideas' && result.length > 0 && !loading && (
        <Section title="Заходы" flush className="fade-in">
          <div className="hairline">
            {result.map((i) => (
              <div key={i.text} className="px-4 py-4">
                <p className="text-[16px] leading-snug">{i.text}</p>
                <p className="mt-1 text-[13px] text-muted">{i.angle}</p>
                {made[i.text] && made[i.text] !== 'loading' && (
                  <div className="mt-3 rounded-[10px] bg-ok-tint px-3.5 py-3 fade-in">
                    <p className="text-[14px] leading-snug">{made[i.text]}</p>
                    <button onClick={() => sendTo('doctor', made[i.text])} className="mt-1.5 text-[14px] font-medium text-brand hover:underline cursor-pointer">
                      Разобрать черновик
                    </button>
                  </div>
                )}
                <div className="-ml-3 mt-2 flex flex-wrap">
                  <Button variant="plain" size="sm" onClick={() => save(i)} disabled={saved.has(i.text)}>
                    {saved.has(i.text) ? 'В блокноте' : 'Сохранить'}
                  </Button>
                  <Button variant="plain" size="sm" disabled={made[i.text] === 'loading' || !!made[i.text]} onClick={() => toJoke(i.text)}>
                    {made[i.text] === 'loading' ? 'Пишу…' : made[i.text] ? 'Черновик готов' : 'Сделать шутку'}
                  </Button>
                  <Button variant="plain" size="sm" onClick={() => switchMode('setup', i.text)}>
                    Это панч, дописать сетап
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {mode !== 'ideas' && variants.length > 0 && !loading && (
        <Section title={mode === 'punch' ? 'Варианты панча' : 'Варианты сетапа'} flush className="fade-in">
          <div className="hairline">
            {variants.map((v) => (
              <div key={v.text} className="px-4 py-4">
                <Highlighted text={v.text} part={v.part} />
                {v.why && <p className="mt-1.5 text-[13px] leading-snug text-muted">{v.why}</p>}
                <div className="-ml-3 mt-2 flex flex-wrap">
                  <Button variant="plain" size="sm" onClick={() => keep(v)}>
                    В библиотеку
                  </Button>
                  <Button variant="plain" size="sm" onClick={() => sendTo('doctor', v.text)}>
                    Разобрать
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title={`Блокнот идей · ${ideas.length}`} flush>
        {ideas.length === 0 ? (
          <Empty title="Пока пусто" text="Нажмите «Сохранить» у идеи, чтобы вернуться к ней позже." />
        ) : (
          <div className="hairline">
            {ideas.map((i) => (
              <div key={i.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-snug">{i.text}</p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {TOPICS[i.topic]} · {ago(i.createdAt)}
                  </p>
                  <div className="-ml-3 mt-1 flex flex-wrap">
                    <Button variant="plain" size="sm" onClick={() => toJoke(i.text, i.topic)} disabled={!!made[i.text]}>
                      {made[i.text] === 'loading' ? 'Пишу…' : made[i.text] ? 'Черновик готов' : 'Сделать шутку'}
                    </Button>
                    <Button variant="plain" size="sm" onClick={() => switchMode('punch', i.text)}>
                      Дописать панч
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
