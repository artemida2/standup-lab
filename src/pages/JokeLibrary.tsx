import { useMemo, useState } from 'react'
import { Columns3, Copy, History, LayoutList, Library, Pencil, Plus, Search, Stethoscope, Trash2, Mic } from 'lucide-react'
import { useStore } from '../store/store'
import { STATUSES, STYLES, TOPICS } from '../config'
import type { HumorStyle, Joke, JokeStatus, Topic } from '../types'
import { Button, Card, Chips, Empty, Label, Modal, PageHeader, Stars, StatusBadge, ago, cx, fmtSec, inputCls } from '../components/ui'
import { stageSeconds } from '../ai/text'

const ORDER: JokeStatus[] = ['idea', 'draft', 'ready', 'tested']
const COL_DOT: Record<JokeStatus, string> = { idea: '#98a2b3', draft: '#f79009', ready: '#2e6bff', tested: '#12b76a' }

export function JokeLibrary() {
  const { jokes, setStatus, updateJoke, deleteJoke, duplicateJoke, sendTo, toast } = useStore()
  const [q, setQ] = useState('')
  const [status, setStatusF] = useState<'all' | JokeStatus>('all')
  const [topic, setTopic] = useState<'all' | Topic>('all')
  const [sort, setSort] = useState<'new' | 'rating' | 'version'>('new')
  const [view, setView] = useState<'board' | 'list'>('board')
  const [edit, setEdit] = useState<Joke | 'new' | null>(null)
  const [history, setHistory] = useState<Joke | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<JokeStatus | null>(null)

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return jokes
      .filter((j) => (status === 'all' || j.status === status) && (topic === 'all' || j.topic === topic))
      .filter((j) => !s || j.title.toLowerCase().includes(s) || j.text.toLowerCase().includes(s))
      .sort((a, b) => (sort === 'rating' ? b.rating - a.rating : sort === 'version' ? b.version - a.version : b.updatedAt.localeCompare(a.updatedAt)))
  }, [jokes, q, status, topic, sort])

  const counts = ORDER.reduce((acc, s) => ({ ...acc, [s]: jokes.filter((j) => j.status === s).length }), {} as Record<JokeStatus, number>)

  const remove = (j: Joke) => {
    if (confirm(`Удалить шутку «${j.title}»?`)) {
      deleteJoke(j.id)
      toast('Шутка удалена', 'info')
    }
  }

  const actions = (j: Joke) => (
    <div className="flex items-center gap-0.5">
      <IconBtn label="Доктору шуток" onClick={() => sendTo('doctor', j.text)}>
        <Stethoscope className="size-4" />
      </IconBtn>
      <IconBtn label="Редактировать" onClick={() => setEdit(j)}>
        <Pencil className="size-4" />
      </IconBtn>
      <IconBtn label="Дублировать" onClick={() => (duplicateJoke(j.id), toast('Копия создана'))}>
        <Copy className="size-4" />
      </IconBtn>
      <IconBtn label="История версий" onClick={() => setHistory(j)}>
        <History className="size-4" />
      </IconBtn>
      <IconBtn label="Удалить" onClick={() => remove(j)} danger>
        <Trash2 className="size-4" />
      </IconBtn>
    </div>
  )

  return (
    <div>
      <PageHeader
        icon={<Library className="size-6" />}
        title="Библиотека шуток"
        subtitle="Весь материал в одном месте: версии, статусы и оценки. Перетаскивайте карточки между колонками, когда шутка растёт."
        actions={
          <Button onClick={() => setEdit('new')} icon={<Plus className="size-4" />}>
            Новая шутка
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию и тексту" className={cx(inputCls, 'pl-10')} />
          </div>
          <select value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'all')} className={cx(inputCls, 'lg:w-52 cursor-pointer')}>
            <option value="all">Все темы</option>
            {Object.entries(TOPICS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={cx(inputCls, 'lg:w-48 cursor-pointer')}>
            <option value="new">Сначала новые</option>
            <option value="rating">По оценке</option>
            <option value="version">По числу версий</option>
          </select>
          <div className="flex rounded-xl border border-line p-1">
            {(['board', 'list'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cx('flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium cursor-pointer', view === v ? 'bg-ink text-white' : 'text-muted hover:text-ink')}
              >
                {v === 'board' ? <Columns3 className="size-4" /> : <LayoutList className="size-4" />}
                {v === 'board' ? 'Доска' : 'Список'}
              </button>
            ))}
          </div>
        </div>
        {view === 'list' && (
          <div className="mt-3">
            <Chips
              size="sm"
              options={[['all', `Все · ${jokes.length}`], ...ORDER.map((s) => [s, `${STATUSES[s]} · ${counts[s]}`] as [JokeStatus, string])]}
              value={status}
              onChange={setStatusF}
            />
          </div>
        )}
      </Card>

      {view === 'board' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {ORDER.map((s) => {
            const col = filtered.filter((j) => j.status === s)
            return (
              <div
                key={s}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(s)
                }}
                onDragLeave={() => setOver(null)}
                onDrop={() => {
                  if (dragId) {
                    setStatus(dragId, s)
                    toast(`Статус: ${STATUSES[s]}`)
                  }
                  setDragId(null)
                  setOver(null)
                }}
                className={cx('rounded-2xl border-2 border-transparent bg-[#eceef1] p-2.5 transition', over === s && '!border-brand/40 bg-brand-soft')}
              >
                <div className="mb-2 flex items-center gap-2 px-2 py-1.5">
                  <span className="size-2.5 rounded-full" style={{ background: COL_DOT[s] }} />
                  <span className="text-sm font-bold">{STATUSES[s]}</span>
                  <span className="ml-auto text-xs font-semibold text-muted">{col.length}</span>
                </div>
                <div className="min-h-24 space-y-2.5">
                  {col.map((j) => (
                    <div
                      key={j.id}
                      draggable
                      onDragStart={() => setDragId(j.id)}
                      onDragEnd={() => setDragId(null)}
                      className={cx('card group cursor-grab p-4 transition hover:shadow-md active:cursor-grabbing', dragId === j.id && 'opacity-40')}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button onClick={() => setEdit(j)} className="text-left text-[15px] font-semibold leading-snug hover:text-brand cursor-pointer">
                          {j.title}
                        </button>
                        <span className="shrink-0 rounded-md bg-canvas px-1.5 py-0.5 text-[11px] font-bold text-muted">v{j.version}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-3 text-sm text-muted">{j.text}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <Stars value={j.rating} onChange={(r) => updateJoke(j.id, { rating: r })} />
                        <span className="text-[11px] text-muted">{TOPICS[j.topic]}</span>
                      </div>
                      {j.stageRuns ? (
                        <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-[#067647]">
                          <Mic className="size-3" /> {j.stageRuns} выступлений
                        </div>
                      ) : null}
                      <div className="mt-2 flex items-center justify-between border-t border-line pt-2 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100">
                        {actions(j)}
                      </div>
                    </div>
                  ))}
                  {col.length === 0 && <div className="grid h-24 place-items-center rounded-xl border-2 border-dashed border-[#d5d9df] text-xs text-muted">Перетащите сюда</div>}
                </div>
              </div>
            )
          })}
        </div>
      ) : filtered.length === 0 ? (
        <Empty icon={<Search className="size-5" />} title="Ничего не найдено" text="Попробуйте изменить поиск или фильтры." />
      ) : (
        <Card className="divide-y divide-line">
          {filtered.map((j) => (
            <div key={j.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => setEdit(j)} className="font-semibold hover:text-brand cursor-pointer">
                    {j.title}
                  </button>
                  <StatusBadge status={j.status} />
                  <span className="text-xs text-muted">
                    v{j.version} · {TOPICS[j.topic]} · {STYLES[j.style]} · {new Date(j.createdAt).toLocaleDateString('ru-RU')} · ~{fmtSec(stageSeconds(j.text))}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink/75">{j.text}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Stars value={j.rating} onChange={(r) => updateJoke(j.id, { rating: r })} />
                <select
                  value={j.status}
                  onChange={(e) => {
                    setStatus(j.id, e.target.value as JokeStatus)
                    toast(`Статус: ${STATUSES[e.target.value as JokeStatus]}`)
                  }}
                  className="h-8 rounded-lg border border-line bg-white px-2 text-sm cursor-pointer"
                >
                  {ORDER.map((s) => (
                    <option key={s} value={s}>
                      {STATUSES[s]}
                    </option>
                  ))}
                </select>
                {actions(j)}
              </div>
            </div>
          ))}
        </Card>
      )}

      {edit && <JokeEditor joke={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}

      <Modal open={!!history} onClose={() => setHistory(null)} title={`История версий: ${history?.title ?? ''}`}>
        <div className="space-y-3">
          {[...(history?.history ?? [])].reverse().map((v) => (
            <div key={v.version} className="rounded-xl border border-line p-4">
              <div className="mb-1 flex items-center justify-between text-xs text-muted">
                <span className="font-bold text-ink">Версия {v.version}</span>
                <span>
                  {v.note && `${v.note} · `}
                  {ago(v.date)}
                </span>
              </div>
              <p className="text-sm">{v.text}</p>
              {history && v.text !== history.text && (
                <button
                  className="mt-2 text-xs font-semibold text-brand hover:underline cursor-pointer"
                  onClick={() => {
                    updateJoke(history.id, { text: v.text }, `Возврат к версии ${v.version}`)
                    setHistory(null)
                    toast(`Восстановлена версия ${v.version}`)
                  }}
                >
                  Вернуть эту версию
                </button>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}

function IconBtn({ children, label, onClick, danger }: { children: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cx('grid size-8 place-items-center rounded-lg text-muted transition hover:bg-canvas cursor-pointer', danger ? 'hover:text-brand' : 'hover:text-ink')}
    >
      {children}
    </button>
  )
}

export function JokeEditor({ joke, onClose }: { joke: Joke | null; onClose: () => void }) {
  const { addJoke, updateJoke, toast } = useStore()
  const [title, setTitle] = useState(joke?.title ?? '')
  const [text, setText] = useState(joke?.text ?? '')
  const [topic, setTopic] = useState<Topic>(joke?.topic ?? 'free')
  const [style, setStyle] = useState<HumorStyle>(joke?.style ?? 'observe')
  const [status, setStatus] = useState<JokeStatus>(joke?.status ?? 'draft')
  const [rating, setRating] = useState(joke?.rating ?? 3)

  const save = () => {
    if (!text.trim()) return toast('Добавьте текст шутки', 'error')
    if (joke) {
      updateJoke(joke.id, { title: title || joke.title, text, topic, style, status, rating }, 'Ручная правка')
      toast(text !== joke.text ? `Сохранена версия ${joke.version + 1}` : 'Изменения сохранены')
    } else {
      addJoke({ title, text, topic, style, status, rating })
      toast('Шутка добавлена')
    }
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={joke ? 'Редактирование шутки' : 'Новая шутка'} wide>
      <div className="space-y-4">
        <div>
          <Label>Название</Label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Коротко, чтобы узнать в сет-листе" className={inputCls} />
        </div>
        <div>
          <Label>Текст</Label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={cx(inputCls, 'resize-y leading-relaxed')} />
          {joke && text !== joke.text && <div className="mt-1 text-xs text-brand">Текст изменён, будет создана версия {joke.version + 1}</div>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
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
            <Label>Стиль</Label>
            <select value={style} onChange={(e) => setStyle(e.target.value as HumorStyle)} className={cx(inputCls, 'cursor-pointer')}>
              {Object.entries(STYLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <Label>Статус</Label>
          <Chips options={STATUSES} value={status} onChange={setStatus} size="sm" />
        </div>
        <div>
          <Label>Личная оценка</Label>
          <Stars value={rating} onChange={setRating} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={save}>{joke ? 'Сохранить' : 'Добавить в библиотеку'}</Button>
        </div>
      </div>
    </Modal>
  )
}
