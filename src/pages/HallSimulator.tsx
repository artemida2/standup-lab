import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Briefcase, Clock, Eye, GraduationCap, Info, Mic, Play, Stethoscope, Theater, Users, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '../store/store'
import { simulateHall } from '../ai/engine'
import * as demo from '../ai/demo'
import { AUDIENCES } from '../config'
import type { Audience, HallResult } from '../types'
import { Button, Card, Label, PageHeader, SourceNote, Thinking, cx, inputCls } from '../components/ui'

const AUD_META: Record<Audience, { icon: ReactNode; text: string }> = {
  openmic: { icon: <Mic className="size-5" />, text: 'Комики и друзья, прощают сырость' },
  corporate: { icon: <Briefcase className="size-5" />, text: 'Коллеги и начальство, осторожно с острым' },
  young: { icon: <Zap className="size-5" />, text: '18–25, быстрый темп, не любят баяны' },
  wide: { icon: <Users className="size-5" />, text: 'Разные возрасты и профессии' },
  experts: { icon: <GraduationCap className="size-5" />, text: 'Видели всё, ценят свежесть' },
}

const R = {
  strong: { label: 'Сильный смех', color: '#12b76a', emoji: '🤣' },
  smile: { label: 'Улыбка', color: '#7ad9a4', emoji: '🙂' },
  neutral: { label: 'Нейтрально', color: '#d0d5dd', emoji: '😐' },
  miss: { label: 'Риск непонимания', color: '#ff0032', emoji: '🤨' },
} as const

const SEATS = 72

