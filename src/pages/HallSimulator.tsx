import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store/store'
import { simulateHall } from '../ai/engine'
import * as demo from '../ai/demo'
import { MAX_JOKE } from '../ai/prompts'
import { stageSeconds } from '../ai/text'
import { AUDIENCES } from '../config'
import type { Audience, HallResult, Joke } from '../types'
import { Button, Field, PageTitle, Section, Segmented, Select, SourceNote, Thinking, cx, fmtSec, inputCls } from '../components/ui'

const AUD_HINT: Record<Audience, string> = {
  openmic: 'Комики и друзья, прощают сырость',
  corporate: 'Коллеги и начальство, осторожно с острым',
  young: '18–25 лет, быстрый темп, не любят баяны',
  wide: 'Разные возрасты и профессии',
  experts: 'Видели всё, ценят свежесть',
}

const R = {
  strong: { label: 'Смеются', color: '#008f2f' },
  smile: { label: 'Улыбаются', color: '#6fc578' },
  neutral: { label: 'Нейтрально', color: '#e2e5eb' },
  miss: { label: 'Не поняли', color: '#ff0032' },
} as const
type Reaction = keyof typeof R

const SEATS = 72
const laugh = (r: HallResult) => Math.round(r.reactions.strong + r.reactions.smile / 2)

type Mode = 'joke' | 'set'

