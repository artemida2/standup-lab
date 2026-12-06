import { useState } from 'react'
import { Check, Download, Heart, MessageCircle } from 'lucide-react'
import { useStore } from '../store/store'
import type { CommunityTab } from '../store/store'
import { POINTS, POINTS_RULE, PRIZE, useRating } from '../store/rating'
import { analyzeJoke } from '../ai/engine'
import { COMMUNITY, PROFILE, TOPICS } from '../config'
import { ME, tips } from '../data/seed'
import type { EventKind, Post, Topic } from '../types'
import { Button, Field, PageTitle, Section, Segmented, Select, Sheet, ago, cx, fmtDate, fmtTime, inputCls, plural } from '../components/ui'

export const EVENT_KIND: Record<EventKind, string> = {
  class: 'Занятие курса',
  openmic: 'Открытый микрофон',
  concert: 'Концерт',
}

const GLOSSARY = [
  ['Сетап', 'Подводка, которая создаёт у зала ожидание.'],
  ['Панч', 'Поворот, ломающий ожидание. Смех приходится на него.'],
  ['Тег', 'Добивка: ещё один панч на ту же тему сразу после основного.'],
  ['Коллбэк', 'Возврат к образу из прошлой шутки. Обычно ставят в финал.'],
  ['LPM', 'Laughs per minute, сколько раз в минуту смеётся зал.'],
  ['Бит', 'Короткая пауза перед панчем, чтобы зал успел догнать.'],
]

const START = [
  ['Напишите идею', 'Генератор идей даст заходы по теме или допишет панч к вашему сетапу.', 'ideas'],
  ['Разберите шутку', 'Доктор шуток покажет структуру и где проседает панч.', 'doctor'],
  ['Проверьте на зале', 'Симулятор покажет, где корпоративный зал может не понять.', 'hall'],
  ['Покажите гильдии', 'Опубликуйте шутку в ленте и попросите конкретный фидбек.', 'community'],
  ['Запишитесь на микрофон', 'Первый выход лучше делать с 2-3 проверенными шутками.', 'community'],
] as const

const AI_AUTHOR = 'Редактор STANDUP LAB'
const isAI = (a: string) => a.startsWith('ИИ') || a === AI_AUTHOR
const initials = (n: string) =>
  n
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)