export function HallSimulator() {
  const store = useStore()
  const { settings, jokes, sendTo, log } = store
  const incoming = useRef(store.handoff.hall)
  useEffect(() => {
    if (incoming.current !== undefined) store.takeHandoff('hall')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [text, setText] = useState(incoming.current ?? jokes.find((j) => j.id === 'j1')?.text ?? '')
  const [aud, setAud] = useState<Audience>('corporate')
  const [res, setRes] = useState<HallResult | null>(null)
  const [src, setSrc] = useState<{ s: 'llm' | 'demo'; e?: string }>({ s: 'demo' })
  const [loading, setLoading] = useState(false)
  const [simAud, setSimAud] = useState<Audience>('corporate')

  const run = async () => {
    if (text.trim().split(/\s+/).length < 4) return store.toast('Вставьте шутку целиком', 'error')
    setLoading(true)
    setRes(null)
    const r = await simulateHall(settings, text, aud)
    setRes(r.data)
    setSrc({ s: r.source, e: r.error })
    setSimAud(aud)
    setLoading(false)
    log('hall', `Прогнали шутку через симулятор зала: ${AUDIENCES[aud].toLowerCase()}`)
  }

  // места в зале раскрашены по распределению реакций
  const seats = useMemo(() => {
    if (!res) return []
    const { strong, smile, neutral } = res.reactions
    const out: (keyof typeof R)[] = []
    for (let i = 0; i < SEATS; i++) {
      const p = (i / SEATS) * 100
      out.push(p < strong ? 'strong' : p < strong + smile ? 'smile' : p < strong + smile + neutral ? 'neutral' : 'miss')
    }
    // перемешиваем детерминированно, чтобы зал выглядел живым
    return out.map((v, i) => ({ v, k: (i * 37) % SEATS })).sort((a, b) => a.k - b.k).map((x) => x.v)
  }, [res])

  const compare = useMemo(() => {
    if (!res) return []
    const a = demo.analyzeJoke(text, 'free', 'observe')
    return (Object.keys(AUDIENCES) as Audience[]).map((k) => {
      const r = demo.simulateHall(text, k, a)
      return { k, score: r.reactions.strong + r.reactions.smile * 0.5 }
    })
  }, [res]) // eslint-disable-line react-hooks/exhaustive-deps
  const best = Math.max(...compare.map((c) => c.score), 1)

  return (
    <div>
      <PageHeader
        icon={<Theater className="size-6" />}
        title="Симулятор зала"
        subtitle="Прогоните шутку перед выходом на сцену: как отреагирует корпоратив, молодёжь или искушённые зрители."
      />

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#fedf89] bg-[#fffaeb] px-5 py-4 text-sm text-[#93370d]">
        <Info className="mt-0.5 size-4 shrink-0" />
        <span>
          <b>Это симуляция ИИ, а не реальное тестирование на аудитории.</b> Прогноз помогает найти слабые места заранее, но окончательный ответ даёт только живой зал.
        </span>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_1fr]">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label>Шутка</Label>
              <select
                className="mb-2 h-8 max-w-[200px] rounded-lg border border-line bg-white px-2 text-xs cursor-pointer"
                value=""
                onChange={(e) => {
                  const j = jokes.find((x) => x.id === e.target.value)
                  if (j) setText(j.text)
                }}
              >
                <option value="">Взять из библиотеки…</option>
                {jokes.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} className={cx(inputCls, 'resize-y text-[16px] leading-relaxed')} placeholder="Вставьте шутку" />
          </div>
          <div>
            <Label>Тип аудитории</Label>
            <div className="grid gap-2">
              {(Object.keys(AUDIENCES) as Audience[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setAud(k)}
                  className={cx('flex items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer', aud === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/30')}
                >
                  <span className={cx('grid size-9 place-items-center rounded-lg', aud === k ? 'bg-white/10 text-brand' : 'bg-canvas text-ink/60')}>{AUD_META[k].icon}</span>
                  <span>
                    <span className="block text-sm font-semibold">{AUDIENCES[k]}</span>
                    <span className={cx('block text-xs', aud === k ? 'text-white/60' : 'text-muted')}>{AUD_META[k].text}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <Button size="lg" className="mt-6" onClick={run} disabled={loading} icon={<Play className="size-5" />}>
          {loading ? 'Зал слушает…' : 'Запустить симуляцию'}
        </Button>
      </Card>

      {loading && (
        <div className="mt-6">
          <Thinking text="Рассаживаю виртуальных зрителей" />
        </div>
      )}

      {res && !loading && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Прогноз: {AUDIENCES[simAud].toLowerCase()}</h2>
            <SourceNote source={src.s} error={src.e} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            {/* Зал */}
            <Card className="overflow-hidden">
              <div className="bg-ink px-6 pb-6 pt-5">
                <div className="mx-auto mb-5 h-2 w-2/3 rounded-full bg-gradient-to-r from-transparent via-brand to-transparent opacity-80" />
                <div className="mb-4 text-center text-[11px] uppercase tracking-[.2em] text-white/40">сцена</div>
                <div className="mx-auto grid max-w-[460px] grid-cols-12 gap-1.5">
                  {seats.map((v, i) => (
                    <span
                      key={i}
                      className="aspect-square rounded-full animate-pop"
                      style={{ background: R[v].color, animationDelay: `${(i % 12) * 0.03 + Math.floor(i / 12) * 0.08}s`, opacity: v === 'neutral' ? 0.35 : 1 }}
                      title={R[v].label}
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
                {(Object.keys(R) as (keyof typeof R)[]).map((k) => (
                  <div key={k} className="bg-white p-4">
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <span className="size-2 rounded-full" style={{ background: R[k].color }} />
                      {R[k].label}
                    </div>
                    <div className="mt-1 font-display text-2xl font-bold">{res.reactions[k]}%</div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="space-y-4">
              <Card className="p-5">
                <p className="text-[15px] leading-relaxed">{res.verdict}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-canvas p-3">
                    <Eye className="mx-auto size-4 text-muted" />
                    <div className="mt-1 font-display text-lg font-bold">{res.clarity}/10</div>
                    <div className="text-[11px] text-muted">понятность</div>
                  </div>
                  <div className="rounded-xl bg-canvas p-3">
                    <Clock className="mx-auto size-4 text-muted" />
                    <div className={cx('mt-1 font-display text-lg font-bold', res.attentionRisk === 'высокий' ? 'text-brand' : res.attentionRisk === 'средний' ? 'text-warn' : 'text-ok')}>{res.attentionRisk}</div>
                    <div className="text-[11px] text-muted">риск потери внимания</div>
                  </div>
                  <div className="rounded-xl bg-canvas p-3">
                    <span className="text-lg">{R[res.timeline[res.timeline.length - 1]?.reaction ?? 'neutral'].emoji}</span>
                    <div className="mt-1 text-sm font-bold">{R[res.timeline[res.timeline.length - 1]?.reaction ?? 'neutral'].label}</div>
                    <div className="text-[11px] text-muted">на финале</div>
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <Label>Подходящий формат</Label>
                <p className="text-sm">{res.format}</p>
              </Card>
              <Card className="p-5">
                <Label>Что происходит в зале</Label>
                <ul className="space-y-1.5 text-sm italic text-ink/80">
                  {res.quotes.map((q) => (
                    <li key={q}>«{q.replace(/^«|»$/g, '')}»</li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>

          {/* Кривая реакции */}
          <Card className="p-6">
            <h3 className="mb-4 font-display text-base font-bold">Реакция по ходу шутки</h3>
            <div className="space-y-2">
              {res.timeline.map((t, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-6 text-center text-lg">{R[t.reaction].emoji}</span>
                  <div className="flex-1 rounded-xl bg-canvas px-4 py-2.5 text-sm">
                    {t.phrase}
                  </div>
                  <span className="hidden w-36 items-center justify-end gap-1.5 text-xs font-medium text-muted sm:flex">
                    <span className="size-2 rounded-full" style={{ background: R[t.reaction].color }} />
                    {R[t.reaction].label}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
                <AlertTriangle className="size-4 text-brand" /> Возможные проблемы
              </h3>
              <ul className="space-y-2.5 text-[15px]">
                {res.problems.map((p) => (
                  <li key={p} className="flex gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                    {p}
                  </li>
                ))}
              </ul>
              <Button className="mt-5" variant="dark" size="sm" onClick={() => sendTo('doctor', text)} icon={<Stethoscope className="size-3.5" />}>
                Доработать у Доктора шуток
              </Button>
            </Card>
            <Card className="p-6">
              <h3 className="mb-1 font-display text-base font-bold">Где зайдёт лучше</h3>
              <p className="mb-4 text-xs text-muted">Быстрая оценка демо-движком по всем типам зала</p>
              <div className="space-y-3">
                {[...compare].sort((a, b) => b.score - a.score).map((c) => (
                  <button key={c.k} onClick={() => setAud(c.k)} className="block w-full text-left cursor-pointer group">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className={cx('font-medium group-hover:text-brand', c.k === simAud && 'font-bold')}>{AUDIENCES[c.k]}</span>
                      <span className="text-muted">{Math.round((c.score / best) * 100)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-canvas">
                      <div className="bar-grow h-full rounded-full bg-ink" style={{ width: `${(c.score / best) * 100}%` }} />
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