export function HallSimulator() {
  const store = useStore()
  const { settings, jokes, sets, sendTo, log } = store
  const incoming = useRef(store.handoff.hall)
  const incomingSet = useRef(store.handoff.hallSet)
  useEffect(() => {
    if (incoming.current !== undefined) store.takeHandoff('hall')
    if (incomingSet.current !== undefined) store.takeHandoff('hallSet')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [mode, setMode] = useState<Mode>(incomingSet.current ? 'set' : 'joke')
  const [text, setText] = useState(incoming.current ?? jokes.find((j) => j.id === 'j1')?.text ?? '')
  const [setId, setSetId] = useState(incomingSet.current ?? sets[0]?.id ?? '')
  const [aud, setAud] = useState<Audience>('corporate')
  const [res, setRes] = useState<HallResult | null>(null)
  const [setRes_, setSetRes] = useState<{ joke: Joke; r: HallResult }[] | null>(null)
  const [src, setSrc] = useState<{ s: 'llm' | 'demo'; e?: string }>({ s: 'demo' })
  const [loading, setLoading] = useState(false)
  const [simAud, setSimAud] = useState<Audience>('corporate')

  const chosenSet = sets.find((s) => s.id === setId)

  const run = async (a: Audience = aud) => {
    setAud(a)
    if (mode === 'joke') {
      if (text.trim().split(/\s+/).length < 4) return store.toast('Вставьте шутку целиком', 'error')
      setLoading(true)
      setRes(null)
      const r = await simulateHall(settings, text, a)
      setRes(r.data)
      setSrc({ s: r.source, e: r.error })
      log('hall', `Прогнали шутку через симулятор зала: ${AUDIENCES[a].toLowerCase()}`)
    } else {
      const list = (chosenSet?.items ?? []).map((i) => jokes.find((j) => j.id === i.jokeId)).filter(Boolean) as Joke[]
      if (!list.length) return store.toast('В сете нет шуток', 'error')
      setLoading(true)
      setSetRes(null)
      const out = await Promise.all(list.map((j) => simulateHall(settings, j.text, a)))
      setSetRes(list.map((joke, i) => ({ joke, r: out[i].data })))
      setSrc({ s: out[0].source, e: out.find((o) => o.error)?.error })
      log('hall', `Прогнали сет «${chosenSet?.title}» через симулятор зала`)
    }
    setSimAud(a)
    setLoading(false)
  }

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
      <PageTitle title="Симулятор зала" subtitle="Прогоните шутку или целый сет до выхода на сцену и посмотрите, где зал может не понять." />

      <Segmented
        options={[
          ['joke', 'Одна шутка'],
          ['set', 'Весь сет'],
        ]}
        value={mode}
        onChange={setMode}
        className="mb-6 flex w-full sm:w-80"
      />

      <Section footer="Это прогноз модели, а не реальная аудитория. Окончательный ответ даст только живой зал.">
        {mode === 'joke' ? (
          <>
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
            <textarea
              id="hall-text"
              value={text}
              maxLength={MAX_JOKE}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              className={cx(inputCls, 'resize-y text-[16px] leading-relaxed')}
              placeholder="Вставьте шутку"
            />
            <p className="mt-1.5 text-right text-[13px] text-faint">
              {text.length} из {MAX_JOKE} знаков · на сцене около {fmtSec(stageSeconds(text || ' '))}
            </p>
          </>
        ) : (
          <Field label="Сет">
            <Select value={setId} onChange={(e) => setSetId(e.target.value)}>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}, {s.items.length} шут.
                </option>
              ))}
            </Select>
          </Field>
        )}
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
            {loading ? 'Зал слушает…' : mode === 'joke' ? 'Прогнать шутку' : 'Прогнать сет'}
          </Button>
        </div>
        <p className="mt-2 text-[13px] text-muted">{AUD_HINT[aud]}</p>
      </Section>

      {loading && <Thinking text="Рассаживаю зрителей" />}

      {mode === 'set' && setRes_ && !loading && <SetResult rows={setRes_} aud={simAud} src={src} onFix={(t) => sendTo('doctor', t)} />}

      {mode === 'joke' && res && !loading && (
        <div className="fade-in">
          <Section title={`Прогноз: ${AUDIENCES[simAud].toLowerCase()}`} aside={<SourceNote source={src.s} error={src.e} />} flush>
            <div className="px-5 pb-5 pt-6">
              <div className="mx-auto mb-4 h-1.5 w-1/3 rounded-full bg-ink" aria-hidden />
              <div className="mb-3 text-center text-[13px] text-faint">сцена</div>
              <div className="mx-auto grid max-w-[380px] grid-cols-12 gap-1.5" role="img" aria-label={`Смеются ${res.reactions.strong}%, улыбаются ${res.reactions.smile}%`}>
                {seats.map((v, i) => (
                  <span key={i} className="seat aspect-square rounded-full" style={{ background: R[v].color, animationDelay: `${Math.floor(i / 12) * 60}ms` }} title={R[v].label} />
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

          <Section footer={`Подходящий формат: ${res.format.replace(/\.$/, '')}.`}>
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
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <Button size="sm" onClick={() => sendTo('doctor', text)}>
                Доработать в Докторе шуток
              </Button>
            </div>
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

          <Panel panel={res.panel} />

          <Section title="Где может провиснуть">
            <ul className="space-y-2.5 text-[15px] leading-snug">
              {res.problems.map((p) => (
                <li key={p} className="flex gap-2.5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                  {p}
                </li>
              ))}
            </ul>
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

// Разбор как на занятии: три опытных комика комментируют по очереди
function Panel({ panel }: { panel: HallResult['panel'] }) {
  if (!panel?.length) return null
  return (
    <Section title="Разбор как на занятии" footer="Модель отвечает за трёх опытных комиков гильдии, у каждого свой фокус: структура, подача и зал." flush>
      <div className="hairline">
        {panel.map((p) => (
          <div key={p.name} className="flex gap-3 px-4 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fill-2 text-[13px] font-semibold text-ink-2" aria-hidden>
              {p.name[0]}
            </span>
            <div className="min-w-0">
              <div className="text-[13px]">
                <span className="font-medium">{p.name}</span>
                <span className="text-muted">, {p.role}</span>
              </div>
              <p className="mt-0.5 text-[15px] leading-snug">{p.text}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

function SetResult({ rows, aud, src, onFix }: { rows: { joke: Joke; r: HallResult }[]; aud: Audience; src: { s: 'llm' | 'demo'; e?: string }; onFix: (t: string) => void }) {
  const scores = rows.map((x) => laugh(x.r))
  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  const weakest = rows[scores.indexOf(Math.min(...scores))]
  const strongest = rows[scores.indexOf(Math.max(...scores))]
  const total = rows.reduce((s, x) => s + stageSeconds(x.joke.text) + 10, 0)
  return (
    <div className="fade-in">
      <Section title={`Сет на зале: ${AUDIENCES[aud].toLowerCase()}`} aside={<SourceNote source={src.s} error={src.e} />}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <div className="tabular font-title text-[40px] font-bold leading-none">{avg}%</div>
            <div className="mt-1 text-[13px] text-muted">средняя реакция зала</div>
          </div>
          <div>
            <div className="tabular font-title text-[22px] font-bold leading-none">{fmtSec(total)}</div>
            <div className="mt-1 text-[13px] text-muted">на сцене</div>
          </div>
        </div>
        {/* Кривая сета: высота столбца = доля смеющихся */}
        <div className="mt-6 flex h-32 items-end gap-1.5" role="img" aria-label="Реакция зала по ходу сета">
          {rows.map((x, i) => (
            <div key={x.joke.id} className="flex h-full flex-1 flex-col items-center gap-1">
              <span className="tabular text-[11px] text-muted">{scores[i]}</span>
              <div className="flex w-full flex-1 items-end">
              <div
                className="grow-y w-full rounded-t-[6px]"
                style={{ height: `${Math.max(6, scores[i])}%`, background: x === weakest ? '#ff0032' : x === strongest ? '#008f2f' : '#1d2023' }}
                title={x.joke.title}
              />
              </div>
              <span className="tabular text-[11px] text-faint">{i + 1}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="По шуткам" flush>
        <div className="hairline">
          {rows.map((x, i) => (
            <div key={x.joke.id} className="flex items-center gap-3 px-4 py-3">
              <span className="tabular w-5 shrink-0 text-center text-[13px] text-muted">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px]">{x.joke.title}</div>
                {!x.r.problems[0]?.startsWith('Критичных') && <div className="text-[13px] text-muted">{x.r.problems[0]}</div>}
              </div>
              <span className={cx('tabular shrink-0 text-[15px] font-semibold', x === weakest ? 'text-brand' : x === strongest ? 'text-ok' : '')}>{scores[i]}%</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Что сделать">
        <p className="text-[15px] leading-snug">
          Самое слабое место сета: «{weakest.joke.title}». {weakest === rows[0] ? 'Это открытие, а первая шутка задаёт залу настроение. Поставьте вперёд что-то сильнее.' : 'Доработайте её или уберите, если сет длиннее слота.'} Самая сильная: «{strongest.joke.title}»
          {strongest === rows[rows.length - 1] ? ', и она уже в финале. Отлично.' : '. Подумайте, не поставить ли её в финал.'}
        </p>
        <Button size="sm" className="mt-3" onClick={() => onFix(weakest.joke.text)}>
          Доработать слабую шутку
        </Button>
      </Section>
    </div>
  )
}
