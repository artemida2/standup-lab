import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { useStore } from '../store/store'
import { STATUSES, STATUS_HINT, STYLES, TOPICS } from '../config'
import type { HumorStyle, Joke, JokeStatus, Topic } from '../types'
import { Button, Empty, Field, PageTitle, Rating, Segmented, Select, Sheet, StatusBadge, STATUS_COLOR, ago, cx, fmtSec, inputCls } from '../components/ui'
import { stageSeconds } from '../ai/text'

const ORDER: JokeStatus[] = ['backlog', 'draft', 'ready', 'tested']
type View = 'board' | 'list'

export function JokeLibrary() {
  const { jokes, setStatus, toast } = useStore()
  const [q, setQ] = useState('')
  const [status, setStatusF] = useState<'all' | JokeStatus>('all')
  const [topic, setTopic] = useState<'all' | Topic>('all')
  const [sort, setSort] = useState<'new' | 'rating' | 'version'>('new')
  const [view, setView] = useState<View>('board')
  const [edit, setEdit] = useState<Joke | 'new' | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<JokeStatus | null>(null)

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return jokes
      .filter((j) => (view === 'board' || status === 'all' || j.status === status) && (topic === 'all' || j.topic === topic))
      .filter((j) => !s || j.title.toLowerCase().includes(s) || j.text.toLowerCase().includes(s))
      .sort((a, b) => (sort === 'rating' ? b.rating - a.rating : sort === 'version' ? b.version - a.version : b.updatedAt.localeCompare(a.updatedAt)))
  }, [jokes, q, status, topic, sort, view])

  const counts = ORDER.reduce((acc, s) => ({ ...acc, [s]: jokes.filter((j) => j.status === s).length }), {} as Record<JokeStatus, number>)
  const current = edit && edit !== 'new' ? (jokes.find((j) => j.id === edit.id) ?? null) : null

  return (
    <div>
      <PageTitle
        title="Библиотека"
        subtitle={`${jokes.length} шуток. Путь шутки: бэклог → в работе → готова → проверена на сцене. Перетаскивайте карточки между колонками.`}
        actions={
          <Button onClick={() => setEdit('new')} icon={<Plus className="size-4" />}>
            Шутка
          </Button>
        }
      />

      <div className="mb-6 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию и тексту" className={cx(inputCls, 'bg-fill-2 pl-9')} aria-label="Поиск" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<View>
            options={[
              ['board', 'Доска'],
              ['list', 'Список'],
            ]}
            value={view}
            onChange={setView}
          />
          <select value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'all')} aria-label="Тема" className="h-9 cursor-pointer rounded-[9px] bg-fill-2 px-3 text-[13px] font-medium outline-none">
            <option value="all">Все темы</option>
            {Object.entries(TOPICS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Сортировка" className="h-9 cursor-pointer rounded-[9px] bg-fill-2 px-3 text-[13px] font-medium outline-none">
            <option value="new">Сначала новые</option>
            <option value="rating">По оценке</option>
            <option value="version">По числу версий</option>
          </select>
        </div>
        {view === 'list' && (
          <Segmented<'all' | JokeStatus>
            options={[['all', 'Все'], ...ORDER.map((s) => [s, `${STATUSES[s]} ${counts[s]}`] as [JokeStatus, string])]}
            value={status}
            onChange={setStatusF}
            className="flex w-full overflow-x-auto"
          />
        )}
      </div>

      {view === 'board' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                className={cx('rounded-[14px] p-1.5 transition-colors', over === s ? 'bg-brand-tint' : 'bg-fill-2/70')}
              >
                <div className="flex items-center gap-2 px-2.5 py-2 text-[13px]" title={STATUS_HINT[s]}>
                  <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />
                  <span className="font-medium">{STATUSES[s]}</span>
                  <span className="tabular ml-auto text-muted">{col.length}</span>
                </div>
                <div className="min-h-20 space-y-1.5">
                  {col.map((j) => (
                    <div
                      key={j.id}
                      draggable
                      onDragStart={() => setDragId(j.id)}
                      onDragEnd={() => setDragId(null)}
                      className={cx('group rounded-[10px] bg-white transition-shadow hover:shadow-[0_1px_4px_rgba(29,32,35,.1)]', dragId === j.id && 'opacity-40')}
                    >
                      <button onClick={() => setEdit(j)} className="block w-full cursor-pointer p-3 pb-2 text-left">
                        <div className="text-[15px] font-medium leading-snug">{j.title}</div>
                        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{j.text}</p>
                        <div className="mt-2.5 flex items-center justify-between text-[13px] text-faint">
                          <Rating value={j.rating} />
                          <span>
                            {j.stageRuns ? `${j.stageRuns} на сцене · ` : ''}в. {j.version}
                          </span>
                        </div>
                      </button>
                      <CardActions text={j.text} />
                    </div>
                  ))}
                  {col.length === 0 && <div className="grid h-20 place-items-center text-[13px] text-faint">Перетащите сюда</div>}
                </div>
              </div>
            )
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div className="group-box">
          <Empty title="Ничего не найдено" text="Попробуйте изменить поиск или фильтры." />
        </div>
      ) : (
        <div className="group-box hairline">
          {filtered.map((j) => (
            <div key={j.id} className="first:rounded-t-[14px] last:rounded-b-[14px] hover:bg-fill/40">
            <button onClick={() => setEdit(j)} className="block w-full px-4 pb-1 pt-3 text-left cursor-pointer">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[15px] font-medium">{j.title}</span>
                <Rating value={j.rating} />
              </div>
              <p className="mt-0.5 line-clamp-2 text-[14px] leading-snug text-ink-2">{j.text}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                <StatusBadge status={j.status} />
                <span>· {TOPICS[j.topic]}</span>
                <span>· {fmtSec(stageSeconds(j.text))}</span>
                <span>· {ago(j.updatedAt)}</span>
              </div>
            </button>
            <div className="px-1 pb-1.5">
              <CardActions text={j.text} />
            </div>
            </div>
          ))}
        </div>
      )}

      {edit && <JokeEditor key={edit === 'new' ? 'new' : edit.id} joke={edit === 'new' ? null : current} onClose={() => setEdit(null)} />}
    </div>
  )
}

