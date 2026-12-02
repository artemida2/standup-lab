import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Copy,
  GripVertical,
  ListOrdered,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { useStore, uid } from '../store/store'
import { adviseSet } from '../ai/engine'
import { AUDIENCES, SECTIONS } from '../config'
import type { Audience, ComedySet, SetAdvice, SetSection } from '../types'
import { Button, Card, Chips, Label, Modal, PageHeader, SourceNote, StatusBadge, Thinking, copy, cx, fmtSec, inputCls } from '../components/ui'
import { stageSeconds } from '../ai/text'

const SEC_ORDER: SetSection[] = ['opening', 'main', 'closing']
const PAUSE = 10 // секунд на реакцию зала и связку после шутки

const blank = (): ComedySet => ({ id: uid(), title: 'Новое выступление', duration: 5, topic: '', audience: 'openmic', items: [], createdAt: new Date().toISOString() })

export function SetBuilder() {
  const { sets, jokes, saveSet, deleteSet, settings, toast, log } = useStore()
  const [activeId, setActiveId] = useState(sets[0]?.id)
  const [draft, setDraft] = useState<ComedySet>(() => sets[0] ?? blank())
  const [q, setQ] = useState('')
  const [drag, setDrag] = useState<number | null>(null)
  const [advice, setAdvice] = useState<(SetAdvice & { src: 'llm' | 'demo'; err?: string }) | null>(null)
  const [loading, setLoading] = useState(false)
  const [sheet, setSheet] = useState(false)

  const dirty = JSON.stringify(sets.find((s) => s.id === draft.id)) !== JSON.stringify(draft)
  const jokeOf = (id: string) => jokes.find((j) => j.id === id)
  const secOf = (id: string) => {
    const j = jokeOf(id)
    return j ? stageSeconds(j.text) + PAUSE : 0
  }
  const total = draft.items.reduce((s, i) => s + secOf(i.jokeId), 0)
  const target = draft.duration * 60
  const pct = Math.min(100, (total / target) * 100)

  const open = (s: ComedySet) => {
    setActiveId(s.id)
    setDraft(s)
    setAdvice(null)
  }
  const create = () => {
    const s = blank()
    setActiveId(s.id)
    setDraft(s)
    setAdvice(null)
  }
  // элементы всегда храним в порядке показа: вступление → основная часть → финал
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
    // меняемся местами; через границу секции шутка принимает секцию соседа
    const arr = [...items]
    arr[i] = { ...items[j], section: items[i].section }
    arr[j] = { ...items[i], section: items[j].section }
    set({ items: arr })
  }
  const add = (jokeId: string) => {
    set({ items: [...items, { jokeId, section: items.length === 0 ? 'opening' : 'main' }] })
  }
  const remove = (i: number) => set({ items: items.filter((_, n) => n !== i) })

  // упорядочиваем по секциям для отображения
  const ordered = useMemo(() => items.map((it, idx) => ({ ...it, idx })), [items])

  const save = () => {
    saveSet(draft)
    toast('Выступление сохранено')
    log('set', `Сохранили выступление «${draft.title}»`)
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
    .sort((a, b) => ['tested', 'ready', 'draft', 'idea'].indexOf(a.status) - ['tested', 'ready', 'draft', 'idea'].indexOf(b.status))

  const setlist = ordered.map((it, n) => `${n + 1}. ${jokeOf(it.jokeId)?.title ?? ''}`).join('\n')

  return (
    <div>
      <PageHeader
        icon={<ListOrdered className="size-6" />}
        title="Конструктор выступлений"
        subtitle="Соберите сет из библиотеки: порядок, хронометраж, вступление и финал. ИИ подскажет последовательность и коллбэки."
        actions={
          <Button variant="dark" onClick={create} icon={<Plus className="size-4" />}>
            Новое выступление
          </Button>
        }
      />

      {/* Список сетов */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {[...sets, ...(sets.some((s) => s.id === draft.id) ? [] : [draft])].map((s) => (
          <button
            key={s.id}
            onClick={() => open(sets.find((x) => x.id === s.id) ?? s)}
            className={cx(
              'shrink-0 rounded-xl border px-4 py-2.5 text-left transition cursor-pointer',
              activeId === s.id ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/30',
            )}
          >
            <div className="text-sm font-semibold">{s.id === draft.id ? draft.title : s.title}</div>
            <div className={cx('text-xs', activeId === s.id ? 'text-white/60' : 'text-muted')}>
              {s.duration} мин · {s.items.length} шуток {!sets.some((x) => x.id === s.id) && '· не сохранено'}
            </div>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* Параметры */}
          <Card className="p-5 sm:p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Название</Label>
                <input value={draft.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} />
              </div>
              <div>
                <Label>Тематика</Label>
                <input value={draft.topic} onChange={(e) => set({ topic: e.target.value })} placeholder="Например: работа и IT" className={inputCls} />
              </div>
              <div>
                <Label>Продолжительность</Label>
                <Chips options={[['3', '3 мин'], ['5', '5 мин'], ['10', '10 мин'], ['15', '15 мин']]} value={String(draft.duration)} onChange={(v) => set({ duration: +v })} size="sm" />
              </div>
              <div>
                <Label>Аудитория</Label>
                <select value={draft.audience} onChange={(e) => set({ audience: e.target.value as Audience })} className={cx(inputCls, 'cursor-pointer')}>
                  {Object.entries(AUDIENCES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Хронометраж */}
            <div className="mt-6 rounded-2xl bg-canvas p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">Хронометраж</span>
                <span className="text-sm">
                  <b className={cx('font-display text-lg', total > target * 1.15 ? 'text-brand' : total >= target * 0.75 ? 'text-ok' : 'text-warn')}>{fmtSec(total)}</b>
                  <span className="text-muted"> из {draft.duration}:00 мин</span>
                </span>
              </div>
              <div className="relative mt-3 h-3 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: total > target * 1.15 ? '#ff0032' : total >= target * 0.75 ? '#12b76a' : '#f79009' }} />
              </div>
              <div className="mt-1.5 text-xs text-muted">Темп подачи со сцены плюс ~{PAUSE} сек на смех и связку после каждой шутки</div>
            </div>
          </Card>

          {/* Программа */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold">Программа выступления</h3>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setSheet(true)} disabled={!items.length} icon={<ClipboardList className="size-3.5" />}>
                  Сет-лист
                </Button>
                <Button size="sm" variant="soft" onClick={ask} disabled={!items.length || loading} icon={<Sparkles className="size-3.5" />}>
                  Рекомендации ИИ
                </Button>
              </div>
            </div>

            {SEC_ORDER.map((sec) => {
              const rows = ordered.filter((o) => o.section === sec)
              return (
                <div
                  key={sec}
                  className="mb-4 last:mb-0"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (drag === null) return
                    const last = rows[rows.length - 1]
                    move(drag, last ? last.idx + 1 : items.length, sec)
                    setDrag(null)
                  }}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className={cx('size-2 rounded-full', sec === 'opening' ? 'bg-[#2e6bff]' : sec === 'main' ? 'bg-ink' : 'bg-brand')} />
                    <span className="text-xs font-bold uppercase tracking-wide text-muted">{SECTIONS[sec]}</span>
                    <span className="text-xs text-muted">· {fmtSec(rows.reduce((s, r) => s + secOf(r.jokeId), 0))}</span>
                  </div>
                  <div className="space-y-2">
                    {rows.map((r) => {
                      const j = jokeOf(r.jokeId)
                      if (!j) return null
                      const n = r.idx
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
                          className={cx('group flex items-center gap-3 rounded-xl border border-line bg-white p-3 transition hover:border-ink/20', drag === r.idx && 'opacity-40')}
                        >
                          <GripVertical className="size-4 shrink-0 cursor-grab text-muted" />
                          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-canvas text-xs font-bold">{n + 1}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-semibold">{j.title}</span>
                              <StatusBadge status={j.status} />
                            </div>
                            <div className="truncate text-xs text-muted">{j.text}</div>
                          </div>
                          <span className="hidden text-xs text-muted sm:block">{fmtSec(secOf(j.id))}</span>
                          <select
                            value={r.section}
                            onChange={(e) => set({ items: items.map((it, i) => (i === r.idx ? { ...it, section: e.target.value as SetSection } : it)) })}
                            className="hidden h-8 rounded-lg border border-line bg-white px-1.5 text-xs md:block cursor-pointer"
                            aria-label="Часть выступления"
                          >
                            {SEC_ORDER.map((s) => (
                              <option key={s} value={s}>
                                {SECTIONS[s]}
                              </option>
                            ))}
                          </select>
                          <div className="flex">
                            <button onClick={() => shift(r.idx, -1)} className="grid size-7 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink cursor-pointer" aria-label="Выше">
                              <ArrowUp className="size-3.5" />
                            </button>
                            <button onClick={() => shift(r.idx, 1)} className="grid size-7 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink cursor-pointer" aria-label="Ниже">
                              <ArrowDown className="size-3.5" />
                            </button>
                            <button onClick={() => remove(r.idx)} className="grid size-7 place-items-center rounded-md text-muted hover:bg-canvas hover:text-brand cursor-pointer" aria-label="Убрать">
                              <X className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                    {rows.length === 0 && <div className="rounded-xl border-2 border-dashed border-line px-4 py-4 text-center text-xs text-muted">Перетащите шутку сюда или добавьте из библиотеки</div>}
                  </div>
                </div>
              )
            })}

            <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
              <Button onClick={save} icon={<Save className="size-4" />}>
                {dirty ? 'Сохранить выступление' : 'Сохранено'}
              </Button>
              {sets.some((s) => s.id === draft.id) && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (!confirm('Удалить выступление?')) return
                    deleteSet(draft.id)
                    const next = sets.find((s) => s.id !== draft.id)
                    next ? open(next) : create()
                    toast('Выступление удалено', 'info')
                  }}
                  icon={<Trash2 className="size-4" />}
                >
                  Удалить
                </Button>
              )}
            </div>
          </Card>

          {loading && <Thinking text="Выстраиваю драматургию сета" />}
          {advice && !loading && (
            <Card className="overflow-hidden animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-ink px-6 py-4 text-white">
                <div className="flex items-center gap-2 font-display font-bold">
                  <Sparkles className="size-4 text-brand" /> Рекомендации ИИ
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-display text-2xl font-bold leading-none">{advice.lpm}</div>
                    <div className="text-[11px] text-white/60">прогноз LPM</div>
                  </div>
                  <Button size="sm" onClick={apply} icon={<Wand2 className="size-3.5" />}>
                    Применить порядок
                  </Button>
                </div>
              </div>
              <div className="grid gap-6 p-6 md:grid-cols-2">
                <div>
                  <Label>Последовательность</Label>
                  <ul className="space-y-2.5 text-sm">
                    {advice.comments.map((c) => (
                      <li key={c} className="flex gap-2">
                        <span className="text-brand">→</span>
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <Label>Коллбэки</Label>
                  <ul className="space-y-2.5 text-sm">
                    {advice.callbacks.map((c) => (
                      <li key={c} className="flex gap-2">
                        <span className="text-brand">↺</span>
                        {c}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 rounded-xl bg-canvas p-3 text-xs text-muted">
                    <b className="text-ink">LPM</b> — смехов в минуту. На клубном стендапе хорошим считается 4+.
                  </div>
                </div>
              </div>
              <div className="px-6 pb-4">
                <SourceNote source={advice.src} error={advice.err} />
              </div>
            </Card>
          )}
        </div>

        {/* Библиотека */}
        <Card className="h-fit p-5 xl:sticky xl:top-24">
          <h3 className="font-display text-base font-bold">Добавить из библиотеки</h3>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск" className={cx(inputCls, 'pl-9 py-2 text-sm')} />
          </div>
          <div className="mt-3 max-h-[520px] space-y-2 overflow-auto pr-1">
            {available.map((j) => (
              <div key={j.id} className="flex items-start gap-2 rounded-xl border border-line p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{j.title}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge status={j.status} />
                    <span className="text-xs text-muted">{fmtSec(stageSeconds(j.text))}</span>
                  </div>
                </div>
                <button onClick={() => add(j.id)} className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-white hover:bg-brand cursor-pointer" aria-label="Добавить в сет">
                  <Plus className="size-4" />
                </button>
              </div>
            ))}
            {available.length === 0 && <div className="py-6 text-center text-sm text-muted">Все шутки уже в сете</div>}
          </div>
        </Card>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title="Сет-лист для сцены">
        <p className="mb-4 text-sm text-muted">Крупно, чтобы видеть на полу у микрофона. Распечатайте или перепишите на руку.</p>
        <div className="rounded-2xl bg-ink p-6 text-white">
          <div className="mb-3 text-xs uppercase tracking-wide text-white/50">
            {draft.title} · {draft.duration} мин
          </div>
          {ordered.map((it, n) => (
            <div key={it.jokeId} className="font-display text-xl font-bold leading-relaxed">
              <span className="text-brand">{n + 1}.</span> {jokeOf(it.jokeId)?.title}
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" onClick={async () => toast((await copy(setlist)) ? 'Сет-лист скопирован' : 'Не удалось скопировать', 'info')} icon={<Copy className="size-4" />}>
            Скопировать
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            Печать
          </Button>
        </div>
      </Modal>
    </div>
  )
}
