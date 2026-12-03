import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store/store'
import { simulateHall } from '../ai/engine'
import * as demo from '../ai/demo'
import { AUDIENCES } from '../config'
import type { Audience, HallResult } from '../types'
import { Button, Field, PageTitle, Section, Select, SourceNote, Thinking, cx, inputCls } from '../components/ui'

const AUD_HINT: Record<Audience, string> = {
  openmic: 'Комики и друзья, прощают сырость',
  corporate: 'Коллеги и начальство, осторожно с острым',
  young: '18–25 лет, быстрый темп, не любят баяны',
  wide: 'Разные возрасты и профессии',
  experts: 'Видели всё, ценят свежесть',
}

const R = {
  strong: { label: 'Смеются', color: '#008f2f' },
  smile: { label: 'Улыбаются', color: '#6fc28b' },
  neutral: { label: 'Нейтрально', color: '#d5d9e0' },
  miss: { label: 'Не поняли', color: '#ff0032' },
} as const
type Reaction = keyof typeof R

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

  const run = async (a: Audience = aud) => {
    if (text.trim().split(/\s+/).length < 4) return store.toast('Вставьте шутку целиком', 'error')
    setAud(a)
    setLoading(true)
    setRes(null)
    const r = await simulateHall(settings, text, a)
    setRes(r.data)
    setSrc({ s: r.source, e: r.error })
    setSimAud(a)
    setLoading(false)
    log('hall', `Прогнали шутку через симулятор зала: ${AUDIENCES[a].toLowerCase()}`)
  }

  // места в зале раскрашены по распределению реакций
  const seats = useMemo(() => {
    if (!res) return []
    const { strong, smile, neutral } = res.reactions
    const out: Reaction[] = []
    for (let i = 0; i < SEATS; i++) {
      const p = (i / SEATS) * 100
      out.push(p < strong ? 'strong' : p < strong + smile ? 'smile' : p < strong + smile + neutral ? 'neutral' : 'miss')
    }
    return out.map((v, i) => ({ v, k: (i * 37) % SEATS })).sort((a, b) => a.k - b.k).map((x) => x.v)
  }, [res])

  const compare = useMemo(() => {
    if (!res) return []
    const a = demo.analyzeJoke(text, 'free', 'observe')
    return (Object.keys(AUDIENCES) as Audience[])
      .map((k) => {
        const r = demo.simulateHall(text, k, a)
        return { k, score: r.reactions.strong + r.reactions.smile * 0.5 }
      })
      .sort((a, b) => b.score - a.score)
  }, [res]) // eslint-disable-line react-hooks/exhaustive-deps
  const best = Math.max(...compare.map((c) => c.score), 1)
  const finale = res?.timeline[res.timeline.length - 1]?.reaction ?? 'neutral'
  const riskColor = res?.attentionRisk === 'высокий' ? 'text-brand' : res?.attentionRisk === 'средний' ? 'text-warn' : 'text-ok'

  return (
    <div>
      <PageTitle title="Симулятор зала" subtitle="Прогоните шутку до выхода на сцену и посмотрите, где её могут не понять." />

      <Section footer="Это прогноз модели, а не реальная аудитория. Окончательный ответ даст только живой зал.">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor="hall-text" className="text-[13px] text-muted">
            Шутка
          </label>
          <select
            aria-label="Взять шутку из библиотеки"
            className="max-w-[220px] cursor-pointer bg-transparent text-right text-[13px] text-brand outline-none"
            value=""
            onChange={(e) => {
              const j = jokes.find((x) => x.id === e.target.value)
              if (j) setText(j.text)
            }}
          >
            <option value="">Взять из библиотеки</option>
            {jokes.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
        </div>
        <textarea id="hall-text" value={text} onChange={(e) => setText(e.target.value)} rows={5} className={cx(inputCls, 'resize-y text-[16px] leading-relaxed')} placeholder="Вставьте шутку" />
        <div className="mt-4 grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Field label="Зал">
            <Select value={aud} onChange={(e) => setAud(e.target.value as Audience)}>
              {(Object.keys(AUDIENCES) as Audience[]).map((k) => (
                <option key={k} value={k}>
                  {AUDIENCES[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Button onClick={() => run()} disabled={loading}>
            {loading ? 'Зал слушает…' : 'Прогнать'}
          </Button>
        </div>
        <p className="mt-2 text-[13px] text-muted">{AUD_HINT[aud]}</p>
      </Section>

      {loading && <Thinking text="Рассаживаю зрителей" />}

      {res && !loading && (
        <div className="fade-in">
          <Section title={`Прогноз: ${AUDIENCES[simAud].toLowerCase()}`} aside={<SourceNote source={src.s} error={src.e} />} flush>
            <div className="px-5 pb-5 pt-6">
              <div className="mb-4 text-center text-[13px] text-faint">сцена</div>
              <div className="mx-auto grid max-w-[420px] grid-cols-12 gap-1.5" role="img" aria-label={`Смеются ${res.reactions.strong}%, улыбаются ${res.reactions.smile}%`}>
                {seats.map((v, i) => (
                  <span key={i} className="aspect-square rounded-full" style={{ background: R[v].color }} title={R[v].label} />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
              {(Object.keys(R) as Reaction[]).map((k) => (
                <div key={k} className="px-4 py-3">
                  <div className="flex items-center gap-1.5 text-[13px] text-muted">
                    <span className="size-2 rounded-full" style={{ background: R[k].color }} />
                    {R[k].label}
                  </div>
                  <div className="tabular mt-0.5 font-title text-[22px] font-bold">{res.reactions[k]}%</div>
                </div>
              ))}
            </div>
          </Section>

          <Section>
            <p className="text-[16px] leading-relaxed">{res.verdict}</p>
            <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-line pt-4 text-[13px]">
              <div>
                <dt className="text-muted">Понятность</dt>
                <dd className="tabular mt-0.5 text-[17px] font-semibold">{res.clarity} из 10</dd>
              </div>
              <div>
                <dt className="text-muted">Риск потерять внимание</dt>
                <dd className={cx('mt-0.5 text-[17px] font-semibold', riskColor)}>{res.attentionRisk}</dd>
              </div>
              <div>
                <dt className="text-muted">На панче</dt>
                <dd className="mt-0.5 text-[17px] font-semibold">{R[finale].label.toLowerCase()}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Реакция по ходу шутки" flush>
            <div className="hairline">
              {res.timeline.map((t, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: R[t.reaction].color }} />
                  <span className="min-w-0 flex-1 text-[15px] leading-snug">{t.phrase}</span>
                  <span className="shrink-0 text-[13px] text-muted">{R[t.reaction].label}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Что происходит в зале" footer={`Подходящий формат: ${res.format.replace(/\.$/, '')}.`}>
            <ul className="space-y-2 text-[15px] leading-snug text-ink-2">
              {res.quotes.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </Section>

          <Section title="Где может провиснуть">
            <ul className="space-y-2.5 text-[15px] leading-snug">
              {res.problems.map((p) => (
                <li key={p} className="flex gap-2.5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                  {p}
                </li>
              ))}
            </ul>
            <Button className="-ml-3 mt-3" variant="plain" size="sm" onClick={() => sendTo('doctor', text)}>
              Доработать в Докторе шуток
            </Button>
          </Section>

          <Section title="Где зайдёт лучше" footer="Быстрая оценка по правилам, без модели. Нажмите на зал, чтобы прогнать подробно." flush>
            <div className="hairline">
              {compare.map((c) => (
                <button key={c.k} onClick={() => run(c.k)} className="block w-full px-4 py-3 text-left transition-colors hover:bg-fill/60 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]">
                  <div className="flex justify-between text-[15px]">
                    <span className={cx(c.k === simAud && 'font-semibold')}>{AUDIENCES[c.k]}</span>
                    <span className="tabular text-muted">{Math.round((c.score / best) * 100)}%</span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-fill">
                    <div className="grow-x h-full rounded-full bg-ink" style={{ width: `${(c.score / best) * 100}%` }} />
                  </div>
                </button>
              ))}
            </div>
          </Section>
        </div>
      )}
    </div>
  )
}
