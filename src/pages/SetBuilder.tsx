import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Plus, Search, X } from 'lucide-react'
import { useStore, uid } from '../store/store'
import { adviseSet } from '../ai/engine'
import { AUDIENCES, SECTIONS } from '../config'
import type { Audience, ComedySet, SetAdvice, SetSection } from '../types'
import { Button, Field, PageTitle, Section, Segmented, Select, Sheet, SourceNote, StatusBadge, Thinking, copy, cx, fmtClock, fmtSec, inputCls, plural } from '../components/ui'
import { stageSeconds } from '../ai/text'

const SEC_ORDER: SetSection[] = ['opening', 'main', 'closing']
const PAUSE = 10 // секунд на реакцию зала и связку после шутки
const DURATIONS: [string, string][] = [
  ['3', '3 мин'],
  ['5', '5 мин'],
  ['10', '10 мин'],
  ['15', '15 мин'],
]
const RANK = ['tested', 'ready', 'draft', 'backlog']

const blank = (): ComedySet => ({ id: uid(), title: 'Новое выступление', duration: 5, topic: '', audience: 'openmic', items: [], createdAt: new Date().toISOString() })

export function SetBuilder() {
  const { sets, jokes, saveSet, deleteSet, settings, toast, log, runSetInHall } = useStore()
  const [draft, setDraft] = useState<ComedySet>(() => sets[0] ?? blank())
  const [q, setQ] = useState('')
  const [drag, setDrag] = useState<number | null>(null)
  const [advice, setAdvice] = useState<(SetAdvice & { src: 'llm' | 'demo'; err?: string }) | null>(null)
  const [loading, setLoading] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [pickOpen, setPickOpen] = useState(false)

  const isSaved = sets.some((s) => s.id === draft.id)
  const dirty = JSON.stringify(sets.find((s) => s.id === draft.id)) !== JSON.stringify(draft)
  const jokeOf = (id: string) => jokes.find((j) => j.id === id)
  const secOf = (id: string) => {
    const j = jokeOf(id)
    return j ? stageSeconds(j.text) + PAUSE : 0
  }
  const total = draft.items.reduce((s, i) => s + secOf(i.jokeId), 0)
  const target = draft.duration * 60
  const pct = Math.min(100, (total / target) * 100)
  const over = total > target
  const timeTone = total > target * 1.15 ? '#ff0032' : over ? '#b16c19' : total >= target * 0.75 ? '#008f2f' : '#6d7782'
  const timeNote =
    total === 0
      ? 'Добавьте шутки, и здесь появится время'
      : over
        ? `Перебор на ${fmtSec(total - target)}${total > target * 1.15 ? '. Сократите подводки или уберите шутку' : ''}`
        : total >= target * 0.75
          ? 'Укладываетесь в слот'
          : `Не хватает около ${fmtSec(target - total)}`

  const open = (s: ComedySet) => {
    setDraft(s)
    setAdvice(null)
  }
  const create = () => open(blank())

  // элементы всегда храним в порядке показа: вступление, основная часть, финал
  const norm = (arr: ComedySet['items']) =>
    arr.map((it, i) => ({ it, i })).sort((a, b) => SEC_ORDER.indexOf(a.it.section) - SEC_ORDER.indexOf(b.it.section) || a.i - b.i).map((x) => x.it)
  const set = (p: Partial<ComedySet>) => setDraft((d) => ({ ...d, ...p, items: norm(p.items ?? d.items) }))
  const items = draft.items

  const move = (from: number, to: number, section?: SetSection) => {
    const arr = [...items]
    const [it] = arr.splice(from, 1)
    const idx = to > from ? to - 1 : to
    arr.splice(Math.max(0, Math.min(arr.length, idx)), 0, section ? { ...it, section } : it)
    set({ items: arr })
  }
  const shift = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const arr = [...items]
    arr[i] = { ...items[j], section: items[i].section }
    arr[j] = { ...items[i], section: items[j].section }
    set({ items: arr })
  }
  const add = (jokeId: string) => set({ items: [...items, { jokeId, section: items.length === 0 ? 'opening' : 'main' }] })
  const remove = (i: number) => set({ items: items.filter((_, n) => n !== i) })

  const ordered = useMemo(() => items.map((it, idx) => ({ ...it, idx })), [items])

  const save = () => {
    saveSet(draft)
    toast('Выступление сохранено')
    log('set', `Сохранили выступление «${draft.title}»`)
  }

  const drop = () => {
    const removed = draft
    deleteSet(draft.id)
    const next = sets.find((s) => s.id !== draft.id)
    next ? open(next) : create()
    toast('Выступление удалено', 'info', { label: 'Вернуть', run: () => (saveSet(removed), open(removed)) })
  }

  const ask = async () => {
    setLoading(true)
    setAdvice(null)
    const r = await adviseSet(settings, draft, jokes)
    setAdvice({ ...r.data, src: r.source, err: r.error })
    setLoading(false)
  }
  const apply = () => {
    if (!advice) return
    set({ items: advice.order.map((id) => ({ jokeId: id, section: advice.sections[id] ?? 'main' })) })
    toast('Порядок применён')
  }

  const available = jokes
    .filter((j) => !items.some((i) => i.jokeId === j.id))
    .filter((j) => !q || (j.title + j.text).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => RANK.indexOf(a.status) - RANK.indexOf(b.status))

  const setlist = ordered.map((it, n) => `${n + 1}. ${jokeOf(it.jokeId)?.title ?? ''}`).join('\n')
  const tabs = [...sets, ...(isSaved ? [] : [draft])]

  return (
    <div>
      <PageTitle
        title="Выступления"
        subtitle="Соберите сет из библиотеки и проверьте, укладываетесь ли в слот."
        actions={
          <Button variant="tinted" onClick={create} icon={<Plus className="size-4" />}>
            Новое
          </Button>
        }
      />

      {tabs.length > 1 && (
        <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
          {tabs.map((s) => {
            const active = s.id === draft.id
            const shown = active ? draft : s
            return (
              <button
                key={s.id}
                onClick={() => open(sets.find((x) => x.id === s.id) ?? s)}
                className={cx('shrink-0 rounded-[10px] px-3.5 py-2 text-left transition-colors cursor-pointer', active ? 'bg-ink text-white' : 'bg-white hover:bg-fill-2')}
              >
                <div className="text-[14px] font-medium">{shown.title}</div>
                <div className={cx('text-[13px]', active ? 'text-white/60' : 'text-muted')}>
                  {shown.duration} мин · {plural(shown.items.length, ['шутка', 'шутки', 'шуток'])}{!sets.some((x) => x.id === s.id) && ' · не сохранён'}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Хронометр: главная цифра экрана */}
      <Section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="tabular font-title text-[40px] font-bold leading-none" style={{ color: total ? timeTone : undefined }}>
              {fmtClock(total)}
            </div>
            <div className="mt-1.5 text-[15px] text-muted">из {draft.duration}:00 · {timeNote}</div>
          </div>
          <Segmented options={DURATIONS} value={String(draft.duration)} onChange={(v) => set({ duration: +v })} />
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-fill">
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: timeTone }} />
        </div>
        <p className="mt-2 text-[13px] text-muted">Считаем по темпу речи со сцены и добавляем {PAUSE} секунд на смех и связку после каждой шутки.</p>
      </Section>

      <Section title="Программа" aside={<span className="tabular text-[13px] text-muted">{plural(items.length, ['шутка', 'шутки', 'шуток'])}</span>} flush>
        {SEC_ORDER.map((sec) => {
          const rows = ordered.filter((o) => o.section === sec)
          return (
            <div
              key={sec}
              className="border-b border-line last:border-b-0"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (drag === null) return
                const last = rows[rows.length - 1]
                move(drag, last ? last.idx + 1 : items.length, sec)
                setDrag(null)
              }}
            >
              <div className="flex items-baseline justify-between px-4 pb-1 pt-3 text-[13px]">
                <span className="font-medium text-ink-2">{SECTIONS[sec]}</span>
                <span className="tabular text-muted">{fmtSec(rows.reduce((s, r) => s + secOf(r.jokeId), 0))}</span>
              </div>
              {rows.length === 0 && <div className="px-4 pb-3 text-[14px] text-faint">Пусто. Перетащите сюда шутку.</div>}
              {rows.map((r) => {
                const j = jokeOf(r.jokeId)
                if (!j) return null
                return (
                  <div
                    key={r.jokeId}
                    draggable
                    onDragStart={() => setDrag(r.idx)}
                    onDragEnd={() => setDrag(null)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.stopPropagation()
                      if (drag !== null && drag !== r.idx) move(drag, r.idx, sec)
                      setDrag(null)
                    }}
                    className={cx('flex items-center gap-2 py-2 pl-2 pr-2 transition-opacity sm:pl-3', drag === r.idx && 'opacity-40')}
                  >
                    <GripVertical className="hidden size-4 shrink-0 cursor-grab text-faint sm:block" aria-hidden />
                    <span className="tabular w-6 shrink-0 text-center text-[14px] text-muted">{r.idx + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px]">{j.title}</div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={j.status} />
                        <span className="tabular text-[13px] text-faint">{fmtSec(secOf(j.id))}</span>
                      </div>
                    </div>
                    <select
                      value={r.section}
                      onChange={(e) => set({ items: items.map((it, i) => (i === r.idx ? { ...it, section: e.target.value as SetSection } : it)) })}
                      className="hidden cursor-pointer rounded-[8px] bg-fill px-2 py-1 text-[13px] outline-none md:block"
                      aria-label="Часть выступления"
                    >
                      {SEC_ORDER.map((s) => (
                        <option key={s} value={s}>
                          {SECTIONS[s]}
                        </option>
                      ))}
                    </select>
                    <div className="flex shrink-0 text-muted">
                      <button onClick={() => shift(r.idx, -1)} className="grid size-8 place-items-center rounded-full hover:bg-fill hover:text-ink cursor-pointer" aria-label="Выше">
                        <ArrowUp className="size-4" />
                      </button>
                      <button onClick={() => shift(r.idx, 1)} className="grid size-8 place-items-center rounded-full hover:bg-fill hover:text-ink cursor-pointer" aria-label="Ниже">
                        <ArrowDown className="size-4" />
                      </button>
                      <button onClick={() => remove(r.idx)} className="grid size-8 place-items-center rounded-full hover:bg-fill hover:text-brand cursor-pointer" aria-label="Убрать из сета">
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
        <button onClick={() => setPickOpen(true)} className="flex w-full items-center gap-2 border-t border-line px-4 py-3 text-[15px] font-medium text-brand hover:bg-fill/60 cursor-pointer rounded-b-[14px]">
          <Plus className="size-4" /> Добавить шутку
        </button>
      </Section>

      <div className="mb-8 flex flex-wrap gap-2">
        {dirty ? <Button onClick={save}>Сохранить</Button> : <span className="self-center px-2 text-[13px] text-muted">Сохранено</span>}
        <Button variant="tinted" onClick={ask} disabled={!items.length || loading}>
          Подсказать порядок
        </Button>
        <Button
          variant="tinted"
          disabled={!items.length}
          onClick={() => {
            if (dirty) saveSet(draft)
            runSetInHall(draft.id)
          }}
        >
          Прогнать в зале
        </Button>
        <Button variant="tinted" onClick={() => setListOpen(true)} disabled={!items.length}>
          Сет-лист
        </Button>
      </div>

      {loading && <Thinking text="Выстраиваю порядок" />}
      {advice && !loading && (
        <Section
          title="Как выстроить сет"
          aside={<SourceNote source={advice.src} error={advice.err} />}
          footer="LPM: смехов в минуту. В клубе хорошим считается от четырёх."
          className="fade-in"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="tabular font-title text-[32px] font-bold leading-none">{advice.lpm}</div>
              <div className="mt-1 text-[13px] text-muted">прогноз LPM</div>
            </div>
            <Button size="sm" onClick={apply}>
              Применить порядок
            </Button>
          </div>
          <h3 className="mt-5 text-[13px] text-muted">Последовательность</h3>
          <ul className="mt-2 space-y-2 text-[15px] leading-snug">
            {advice.comments.map((c) => (
              <li key={c} className="flex gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
                {c}
              </li>
            ))}
          </ul>
          {advice.callbacks.length > 0 && (
            <>
              <h3 className="mt-5 text-[13px] text-muted">Коллбэки</h3>
              <ul className="mt-2 space-y-2 text-[15px] leading-snug">
                {advice.callbacks.map((c) => (
                  <li key={c} className="flex gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                    {c}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      )}

      <Section title="Детали">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Название">
            <input value={draft.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Зал">
            <Select value={draft.audience} onChange={(e) => set({ audience: e.target.value as Audience })}>
              {Object.entries(AUDIENCES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Тематика">
            <input value={draft.topic} onChange={(e) => set({ topic: e.target.value })} placeholder="Например, работа и IT" className={inputCls} />
          </Field>
        </div>
        {isSaved && (
          <Button variant="danger" size="sm" className="-ml-3 mt-4" onClick={drop}>
            Удалить выступление
          </Button>
        )}
      </Section>

      <Sheet open={pickOpen} onClose={() => setPickOpen(false)} title="Добавить шутку">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск" className={cx(inputCls, 'bg-fill-2 pl-9')} autoFocus />
        </div>
        <div className="group-box hairline mt-3">
          {available.map((j) => (
            <button key={j.id} onClick={() => add(j.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-fill/60 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px]">{j.title}</div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={j.status} />
                  <span className="tabular text-[13px] text-faint">{fmtSec(stageSeconds(j.text))}</span>
                </div>
              </div>
              <Plus className="size-5 shrink-0 text-brand" />
            </button>
          ))}
          {available.length === 0 && <div className="px-4 py-6 text-center text-[15px] text-muted">{q ? 'Ничего не нашлось' : 'Все шутки уже в сете'}</div>}
        </div>
      </Sheet>

      <Sheet open={listOpen} onClose={() => setListOpen(false)} title="Сет-лист для сцены">
        <p className="mb-4 text-[15px] text-muted">Крупно, чтобы видеть с пола у микрофона.</p>
        <div className="rounded-[14px] bg-ink p-6 text-white">
          <div className="mb-3 text-[13px] text-white/50">
            {draft.title}, {draft.duration} мин
          </div>
          {ordered.map((it, n) => (
            <div key={it.jokeId} className="font-title text-[22px] font-bold leading-relaxed">
              <span className="tabular text-brand">{n + 1}.</span> {jokeOf(it.jokeId)?.title}
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" onClick={async () => toast((await copy(setlist)) ? 'Сет-лист скопирован' : 'Не удалось скопировать', 'info')}>
            Скопировать
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Печать
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