export function Community() {
  const { posts, events, members, jokes, role, communityTab, openCommunity, go, addPost, toggleLike, addComment, toggleEvent, toggleAttendance, settings, toast, log } = useStore()
  const rating = useRating()
  const tab = communityTab === 'members' && role !== 'admin' ? 'feed' : communityTab
  const setTab = (t: CommunityTab) => openCommunity(t)
  const [sort, setSort] = useState<'new' | 'top'>('new')
  const [composer, setComposer] = useState(false)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [topic, setTopic] = useState<Topic>('work')
  const [ask, setAsk] = useState('')
  const [mark, setMark] = useState<string>('')

  const myReviews = posts.reduce((s, p) => s + p.comments.filter((c) => c.author === PROFILE.name).length, 0)

  const publish = () => {
    if (!text.trim()) return toast('Добавьте текст шутки', 'error')
    addPost({ title: title || text.slice(0, 30), text, topic, ask: ask || 'Любой фидбек' })
    log('community', `Опубликовали шутку «${title || text.slice(0, 24)}» для обратной связи`)
    toast('Опубликовано в ленте гильдии')
    setTitle('')
    setText('')
    setAsk('')
    setComposer(false)
    setTab('feed')
    setSort('new')
  }

  const tabs: [CommunityTab, string][] = [
    ['feed', 'Лента'],
    ['events', 'Мероприятия'],
    ['rating', 'Рейтинг'],
    ['learn', 'Новичкам'],
    ...(role === 'admin' ? ([['members', 'Участники']] as [CommunityTab, string][]) : []),
  ]

  const feed = sort === 'top' ? [...posts].sort((a, b) => b.likes - a.likes) : posts
  const tip = tips[new Date().getDate() % tips.length]
  const now = Date.now()
  const upcoming = events.filter((e) => new Date(e.date).getTime() >= now).sort((a, b) => a.date.localeCompare(b.date))
  const past = events.filter((e) => new Date(e.date).getTime() < now).sort((a, b) => b.date.localeCompare(a.date))
  const markEvent = events.find((e) => e.id === (mark || past[0]?.id))
  const maxPoints = rating[0]?.points || 1

  const exportCsv = () => {
    const head = 'Место;Участник;Должность;Уровень;Очки;Лайки;Разборы;Посещения;Выступления'
    const rows = rating.map((r) => [r.place, r.member.name, r.member.job, r.member.level, r.points, r.likes, r.comments, r.visits, r.performances].join(';'))
    const blob = new Blob(['\ufeff' + [head, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `standup-guild-${new Date().toISOString().slice(0, 7)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div>
      <PageTitle
        title="Комьюнити"
        subtitle={`${COMMUNITY.name}, ${COMMUNITY.members} участников. Модель помогает с черновиком, а проверяют шутку люди.`}
        actions={<Button onClick={() => setComposer(true)}>Показать шутку</Button>}
      />

      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Segmented options={tabs} value={tab} onChange={setTab} className="flex min-w-max sm:min-w-0" />
      </div>

      {tab === 'feed' && (
        <>
          <Section title="Разбор за разбор" footer={myReviews >= 3 ? 'Ваша следующая шутка получит разбор первой.' : 'Разберите три чужие шутки, и вашу разберут первой. Каждый разбор ещё и 2 очка в рейтинг.'}>
            <div className="flex items-center gap-3">
              <div className="flex flex-1 gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={cx('h-1.5 flex-1 rounded-full transition-colors', i < myReviews ? 'bg-ink' : 'bg-fill-2')} />
                ))}
              </div>
              <span className="tabular text-[13px] text-muted">{Math.min(myReviews, 3)} из 3</span>
            </div>
          </Section>

          <div className="mb-3 flex items-center justify-between px-4">
            <h2 className="text-[13px] font-medium text-muted">Шутки на разбор</h2>
            <Segmented
              options={[
                ['new', 'Новое'],
                ['top', 'Лучшее'],
              ]}
              value={sort}
              onChange={setSort}
            />
          </div>
          <div className="space-y-3">
            {feed.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                onLike={() => toggleLike(p.id)}
                onComment={(t) => addComment(p.id, t)}
                aiReview={async () => {
                  const r = await analyzeJoke(settings, p.text, p.topic, 'observe')
                  addComment(p.id, `${r.data.verdict} Совет: ${r.data.recommendations[0]}`, AI_AUTHOR)
                }}
              />
            ))}
          </div>
        </>
      )}

      {tab === 'events' && (
        <>
          <Section title="Скоро" footer="Занятия курса идут раз в неделю. На открытый микрофон и концерт нужна запись: слотов для выступления ограниченное число." flush>
            <div className="hairline">
              {upcoming.map((m) => {
                const full = m.slots > 0 && m.taken >= m.slots && !m.joined
                const d = new Date(m.date)
                return (
                  <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-11 shrink-0 text-center">
                      <div className="tabular font-title text-[22px] font-bold leading-none">{d.getDate()}</div>
                      <div className="text-[11px] text-muted">{d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] text-muted">{EVENT_KIND[m.kind]}</div>
                      <div className="text-[15px] font-medium leading-snug">{m.title}</div>
                      <div className="text-[13px] leading-snug text-muted">
                        {fmtDate(m.date).split(',')[0]}, {fmtTime(m.date)} · {m.place}
                      </div>
                      {m.slots > 0 && (
                        <div className="tabular text-[13px] text-muted">
                          Слотов на сцене свободно {Math.max(0, m.slots - m.taken)} из {m.slots}
                        </div>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant={m.joined ? 'secondary' : 'primary'}
                      disabled={full}
                      onClick={() => {
                        toggleEvent(m.id)
                        toast(m.joined ? 'Запись отменена' : m.slots ? 'Вы записаны, слот на 5 минут' : 'Вы записаны', m.joined ? 'info' : 'ok')
                      }}
                    >
                      {full ? 'Мест нет' : m.joined ? 'Вы идёте' : m.slots ? 'Выступить' : 'Пойду'}
                    </Button>
                  </div>
                )
              })}
            </div>
          </Section>
          <Section title="Прошедшие" footer="Посещения отмечает админ гильдии, за каждое 3 очка в рейтинг." flush>
            <div className="hairline">
              {past.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] leading-snug">{m.title}</div>
                    <div className="text-[13px] text-muted">
                      {fmtDate(m.date)} · {plural(m.attendees.length, ['участник', 'участника', 'участников'])}
                    </div>
                  </div>
                  {m.attendees.includes(ME) && <span className="text-[13px] text-ok">Вы были</span>}
                </div>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === 'rating' && (
        <>
          <Section title={`Рейтинг за ${new Date().toLocaleDateString('ru-RU', { month: 'long' })}`} footer={`${POINTS_RULE}. ${PRIZE}.`} flush>
            <div className="hairline">
              {rating.map((r) => (
                <div key={r.member.id} className={cx('flex items-center gap-3 px-4 py-3', r.member.id === ME && 'bg-brand-tint/60')}>
                  <span className={cx('tabular w-6 shrink-0 text-center font-title text-[17px] font-bold', r.place === 1 ? 'text-brand' : 'text-muted')}>{r.place}</span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fill-2 text-[13px] font-semibold text-ink-2" aria-hidden>
                    {initials(r.member.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium">
                      {r.member.name}
                      {r.member.id === ME && <span className="font-normal text-muted"> · вы</span>}
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-fill">
                      <div className="grow-x h-full rounded-full bg-ink" style={{ width: `${(r.points / maxPoints) * 100}%` }} />
                    </div>
                    <div className="mt-1 text-[13px] text-muted">
                      {r.likes} лайков · {r.comments} разборов · {r.visits} посещ. · {r.performances} выст.
                    </div>
                  </div>
                  <span className="tabular shrink-0 text-[17px] font-semibold">{r.points}</span>
                </div>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === 'learn' && (
        <>
          <Section title="Совет дня">
            <div className="text-[16px] font-semibold">{tip.title}</div>
            <p className="mt-1 text-[15px] leading-snug text-ink-2">{tip.text}</p>
          </Section>
          <Section title="Первые шаги в STANDUP LAB" flush>
            <ol className="hairline">
              {START.map(([t, d, r], i) => (
                <li key={t}>
                  <button onClick={() => (r === 'community' ? setTab(i === 3 ? 'feed' : 'events') : go(r))} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-fill/40 cursor-pointer">
                    <span className="tabular mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-fill text-[13px] font-semibold text-ink-2">{i + 1}</span>
                    <span>
                      <span className="block text-[15px] font-medium">{t}</span>
                      <span className="block text-[14px] leading-snug text-muted">{d}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </Section>
          <Section title="Приёмы, которые работают" flush>
            <div className="hairline">
              {tips.map((t) => (
                <div key={t.title} className="px-4 py-3">
                  <div className="text-[15px] font-medium">{t.title}</div>
                  <p className="mt-0.5 text-[14px] leading-snug text-muted">{t.text}</p>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Словарь комика" flush>
            <dl className="hairline">
              {GLOSSARY.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 px-4 py-3 sm:grid-cols-[120px_minmax(0,1fr)]">
                  <dt className="text-[15px] font-medium">{k}</dt>
                  <dd className="text-[14px] leading-snug text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </>
      )}

      {tab === 'members' && role === 'admin' && (
        <>
          <Section title="Итоги месяца" footer="Таблицу можно выгрузить для отчёта гильдии или для вручения подарка.">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[13px] text-muted">Лидер месяца</div>
                <div className="text-[17px] font-semibold">{rating[0]?.member.name}</div>
                <div className="text-[13px] text-muted">
                  {rating[0]?.points} очков · {rating[0]?.member.level}
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={exportCsv} icon={<Download className="size-4" />}>
                  Выгрузить CSV
                </Button>
                <Button size="sm" onClick={() => toast(`Подарок для: ${rating[0]?.member.name}. Отметка сохранена`)}>
                  Вручить подарок
                </Button>
              </div>
            </div>
          </Section>

          <Section
            title="Отметить посещение"
            aside={
              <select value={markEvent?.id ?? ''} onChange={(e) => setMark(e.target.value)} aria-label="Мероприятие" className="max-w-[60%] cursor-pointer truncate bg-transparent text-right text-[13px] text-brand outline-none">
                {events
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {new Date(e.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}, {e.title}
                    </option>
                  ))}
              </select>
            }
            footer={markEvent ? `Отмечено ${markEvent.attendees.length} из ${members.length}. Очки за посещение начисляются сразу после прошедшего мероприятия.` : undefined}
            flush
          >
            <div className="hairline">
              {members.map((m) => {
                const on = !!markEvent?.attendees.includes(m.id)
                const s = rating.find((r) => r.member.id === m.id)!
                return (
                  <button
                    key={m.id}
                    onClick={() => markEvent && toggleAttendance(markEvent.id, m.id)}
                    role="checkbox"
                    aria-checked={on}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-fill/40 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]"
                  >
                    <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors', on ? 'border-ink bg-ink text-white' : 'border-line')}>
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px]">
                        {m.name}
                        {m.admin && <span className="text-muted"> · админ</span>}
                      </span>
                      <span className="block truncate text-[13px] text-muted">
                        {m.job} · {m.level}
                      </span>
                    </span>
                    <span className="hidden text-right text-[13px] text-muted sm:block">
                      {s.visits} посещ. · {s.comments} разб.
                    </span>
                    <span className="tabular w-10 shrink-0 text-right text-[15px] font-semibold">{s.points}</span>
                  </button>
                )
              })}
            </div>
          </Section>
          <p className="-mt-4 mb-8 px-4 text-[13px] text-muted">
            Очки: лайк {POINTS.like}, разбор {POINTS.comment}, посещение {POINTS.visit}, выступление {POINTS.performance}.
          </p>
        </>
      )}

      <Sheet open={composer} onClose={() => setComposer(false)} title="Показать шутку гильдии" wide>
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              aria-label="Взять шутку из библиотеки"
              className="cursor-pointer bg-transparent text-right text-[14px] text-brand outline-none"
              value=""
              onChange={(e) => {
                const j = jokes.find((x) => x.id === e.target.value)
                if (j) {
                  setText(j.text)
                  setTitle(j.title)
                  setTopic(j.topic)
                }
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
          <Field label="Название">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={cx(inputCls, 'bg-white')} />
          </Field>
          <Field label="Текст шутки">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className={cx(inputCls, 'resize-y bg-white text-[16px] leading-relaxed')} />
          </Field>
          <Field label="Какой фидбек нужен">
            <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Например, работает ли панч" className={cx(inputCls, 'bg-white')} />
          </Field>
          <Field label="Тема">
            <Select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className="[&_select]:bg-white">
              {Object.entries(TOPICS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setComposer(false)}>
              Отмена
            </Button>
            <Button onClick={publish}>Опубликовать</Button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}

function PostCard({ post, onLike, onComment, aiReview }: { post: Post; onLike: () => void; onComment: (t: string) => void; aiReview: () => Promise<void> }) {
  const [val, setVal] = useState('')
  const [show, setShow] = useState(post.comments.length <= 2)
  const [busy, setBusy] = useState(false)
  const hasAI = post.comments.some((c) => isAI(c.author))
  const initials = post.author
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
  return (
    <article className="group-box p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fill-2 text-[13px] font-semibold text-ink-2" aria-hidden>
          {initials}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[15px] font-medium">{post.author}</div>
          <div className="truncate text-[13px] text-muted">
            {post.role} · {ago(post.createdAt)}
          </div>
        </div>
      </div>
      <h3 className="mt-3 text-[16px] font-semibold">{post.title}</h3>
      <p className="mt-1 text-[16px] leading-relaxed">{post.text}</p>
      <p className="mt-2 text-[14px] text-muted">Просит: {post.ask.replace(/^«|»$/g, '')}</p>
      <div className="-ml-2 mt-3 flex items-center gap-1">
        <button
          onClick={onLike}
          aria-pressed={post.liked}
          className={cx('flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[14px] transition-colors cursor-pointer hover:bg-fill', post.liked ? 'text-brand' : 'text-muted')}
        >
          <Heart className={cx('size-[18px]', post.liked && 'fill-brand')} />
          <span className="tabular">{post.likes}</span>
        </button>
        <button onClick={() => setShow(!show)} aria-expanded={show} className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[14px] text-muted hover:bg-fill cursor-pointer">
          <MessageCircle className="size-[18px]" />
          <span className="tabular">{post.comments.length}</span>
        </button>
        {!hasAI && (
          <Button
            variant="plain"
            size="sm"
            className="ml-auto"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              await aiReview()
              setBusy(false)
              setShow(true)
            }}
          >
            {busy ? 'Разбираю…' : 'Быстрый разбор'}
          </Button>
        )}
      </div>
      {show && (
        <div className="mt-2 space-y-3 border-t border-line pt-3">
          {post.comments.map((c) => (
            <div key={c.id}>
              <div className="flex items-baseline gap-2 text-[13px]">
                <span className="font-medium">{isAI(c.author) ? AI_AUTHOR : c.author}</span>
                {isAI(c.author) && <span className="text-faint">модель</span>}
                <span className="text-faint">{ago(c.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-[15px] leading-snug">{c.text}</p>
            </div>
          ))}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!val.trim()) return
              onComment(val.trim())
              setVal('')
            }}
          >
            <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Что убрать, что усилить" className={cx(inputCls, 'py-2')} aria-label="Комментарий" />
            <Button size="md" variant="secondary" type="submit">
              Ответить
            </Button>
          </form>
        </div>
      )}
    </article>
  )
}
