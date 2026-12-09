import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useStore } from '../store/store'
import { analyzeJoke } from '../ai/engine'
import * as demo from '../ai/demo'
import { SAMPLE_JOKE } from '../data/seed'
import { STYLES, TOPICS } from '../config'
import type { HumorStyle, JokeAnalysis, Topic } from '../types'
import { Button, Field, Meter, PageTitle, Section, Select, SourceNote, Thinking, copy, cx, fmtSec, inputCls } from '../components/ui'
import { DiffView } from '../components/Diff'
import { stageSeconds, words } from '../ai/text'

type Choice = number | 'improved' | null

export function JokeDoctor() {
  const store = useStore()
  const { settings, jokes, addJoke, updateJoke, sendTo, toast, log, go } = store

  // текст, переданный из других разделов
  const incoming = useRef(store.handoff.doctor)
  useEffect(() => {
    if (incoming.current !== undefined) store.takeHandoff('doctor')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const initialText = incoming.current ?? SAMPLE_JOKE
  const linked = jokes.find((j) => j.text.trim() === initialText.trim())
  const [text, setText] = useState(initialText)
  const [linkedId, setLinkedId] = useState<string | undefined>(linked?.id)
  const [topic, setTopic] = useState<Topic | 'auto'>(linked?.topic ?? 'auto')
  const [style, setStyle] = useState<HumorStyle>(linked?.style ?? 'observe')
  const [more, setMore] = useState(false)
  const [analysis, setAnalysis] = useState<JokeAnalysis | null>(() => (incoming.current === undefined ? demo.analyzeJoke(SAMPLE_JOKE, 'it', 'self') : null))
  const [analyzed, setAnalyzed] = useState(incoming.current === undefined ? SAMPLE_JOKE : '')
  const [source, setSource] = useState<{ s: 'llm' | 'demo'; e?: string }>({ s: 'demo' })
  const [loading, setLoading] = useState(false)
  const [choice, setChoice] = useState<Choice>(null)
  const [draft, setDraft] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const resolvedTopic = (t: string): Topic => (topic === 'auto' ? demo.detectTopic(t, 'free') : topic)

  const run = async (t = text) => {
    if (words(t).length < 4) return toast('Нужна шутка хотя бы из нескольких слов', 'error')
    setLoading(true)
    setChoice(null)
    setAnalysis(null)
    const r = await analyzeJoke(settings, t, resolvedTopic(t), style)
    setAnalysis(r.data)
    setSource({ s: r.source, e: r.error })
    setAnalyzed(t)
    setLoading(false)
    log('doctor', `Разобрали шутку «${t.slice(0, 32)}…»`)
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const autoRan = useRef(false)
  useEffect(() => {
    if (incoming.current && !autoRan.current) {
      autoRan.current = true
      run(incoming.current)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const clear = () => {
    const prev = { text, analysis, analyzed, linkedId }
    setText('')
    setAnalysis(null)
    setAnalyzed('')
    setLinkedId(undefined)
    setChoice(null)
    taRef.current?.focus()
    toast('Поле очищено', 'info', {
      label: 'Вернуть',
      run: () => {
        setText(prev.text)
        setAnalysis(prev.analysis)
        setAnalyzed(prev.analyzed)
        setLinkedId(prev.linkedId)
      },
    })
  }

  const loadSample = () => {
    setText(SAMPLE_JOKE)
    setTopic('auto')
    setAnalysis(demo.analyzeJoke(SAMPLE_JOKE, 'it', 'self'))
    setAnalyzed(SAMPLE_JOKE)
    setSource({ s: 'demo' })
    setChoice(null)
    setLinkedId(jokes.find((j) => j.text === SAMPLE_JOKE)?.id)
  }

  const chosenText = useMemo(() => {
    if (!analysis || choice === null) return ''
    return choice === 'improved' ? analysis.improved : (analysis.punchlines[choice]?.text ?? '')
  }, [analysis, choice])
  useEffect(() => setDraft(chosenText), [chosenText])

  const saveVersion = () => {
    if (!draft.trim()) return
    if (linkedId && jokes.some((j) => j.id === linkedId)) {
      const j = jokes.find((x) => x.id === linkedId)!
      updateJoke(linkedId, { text: draft, status: 'draft' }, 'Правка после разбора')
      toast(`Сохранена версия ${j.version + 1}`)
    } else {
      const j = addJoke({ text: draft, topic: resolvedTopic(draft), style, status: 'draft' })
      setLinkedId(j.id)
      toast('Шутка в Библиотеке, статус «В работе»')
    }
    setText(draft)
  }

  const toLibrary = () => {
    const j = addJoke({ text: analyzed, topic: resolvedTopic(analyzed), style, status: 'draft' })
    setLinkedId(j.id)
    toast('Шутка в Библиотеке, статус «В работе»')
  }

  const copyResult = async () => {
    if (!analysis) return
    const r = analysis
    const body = [
      analyzed,
      '',
      `Потенциал ${r.scores.potential} из 10. ${r.verdict}`,
      '',
      'Что поправить:',
      ...r.weaknesses.map((w) => `• ${w}`),
      ...r.recommendations.map((w) => `• ${w}`),
      '',
      'Варианты:',
      ...r.punchlines.map((p, i) => `${i + 1}. ${p.text}`),
      ...(draft ? ['', `Выбранная версия: ${draft}`] : []),
    ].join('\n')
    toast((await copy(body)) ? 'Разбор скопирован' : 'Не получилось скопировать', 'info')
  }

  const isLinked = !!linkedId && jokes.some((j) => j.id === linkedId)

  return (
    <div>
      <PageTitle title="Доктор шуток" subtitle="Разбор как у редактора после открытого микрофона: что работает, что поправить и три варианта панча." />

      <Section>
        <label htmlFor="joke" className="sr-only">
          Текст шутки
        </label>
        <textarea
          id="joke"
          ref={taRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && run()}
          rows={4}
          placeholder="Вставьте шутку целиком: сетап, развитие и панч"
          className={cx(inputCls, 'min-h-[120px] resize-y bg-transparent px-0 text-[17px] leading-relaxed focus:bg-transparent focus:ring-0')}
        />
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
          <span className="tabular">
            {words(text).length} слов · около {fmtSec(stageSeconds(text || ' '))} на сцене
          </span>
          {isLinked && <span>из библиотеки</span>}
          <span className="ml-auto flex gap-4">
            <button onClick={loadSample} className="text-brand hover:underline cursor-pointer">
              Пример
            </button>
            {text && (
              <button onClick={clear} className="text-brand hover:underline cursor-pointer">
                Очистить
              </button>
            )}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <button onClick={() => setMore(!more)} aria-expanded={more} className="flex items-center gap-1 text-[15px] text-ink-2 hover:text-ink cursor-pointer">
            Уточнить тему и стиль
            <ChevronDown className={cx('size-4 transition-transform', more && 'rotate-180')} />
          </button>
          <Button onClick={() => run()} disabled={loading}>
            {loading ? 'Разбираю…' : 'Разобрать'}
          </Button>
        </div>
        {more && (
          <div className="mt-4 grid gap-4 fade-in sm:grid-cols-2">
            <Field label="Тема">
              <Select value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'auto')}>
                <option value="auto">Определить по тексту</option>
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
        )}
      </Section>

      <div ref={resultRef} className="scroll-mt-20" />
      {loading && <Thinking text="Разбираю шутку" />}

      {analysis && !loading && (
        <div className="fade-in">
          {/* Вердикт и оценки */}
          <Section title={analyzed === SAMPLE_JOKE ? 'Разбор примера' : 'Разбор'} aside={<SourceNote source={source.s} error={source.e} />}>
            <div className="flex items-start gap-4">
              <div className="shrink-0 text-center">
                <div className="tabular font-title text-[40px] font-bold leading-none">{analysis.scores.potential}</div>
                <div className="mt-1 text-[13px] text-muted">из 10</div>
              </div>
              <p className="text-[17px] leading-snug">{analysis.verdict}</p>
            </div>
            <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
              <Meter label="Лаконичность" value={analysis.scores.brevity} />
              <Meter label="Неожиданность" value={analysis.scores.surprise} />
              <Meter label="Понятность" value={analysis.scores.clarity} />
            </div>
          </Section>

          {/* Варианты */}
          <Section title="Три варианта панча" footer="Выберите вариант, чтобы сравнить с оригиналом и поправить руками." flush>
            <div className="hairline" role="radiogroup" aria-label="Варианты панча">
              {[...analysis.punchlines.map((p, i) => ({ key: i as Choice, text: p.text, why: p.why })), { key: 'improved' as Choice, text: analysis.improved, why: 'Минимальная правка без смены панча' }].map((p) => (
                <button
                  key={String(p.key)}
                  role="radio"
                  aria-checked={choice === p.key}
                  onClick={() => setChoice(p.key)}
                  className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-fill/60 first:rounded-t-[14px] last:rounded-b-[14px] cursor-pointer"
                >
                  <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px]', choice === p.key ? 'border-brand bg-brand text-white' : 'border-fill-2')}>
                    {choice === p.key && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] leading-relaxed">{p.text}</span>
                    <span className="mt-1 block text-[13px] leading-snug text-muted">{p.why}</span>
                  </span>
                </button>
              ))}
            </div>
          </Section>

          {choice !== null && (
            <Section title="Сравнение" className="fade-in">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <div className="mb-1.5 text-[13px] text-muted">Было</div>
                  <DiffView before={analyzed} after={draft} side="before" />
                </div>
                <div>
                  <div className="mb-1.5 text-[13px] text-muted">Стало</div>
                  <DiffView before={analyzed} after={draft} side="after" />
                </div>
              </div>
              <div className="mt-5 border-t border-line pt-4">
                <Field label="Правка вручную">
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} className={cx(inputCls, 'resize-y leading-relaxed')} />
                </Field>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={saveVersion}>{isLinked ? 'Сохранить версию' : 'В Библиотеку · в работу'}</Button>
                  <Button variant="secondary" onClick={() => sendTo('hall', draft)}>
                    В Симулятор зала
                  </Button>
                  <Button
                    variant="plain"
                    onClick={() => {
                      setText(draft)
                      run(draft)
                    }}
                  >
                    Разобрать заново
                  </Button>
                </div>
              </div>
            </Section>
          )}

          <Section title="Что поправить" flush>
            <div className="hairline">
              {analysis.weaknesses.map((w) => (
                <div key={w} className="flex gap-3 px-4 py-3 text-[15px] leading-snug">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand" />
                  {w}
                </div>
              ))}
              {analysis.recommendations.map((w) => (
                <div key={w} className="flex gap-3 px-4 py-3 text-[15px] leading-snug text-ink-2">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ok" />
                  {w}
                </div>
              ))}
            </div>
          </Section>

          <Section title="Добивки после панча" footer="Зал уже смеётся, засмеяться ещё раз ему проще." flush>
            <div className="hairline">
              {analysis.tags.map((t) => (
                <div key={t} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex-1 text-[15px] leading-snug">{t}</span>
                  <Button
                    variant="plain"
                    size="sm"
                    onClick={() => {
                      setDraft(`${draft || analyzed} ${t}`)
                      if (choice === null) setChoice('improved')
                      toast('Добивка добавлена к версии')
                    }}
                  >
                    Добавить
                  </Button>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Структура" flush>
            <div className="hairline">
              {[
                ['Сетап', analysis.structure.setup],
                ['Развитие', analysis.structure.development],
                ['Панч', analysis.structure.punchline],
              ].map(([k, v]) => (
                <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[110px_1fr] sm:gap-4">
                  <span className="text-[13px] text-muted sm:pt-0.5">{k}</span>
                  <span className={cx('text-[15px] leading-snug', !v && 'text-faint')}>{v || 'Нет отдельного шага'}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Антибаян">
            <div className="flex items-baseline gap-2">
              <span className="tabular font-title text-[22px] font-bold">{analysis.bayan.score}%</span>
              <span className="text-[15px] text-muted">заезженность темы и формулировки</span>
            </div>
            {analysis.bayan.matches.length > 0 && <p className="mt-2 text-[15px] text-ink-2">Узнаётся: {analysis.bayan.matches.join(', ')}.</p>}
            <p className="mt-2 text-[15px] leading-snug">{analysis.bayan.comment}</p>
          </Section>

          <div className="flex flex-wrap gap-2 px-1">
            {!isLinked && <Button variant="tinted" onClick={toLibrary}>В Библиотеку · в работу</Button>}
            <Button variant="tinted" onClick={copyResult}>
              Скопировать разбор
            </Button>
            <Button variant="plain" onClick={() => go('community')}>
              Выложить в гильдию
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
