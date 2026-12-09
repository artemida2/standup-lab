import { useState } from 'react'
import type { ReactNode } from 'react'
import { Ban, Check, Download, Heart, MessageCircle, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import type { CommunityTab } from '../store/store'
import { POINTS, POINTS_TABLE, PRIZE, useRating } from '../store/rating'
import { analyzeJoke } from '../ai/engine'
import { COMMUNITY, PROFILE, TERMS, TOPICS } from '../config'
import { ME, tips } from '../data/seed'
import type { EventKind, GuildEvent, Member, Post, Topic } from '../types'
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
  ['Найдите идею', 'Генератор идей предложит подтемы по теме и напишет по ним шутки. Лучшие отправьте в бэклог шуток.', 'ideas'],
  ['Отправьте шутку в Доктор шуток', 'Он покажет структуру и где проседает панч.', 'doctor'],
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
  const { posts, events, members, jokes, role, communityTab, openCommunity, go, addPost, deletePost, restorePost, toggleLike, addComment, deleteComment, toggleEvent, toggleAttendance, togglePerformer, addToEvent, removeFromEvent, deleteEvent, restoreEvent, toggleBlock, hideMe, settings, toast, log } = useStore()
  const rating = useRating()
  const publicRating = useRating(false)
  const tab = communityTab === 'members' && role !== 'admin' ? 'feed' : communityTab
  const setTab = (t: CommunityTab) => openCommunity(t)
  const [sort, setSort] = useState<'new' | 'top'>('new')
  const [composer, setComposer] = useState(false)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [topic, setTopic] = useState<Topic>('work')
  const [ask, setAsk] = useState('')
  const [mark, setMark] = useState<string>('')

  const isAdmin = role === 'admin'
  const blockedNames = new Set(members.filter((m) => m.blocked).map((m) => m.name))
  const meBlocked = members.find((m) => m.id === ME)?.blocked

  const removePost = (p: Post) => {
    const index = posts.findIndex((x) => x.id === p.id)
    deletePost(p.id)
    log('community', p.author === PROFILE.name ? `Удалили свою шутку «${p.title}» из ленты` : `Админ удалил шутку «${p.title}» из ленты`)
    toast('Шутка удалена из ленты', 'info', { label: 'Вернуть', run: () => restorePost(p, index) })
  }

  const publish = () => {
    if (meBlocked) return toast('Админ гильдии ограничил вам публикации', 'error')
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

  const WEEK = 7 * 24 * 3600 * 1000
  const visible = posts.filter((p) => !blockedNames.has(p.author))
  // «Лучшее за неделю»: шутки, опубликованные за последние 7 дней, по числу лайков
  const feed = sort === 'top' ? visible.filter((p) => Date.now() - new Date(p.createdAt).getTime() < WEEK).sort((a, b) => b.likes - a.likes) : visible
  const tip = tips[new Date().getDate() % tips.length]
  const now = Date.now()
  const upcoming = events.filter((e) => new Date(e.date).getTime() >= now).sort((a, b) => a.date.localeCompare(b.date))
  const past = events.filter((e) => new Date(e.date).getTime() < now).sort((a, b) => b.date.localeCompare(a.date))
  const markEvent = events.find((e) => e.id === (mark || past[0]?.id))
  const maxPoints = publicRating[0]?.points || 1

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
        subtitle={`${COMMUNITY.name}, ${COMMUNITY.members} участников. Модель помогает написать шутку, а проверяют её люди.`}
        actions={<Button onClick={() => setComposer(true)}>Показать шутку</Button>}
      />

      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Segmented options={tabs} value={tab} onChange={setTab} className="flex min-w-max sm:min-w-0" />
      </div>

      {tab === 'feed' && (
        <>

          <div className="mb-3 flex items-center justify-between px-4">
            <h2 className="text-[13px] font-medium text-muted">Шутки на разбор</h2>
            <Segmented
              options={[
                ['new', 'Новое'],
                ['top', 'Лучшее за неделю'],
              ]}
              value={sort}
              onChange={setSort}
            />
          </div>
          <div className="space-y-3">
            {feed.length === 0 && <p className="px-4 py-6 text-center text-[15px] text-muted">За неделю новых шуток в ленте не было.</p>}
            {feed.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                canDelete={isAdmin || p.author === PROFILE.name}
                canDeleteComment={(c) => isAdmin || c.author === PROFILE.name}
                blocked={!!meBlocked}
                onDelete={() => removePost(p)}
                onDeleteComment={(cid) => {
                  deleteComment(p.id, cid)
                  toast('Комментарий удалён', 'info')
                }}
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
          <Section title="Скоро" footer={`Запись значит, что вы придёте. После мероприятия админ гильдии отмечает, кто был (+${POINTS.visit} очка) и кто выступал (+${POINTS.performance} очков). Выступить можно на открытом микрофоне и концерте: скажите ведущему.`} flush>
            <div className="hairline">
              {upcoming.map((m) => {
                const going = m.going.includes(ME)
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
                      <div className="tabular text-[13px] text-muted">
                        Идут {m.going.length}
                        {m.slots > 0 && ` · на сцене ${m.slots} слотов`}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={going ? 'secondary' : 'primary'}
                      onClick={() => {
                        toggleEvent(m.id)
                        toast(going ? 'Запись отменена' : 'Вы записаны. Посещение отметит админ гильдии', going ? 'info' : 'ok')
                      }}
                    >
                      {going ? 'Вы идёте ✓' : 'Пойду'}
                    </Button>
                  </div>
                )
              })}
            </div>
          </Section>
          <Section title="Прошедшие" footer="Посещения и выступления отмечает админ гильдии. Если вас забыли отметить, напишите ему." flush>
            <div className="hairline">
              {past.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] leading-snug">{m.title}</div>
                    <div className="text-[13px] text-muted">
                      {fmtDate(m.date)} · были {m.attendees.length}
                      {m.performers.length > 0 && ` · выступали ${m.performers.length}`}
                    </div>
                  </div>
                  {m.performers.includes(ME) ? (
                    <span className="text-[13px] text-ok">Вы выступали</span>
                  ) : m.attendees.includes(ME) ? (
                    <span className="text-[13px] text-ok">Вы были</span>
                  ) : m.going.includes(ME) ? (
                    <span className="text-[13px] text-muted">Не отмечены</span>
                  ) : null}
                </div>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === 'rating' && (
        <>
          <Section title="Как считается рейтинг" footer={`Очки копятся с 1-го числа месяца и обнуляются в начале следующего. ${PRIZE}.`} flush>
            <div className="hairline">
              {POINTS_TABLE.map(([t, d, n]) => (
                <div key={t} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">{t}</div>
                    <div className="text-[13px] leading-snug text-muted">{d}</div>
                  </div>
                  <span className="tabular shrink-0 text-[17px] font-semibold">+{plural(n, ['очко', 'очка', 'очков'])}</span>
                </div>
              ))}
            </div>
          </Section>
          <Section
            title={`Рейтинг за ${new Date().toLocaleDateString('ru-RU', { month: 'long' })}`}
            footer={hideMe ? 'Вы скрыты из рейтинга: другие участники вас не видят. Включить показ можно в профиле.' : 'Скрыть себя из рейтинга можно в профиле.'}
            flush
          >
            <div className="hairline">
              {publicRating.map((r) => (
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
          <Section title="Словарь платформы" footer="Эти слова значат одно и то же на всех экранах STANDUP LAB." flush>
            <dl className="hairline">
              {TERMS.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)]">
                  <dt className="text-[15px] font-medium">{k}</dt>
                  <dd className="text-[14px] leading-snug text-muted">{v}</dd>
                </div>
              ))}
            </dl>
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
          <Section
            title="Модерация"
            footer="Заблокированный участник не может публиковать шутки и комментировать, его шутки скрыты из ленты. Удалить шутку или комментарий из ленты можно прямо в ленте: у админа там есть кнопка удаления."
            flush
          >
            <div className="hairline">
              {members
                .filter((m) => !m.admin && m.id !== ME)
                .map((m) => (
                  <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px]">
                        {m.name}
                        {m.id === ME && <span className="text-muted"> · вы</span>}
                      </span>
                      <span className={cx('block truncate text-[13px]', m.blocked ? 'text-brand' : 'text-muted')}>
                        {m.blocked ? 'Доступ к ленте закрыт' : `${plural(posts.filter((p) => p.author === m.name).length, ['шутка', 'шутки', 'шуток'])} в ленте`}
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant={m.blocked ? 'secondary' : 'plain'}
                      icon={m.blocked ? undefined : <Ban className="size-4" />}
                      onClick={() => {
                        toggleBlock(m.id)
                        log('community', m.blocked ? `Админ разблокировал: ${m.name}` : `Админ заблокировал: ${m.name}`)
                        toast(m.blocked ? `${m.name}: блокировка снята` : `${m.name}: доступ к ленте закрыт`, 'info')
                      }}
                    >
                      {m.blocked ? 'Разблокировать' : 'Заблокировать'}
                    </Button>
                  </div>
                ))}
            </div>
          </Section>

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

          <Section title="Посещения по мероприятиям" footer="Нажмите на мероприятие, чтобы открыть список и поправить отметки." flush>
            <div className="hairline">
              {[...events]
                .sort((x, y) => y.date.localeCompare(x.date))
                .map((e) => {
                  const isPast = new Date(e.date).getTime() < now
                  const on = markEvent?.id === e.id
                  return (
                    <button
                      key={e.id}
                      onClick={() => setMark(e.id)}
                      aria-pressed={on}
                      className={cx('flex w-full items-center gap-3 px-4 py-3 text-left cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]', on ? 'bg-brand-tint/60' : 'hover:bg-fill/40')}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{e.title}</span>
                        <span className="block text-[13px] text-muted">
                          {fmtDate(e.date)} · {isPast ? 'прошло' : 'скоро'}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-right text-[13px] text-muted">
                        записались {e.going.length}
                        {isPast && (
                          <>
                            <br />
                            были {e.attendees.length} · выст. {e.performers.length}
                          </>
                        )}
                      </span>
                    </button>
                  )
                })}
            </div>
          </Section>

          {markEvent && (
            <Roster
              event={markEvent}
              members={members}
              onAttend={(id) => toggleAttendance(markEvent.id, id)}
              onPerform={(id) => togglePerformer(markEvent.id, id)}
              onAdd={(id) => addToEvent(markEvent.id, id)}
              onRemove={(id) => {
                const before = markEvent
                const name = members.find((m) => m.id === id)?.name
                removeFromEvent(markEvent.id, id)
                toast(`${name}: убрано из списка`, 'info', { label: 'Вернуть', run: () => restoreEvent(before) })
              }}
              onDelete={() => {
                const before = markEvent
                deleteEvent(markEvent.id)
                setMark('')
                log('community', `Админ удалил мероприятие «${before.title}»`)
                toast('Мероприятие удалено', 'info', { label: 'Вернуть', run: () => restoreEvent(before) })
              }}
            />
          )}
          <p className="-mt-4 mb-8 px-4 text-[13px] text-muted">
            Очки: лайк {POINTS.like}, разбор {POINTS.comment}, посещение {POINTS.visit}, выступление {POINTS.performance}. Считаются только по прошедшим мероприятиям.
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

interface PostCardProps {
  post: Post
  canDelete: boolean
  canDeleteComment: (c: Post['comments'][number]) => boolean
  blocked: boolean
  onDelete: () => void
  onDeleteComment: (id: string) => void
  onLike: () => void
  onComment: (t: string) => void
  aiReview: () => Promise<void>
}

function PostCard({ post, canDelete, canDeleteComment, blocked, onDelete, onDeleteComment, onLike, onComment, aiReview }: PostCardProps) {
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
        {canDelete && (
          <button onClick={onDelete} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-fill hover:text-brand cursor-pointer" aria-label="Удалить шутку из ленты" title="Удалить из ленты">
            <Trash2 className="size-4" />
          </button>
        )}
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
            {busy ? 'Разбираю…' : 'Быстрый разбор моделью'}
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
                {canDeleteComment(c) && (
                  <button onClick={() => onDeleteComment(c.id)} className="ml-auto text-[13px] text-muted hover:text-brand cursor-pointer">
                    Удалить
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-[15px] leading-snug">{c.text}</p>
            </div>
          ))}
          {blocked ? (
            <p className="text-[13px] text-muted">Админ гильдии ограничил вам комментарии.</p>
          ) : (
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
          )}
        </div>
      )}
    </article>
  )
}

