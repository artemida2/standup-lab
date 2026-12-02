import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  FileText,
  GitCompare,
  Library,
  Lightbulb,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Stethoscope,
  Theater,
  Wand2,
} from 'lucide-react'
import { useStore } from '../store/store'
import { analyzeJoke } from '../ai/engine'
import * as demo from '../ai/demo'
import { SAMPLE_JOKE } from '../data/seed'
import { STYLES, TOPICS } from '../config'
import type { HumorStyle, JokeAnalysis, Topic } from '../types'
import { Button, Card, Chips, Label, PageHeader, ScoreBar, ScoreRing, SourceNote, Thinking, copy, cx, fmtSec, inputCls } from '../components/ui'
import { DiffView } from '../components/Diff'
import { stageSeconds, words } from '../ai/text'

type Choice = number | 'improved' | null

export function JokeDoctor() {
  const store = useStore()
  const { settings, jokes, addJoke, updateJoke, sendTo, toast, log, go } = store

  // текст, переданный из других разделов (библиотека, идеи, главная)
  const incoming = useRef(store.handoff.doctor)
  useEffect(() => {
    if (incoming.current !== undefined) store.takeHandoff('doctor')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const initialText = incoming.current ?? SAMPLE_JOKE
  const [text, setText] = useState(initialText)
  const linked = jokes.find((j) => j.text.trim() === initialText.trim())
  const [linkedId, setLinkedId] = useState<string | undefined>(linked?.id)
  const [topic, setTopic] = useState<Topic>(linked?.topic ?? 'it')
  const [style, setStyle] = useState<HumorStyle>(linked?.style ?? 'self')
  const [analysis, setAnalysis] = useState<JokeAnalysis | null>(() =>
    incoming.current === undefined ? demo.analyzeJoke(SAMPLE_JOKE, 'it', 'self') : null,
  )
  const [analyzedText, setAnalyzedText] = useState(incoming.current === undefined ? SAMPLE_JOKE : '')
  const [source, setSource] = useState<{ s: 'llm' | 'demo'; e?: string }>({ s: 'demo' })
  const [loading, setLoading] = useState(false)
  const [choice, setChoice] = useState<Choice>(null)
  const [draft, setDraft] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const isSampleView = analyzedText === SAMPLE_JOKE && text === SAMPLE_JOKE

  const run = async (t = text) => {
    if (words(t).length < 4) {
      toast('Напишите шутку хотя бы из нескольких слов', 'error')
      return
    }
    setLoading(true)
    setChoice(null)
    setAnalysis(null)
    const r = await analyzeJoke(settings, t, topic, style)
    setAnalysis(r.data)
    setSource({ s: r.source, e: r.error })
    setAnalyzedText(t)
    setLoading(false)
    log('doctor', `Разобрали шутку «${t.slice(0, 32)}…» в Докторе шуток`)
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }

  // если пришли с текстом — сразу разбираем
  const autoRan = useRef(false)
  useEffect(() => {
    if (incoming.current && !autoRan.current) {
      autoRan.current = true
      run(incoming.current)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const tryOwn = () => {
    setText('')
    setAnalysis(null)
    setAnalyzedText('')
    setLinkedId(undefined)
    setChoice(null)
    taRef.current?.focus()
  }
  const loadSample = () => {
    setText(SAMPLE_JOKE)
    setTopic('it')
    setStyle('self')
    setAnalysis(demo.analyzeJoke(SAMPLE_JOKE, 'it', 'self'))
    setAnalyzedText(SAMPLE_JOKE)
    setSource({ s: 'demo' })
    setChoice(null)
    setLinkedId(jokes.find((j) => j.text === SAMPLE_JOKE)?.id)
  }

  const chosenText = useMemo(() => {
    if (!analysis || choice === null) return ''
    return choice === 'improved' ? analysis.improved : analysis.punchlines[choice]?.text ?? ''
  }, [analysis, choice])

  useEffect(() => setDraft(chosenText), [chosenText])

  const pickChoice = (c: Choice) => {
    setChoice(c)
    setTimeout(() => document.getElementById('compare')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  const saveVersion = () => {
    if (!draft.trim()) return
    if (linkedId && jokes.some((j) => j.id === linkedId)) {
      updateJoke(linkedId, { text: draft, status: 'draft' }, 'Правка Доктора шуток')
      toast('Новая версия сохранена в библиотеке')
      log('doctor', 'Сохранили новую версию шутки после разбора')
    } else {
      const j = addJoke({ text: draft, topic, style, status: 'draft' })
      setLinkedId(j.id)
      toast('Шутка сохранена в библиотеку')
    }
    setText(draft)
  }

  const toLibrary = () => {
    const j = addJoke({ text: analyzedText || text, topic, style, status: 'draft' })
    setLinkedId(j.id)
    toast('Оригинал отправлен в библиотеку')
  }

  const copyResult = async () => {
    if (!analysis) return
    const r = analysis
    const body = [
      `ШУТКА: ${analyzedText}`,
      '',
      `Потенциал ${r.scores.potential}/10 · Лаконичность ${r.scores.brevity}/10 · Неожиданность ${r.scores.surprise}/10 · Понятность ${r.scores.clarity}/10`,
      `Вердикт: ${r.verdict}`,
      '',
      'Слабые места:',
      ...r.weaknesses.map((w) => `— ${w}`),
      '',
      'Рекомендации:',
      ...r.recommendations.map((w) => `— ${w}`),
      '',
      'Варианты панча:',
      ...r.punchlines.map((p, i) => `${i + 1}. ${p.text}`),
      '',
      'Добивки:',
      ...r.tags.map((t) => `+ ${t}`),
      ...(draft ? ['', `ВЫБРАННАЯ ВЕРСИЯ: ${draft}`] : []),
    ].join('\n')
    toast((await copy(body)) ? 'Разбор скопирован' : 'Не удалось скопировать', 'info')
  }

  const w = words(text).length

  return (
    <div>
      <PageHeader
        icon={<Stethoscope className="size-6" />}
        title="Доктор шуток"
        subtitle="ИИ-редактор разбирает шутку как опытный автор: структура, оценки, слабые места и три варианта сильного панча. Ваш голос сохраняется."
        actions={
          <>
            <Button variant="outline" onClick={loadSample} icon={<RotateCcw className="size-4" />}>
              Пример
            </Button>
            <Button variant="dark" onClick={tryOwn} icon={<Wand2 className="size-4" />}>
              Попробовать на своей шутке
            </Button>
          </>
        }
      />

      {/* Ввод */}
      <Card className="p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <Label>Текст шутки</Label>
            <textarea
              ref={taRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && run()}
              rows={6}
              placeholder="Вставьте шутку целиком: сетап, развитие и панч. Например: «Моя мама освоила голосовые сообщения…»"
              className={cx(inputCls, 'min-h-[170px] resize-y text-[17px] leading-relaxed')}
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span>{w} слов</span>
              <span className="flex items-center gap-1">
                <Clock className="size-3" /> ~{fmtSec(stageSeconds(text || ' '))} на сцене
              </span>
              <span className="hidden sm:inline">Ctrl + Enter — разобрать</span>
              {linkedId && (
                <span className="flex items-center gap-1 text-ok">
                  <Library className="size-3" /> связана с библиотекой
                </span>
              )}
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <Label>Тема</Label>
              <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className={cx(inputCls, 'cursor-pointer')}>
                {Object.entries(TOPICS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Стиль юмора</Label>
              <Chips options={STYLES} value={style} onChange={setStyle} size="sm" />
            </div>
            <Button size="lg" className="w-full" onClick={() => run()} disabled={loading} icon={<Sparkles className="size-5" />}>
              {loading ? 'Анализирую…' : 'Проанализировать шутку'}
            </Button>
          </div>
        </div>
      </Card>

      <div ref={resultRef} className="scroll-mt-24" />
      {loading && (
        <div className="mt-6">
          <Thinking text="ИИ-редактор раскладывает шутку на сетап и панч" />
        </div>
      )}

      {analysis && !loading && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-xl font-bold">Разбор</h2>
              {isSampleView && <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">Пример</span>}
            </div>
            <SourceNote source={source.s} error={source.e} />
          </div>

          {/* Оценки */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] stagger">
            <Card className="flex flex-col items-center gap-5 p-6 sm:flex-row sm:items-center">
              <ScoreRing value={analysis.scores.potential} />
              <div className="flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Вердикт редактора</div>
                <p className="mt-2 text-[15px] leading-relaxed">{analysis.verdict}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                  <span className="rounded-full bg-canvas px-2.5 py-1">{analysis.wordCount} слов</span>
                  <span className="rounded-full bg-canvas px-2.5 py-1">~{fmtSec(analysis.seconds)}</span>
                </div>
              </div>
            </Card>
            <Card className="grid gap-5 p-6 sm:grid-cols-3">
              <ScoreBar label="Лаконичность" value={analysis.scores.brevity} hint="Нет ли лишних слов" />
              <ScoreBar label="Неожиданность" value={analysis.scores.surprise} hint="Угадает ли зал панч" />
              <ScoreBar label="Понятность" value={analysis.scores.clarity} hint="Поймут ли с первого раза" />
            </Card>
          </div>

          {/* Структура */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Структура шутки</h3>
              <span className="text-xs text-muted">рентген материала</span>
            </div>
            <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr]">
              {[
                { k: 'Сетап', v: analysis.structure.setup, c: 'bg-[#98a2b3]', d: 'Задаёт ожидание' },
                { k: 'Развитие', v: analysis.structure.development, c: 'bg-[#f79009]', d: 'Накаляет' },
                { k: 'Панчлайн', v: analysis.structure.punchline, c: 'bg-brand', d: 'Ломает ожидание' },
              ].map((p) => (
                <div key={p.k} className="rounded-xl bg-canvas p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <span className={cx('size-2 rounded-full', p.c)} />
                      {p.k}
                    </span>
                    <span className="text-xs text-muted">{p.d}</span>
                  </div>
                  <p className={cx('mt-2 text-[15px] leading-relaxed', !p.v && 'italic text-muted')}>{p.v || 'Не найдено: в шутке нет явного этапа'}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Слабые места / рекомендации */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
                <AlertTriangle className="size-4 text-brand" /> Слабые места
              </h3>
              <ul className="space-y-3">
                {analysis.weaknesses.map((x, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                    {x}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
                <Lightbulb className="size-4 text-ok" /> Что сделать
              </h3>
              <ol className="space-y-3">
                {analysis.recommendations.map((x, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                    {x}
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          {/* Антибаян */}
          <Card className="flex flex-col gap-5 p-6 md:flex-row md:items-center">
            <div className="md:w-64">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <FileText className="size-4" /> Антибаян
              </div>
              <p className="mt-1 text-sm text-muted">Насколько заезжены тема и формулировка</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-gradient-to-r from-[#12b76a] via-[#f79009] to-[#ff0032]">
                <div className="h-full bg-transparent" />
              </div>
              <div className="relative h-4">
                <div className="absolute -top-[14px] size-4 rounded-full border-[3px] border-white bg-ink shadow transition-all" style={{ left: `calc(${analysis.bayan.score}% - 8px)` }} />
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>свежо</span>
                <span className="font-bold text-ink">{analysis.bayan.score}%</span>
                <span>баян</span>
              </div>
            </div>
            <div className="flex-1 md:border-l md:border-line md:pl-6">
              {analysis.bayan.matches.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {analysis.bayan.matches.map((m) => (
                    <span key={m} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                      {m}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-[15px] leading-relaxed">{analysis.bayan.comment}</p>
            </div>
          </Card>

          {/* Варианты панча */}
          <div>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold">Три альтернативных панчлайна</h3>
              <span className="text-sm text-muted">Выберите вариант, чтобы сравнить с оригиналом</span>
            </div>
            <div className="grid gap-3 lg:grid-cols-3 stagger">
              {analysis.punchlines.map((p, i) => (
                <button
                  key={i}
                  onClick={() => pickChoice(i)}
                  className={cx(
                    'card relative flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg cursor-pointer',
                    choice === i && '!border-brand ring-4 ring-brand/10',
                  )}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-brand">Вариант {i + 1}</span>
                    <span className={cx('grid size-6 place-items-center rounded-full border-2', choice === i ? 'border-brand bg-brand text-white' : 'border-line')}>
                      {choice === i && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                  </div>
                  <p className="flex-1 text-[15px] leading-relaxed">{p.text}</p>
                  <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">{p.why}</p>
                </button>
              ))}
            </div>
            <button
              onClick={() => pickChoice('improved')}
              className={cx(
                'card mt-3 flex w-full items-start gap-4 p-5 text-left transition hover:shadow-md cursor-pointer',
                choice === 'improved' && '!border-ink ring-4 ring-ink/5',
              )}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-white">
                <Wand2 className="size-4" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-bold">Минимальная редакторская правка</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-ink/80">{analysis.improved}</span>
              </span>
            </button>
          </div>

          {/* Добивки */}
          <Card className="p-6">
            <h3 className="mb-1 font-display text-base font-bold">Добивки (теги)</h3>
            <p className="mb-4 text-sm text-muted">Зал уже смеётся, и засмеяться снова ему проще. Добавьте 1–2 добивки после панча.</p>
            <div className="grid gap-3 md:grid-cols-2">
              {analysis.tags.map((t) => (
                <div key={t} className="flex items-start gap-3 rounded-xl bg-canvas p-4">
                  <span className="mt-0.5 font-display text-sm font-bold text-brand">+</span>
                  <p className="flex-1 text-[15px]">{t}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const base = draft || analyzedText
                      setDraft(`${base} ${t}`)
                      if (choice === null) setChoice('improved')
                      toast('Добивка добавлена к версии')
                    }}
                    icon={<Plus className="size-3.5" />}
                  >
                    Добавить
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Сравнение */}
          {choice !== null && (
            <Card id="compare" className="scroll-mt-24 overflow-hidden animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/60 px-6 py-4">
                <h3 className="flex items-center gap-2 font-display text-base font-bold">
                  <GitCompare className="size-4" /> Сравнение версий
                </h3>
                <span className="text-xs text-muted">
                  <span className="rounded bg-[#ffe4e8] px-1 text-[#b4002a]">убрано</span> · <span className="rounded bg-[#dcfae6] px-1 text-[#05603a]">добавлено</span>
                </span>
              </div>
              <div className="grid gap-0 md:grid-cols-2">
                <div className="border-b border-line p-6 md:border-b-0 md:border-r">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Оригинал</div>
                  <DiffView before={analyzedText} after={draft} side="before" />
                </div>
                <div className="p-6">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-ok">Новая версия</div>
                  <DiffView before={analyzedText} after={draft} side="after" />
                </div>
              </div>
              <div className="border-t border-line p-6">
                <Label>Доработайте вручную</Label>
                <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} className={cx(inputCls, 'resize-y')} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={saveVersion} icon={<Save className="size-4" />}>
                    {linkedId ? 'Сохранить новую версию' : 'Сохранить в библиотеку'}
                  </Button>
                  <Button variant="outline" onClick={copyResult} icon={<Copy className="size-4" />}>
                    Скопировать результат
                  </Button>
                  <Button variant="outline" onClick={() => sendTo('hall', draft)} icon={<Theater className="size-4" />}>
                    Проверить в зале
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setText(draft)
                      run(draft)
                    }}
                    icon={<RotateCcw className="size-4" />}
                  >
                    Разобрать новую версию
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Действия с результатом */}
          <div className="flex flex-wrap gap-2 rounded-2xl border border-dashed border-line p-4">
            <Button variant="soft" onClick={toLibrary} icon={<Library className="size-4" />}>
              Отправить в библиотеку
            </Button>
            <Button variant="outline" onClick={copyResult} icon={<Copy className="size-4" />}>
              Скопировать разбор
            </Button>
            <Button variant="outline" onClick={() => sendTo('hall', analyzedText)} icon={<Theater className="size-4" />}>
              В симулятор зала
            </Button>
            <Button variant="ghost" onClick={() => go('community')}>
              Попросить отзыв в комьюнити
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