export function JokeEditor({ joke, onClose }: { joke: Joke | null; onClose: () => void }) {
  const { addJoke, updateJoke, deleteJoke, duplicateJoke, restoreJoke, sendTo, toast } = useStore()
  const [title, setTitle] = useState(joke?.title ?? '')
  const [text, setText] = useState(joke?.text ?? '')
  const [topic, setTopic] = useState<Topic>(joke?.topic ?? 'free')
  const [style, setStyle] = useState<HumorStyle>(joke?.style ?? 'observe')
  const [status, setStatus] = useState<JokeStatus>(joke?.status ?? 'draft')
  const [rating, setRating] = useState(joke?.rating ?? 3)
  const [showHistory, setShowHistory] = useState(false)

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

  const remove = () => {
    if (!joke) return
    deleteJoke(joke.id)
    onClose()
    toast('Шутка удалена', 'info', { label: 'Вернуть', run: () => restoreJoke(joke) })
  }

  return (
    <Sheet open onClose={onClose} title={joke ? joke.title : 'Новая шутка'} wide>
      <div className="space-y-4">
        <Field label="Название">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Коротко, чтобы узнать в сет-листе" className={cx(inputCls, 'bg-white')} />
        </Field>
        <Field label="Текст">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={cx(inputCls, 'resize-y bg-white text-[16px] leading-relaxed')} />
        </Field>
        {joke && text !== joke.text && <p className="-mt-2 text-[13px] text-brand">Текст изменён, сохранится как версия {joke.version + 1}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Тема">
            <Select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className="[&_select]:bg-white">
              {Object.entries(TOPICS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Стиль">
            <Select value={style} onChange={(e) => setStyle(e.target.value as HumorStyle)} className="[&_select]:bg-white">
              {Object.entries(STYLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] text-muted">Статус</span>
          <Segmented options={ORDER.map((s) => [s, STATUSES[s]] as [JokeStatus, string])} value={status} onChange={setStatus} className="flex w-full" />
          <p className="mt-1.5 px-1 text-[13px] leading-snug text-muted">{STATUS_HINT[status]}</p>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-muted">Личная оценка</span>
          <Rating value={rating} onChange={setRating} />
        </div>

        {joke && (
          <div className="group-box hairline">
            <ActionRow onClick={() => (onClose(), sendTo('doctor', text))}>В Доктор шуток</ActionRow>
            <ActionRow onClick={() => (onClose(), sendTo('hall', text))}>В Симулятор зала</ActionRow>
            <ActionRow onClick={() => setShowHistory((v) => !v)}>
              {showHistory ? 'Скрыть историю' : `История версий · ${joke.history.length}`}
            </ActionRow>
            {showHistory &&
              [...joke.history].reverse().map((v) => (
                <div key={v.version} className="px-4 py-3">
                  <div className="flex justify-between text-[13px] text-muted">
                    <span className="font-medium text-ink">Версия {v.version}</span>
                    <span>
                      {v.note && `${v.note} · `}
                      {ago(v.date)}
                    </span>
                  </div>
                  <p className="mt-1 text-[14px] leading-snug">{v.text}</p>
                  {v.text !== joke.text && (
                    <button
                      className="mt-1 text-[14px] font-medium text-brand hover:underline cursor-pointer"
                      onClick={() => {
                        updateJoke(joke.id, { text: v.text }, `Возврат к версии ${v.version}`)
                        onClose()
                        toast(`Восстановлена версия ${v.version}`)
                      }}
                    >
                      Вернуть эту версию
                    </button>
                  )}
                </div>
              ))}
            <ActionRow onClick={() => (duplicateJoke(joke.id), onClose(), toast('Копия создана'))}>Дублировать</ActionRow>
            <ActionRow onClick={remove} danger>
              Удалить
            </ActionRow>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={save}>{joke ? 'Сохранить' : 'Добавить'}</Button>
        </div>
      </div>
    </Sheet>
  )
}

function CardActions({ text }: { text: string }) {
  const { sendTo } = useStore()
  return (
    <div className="flex flex-wrap gap-x-1 px-1.5 pb-1.5">
      <button onClick={() => sendTo('doctor', text)} className="rounded-[8px] px-2 py-1 text-[13px] font-medium text-brand hover:bg-brand-tint cursor-pointer">
        Доктор шуток
      </button>
      <button onClick={() => sendTo('hall', text)} className="rounded-[8px] px-2 py-1 text-[13px] font-medium text-brand hover:bg-brand-tint cursor-pointer">
        Симулятор зала
      </button>
    </div>
  )
}

function ActionRow({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cx('block w-full px-4 py-3 text-left text-[15px] transition-colors hover:bg-fill/60 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]', danger ? 'text-brand' : 'text-ink')}>
      {children}
    </button>
  )
}