// Список мероприятия для админа: кто записался, кто был, кто выступал. Можно поправить и убрать
function Roster({
  event,
  members,
  onAttend,
  onPerform,
  onAdd,
  onRemove,
  onDelete,
}: {
  event: GuildEvent
  members: Member[]
  onAttend: (id: string) => void
  onPerform: (id: string) => void
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onDelete: () => void
}) {
  const isPast = new Date(event.date).getTime() < Date.now()
  const inList = members.filter((m) => event.going.includes(m.id) || event.attendees.includes(m.id) || event.performers.includes(m.id))
  const rest = members.filter((m) => !inList.includes(m))
  const stage = event.kind !== 'class' || event.slots > 0
  return (
    <Section
      title={event.title}
      aside={
        <button onClick={onDelete} className="text-[13px] text-muted hover:text-brand cursor-pointer">
          Удалить мероприятие
        </button>
      }
      footer={
        isPast
          ? `Записались ${event.going.length}, были ${event.attendees.length}, выступали ${event.performers.length}. «Выступал» сразу ставит и «Был». Очки пересчитываются сразу.`
          : 'Мероприятие ещё не прошло: видно, кто записался. Отметить «Был» и «Выступал» можно после даты.'
      }
      flush
    >
      <div className="hairline">
        {inList.length === 0 && <p className="px-4 py-4 text-[15px] text-muted">Пока никто не записался.</p>}
        {inList.map((m) => {
          const was = event.attendees.includes(m.id)
          const perf = event.performers.includes(m.id)
          return (
            <div key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px]">
                  {m.name}
                  {m.id === ME && <span className="text-muted"> · вы</span>}
                </span>
                <span className="block text-[13px] text-muted">
                  {event.going.includes(m.id) ? 'по записи' : 'добавил админ'}
                  {isPast && !was && ' · нет отметки'}
                </span>
              </span>
              {isPast && (
                <>
                  <Chip on={was} onClick={() => onAttend(m.id)}>
                    Был
                  </Chip>
                  {stage && (
                    <Chip on={perf} onClick={() => onPerform(m.id)}>
                      Выступал
                    </Chip>
                  )}
                </>
              )}
              <button onClick={() => onRemove(m.id)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-fill hover:text-brand cursor-pointer" aria-label={`Убрать ${m.name} из списка`} title="Убрать из списка">
                <Trash2 className="size-4" />
              </button>
            </div>
          )
        })}
        {rest.length > 0 && (
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="flex-1 text-[13px] text-muted">{isPast ? 'Был, но не записывался:' : 'Записать участника:'}</span>
            <select
              value=""
              onChange={(e) => e.target.value && onAdd(e.target.value)}
              aria-label="Добавить участника"
              className="max-w-[60%] cursor-pointer truncate bg-transparent text-right text-[14px] font-medium text-brand outline-none"
            >
              <option value="">Добавить участника</option>
              {rest.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </Section>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      role="checkbox"
      aria-checked={on}
      className={cx('flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors cursor-pointer', on ? 'bg-ink text-white' : 'bg-fill text-ink-2 hover:bg-fill-2')}
    >
      {on && <Check className="size-3.5" strokeWidth={3} />}
      {children}
    </button>
  )
}
