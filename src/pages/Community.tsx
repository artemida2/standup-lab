import { useState } from 'react'
import { Award, BookOpen, CalendarDays, Heart, MapPin, MessageCircle, Send, Sparkles, Trophy, Users } from 'lucide-react'
import { useStore } from '../store/store'
import { analyzeJoke } from '../ai/engine'
import { COMMUNITY, PROFILE, TOPICS } from '../config'
import { tips } from '../data/seed'
import type { Post, Topic } from '../types'
import { Button, Card, PageHeader, ago, cx, fmtDate, inputCls } from '../components/ui'

type Tab = 'feed' | 'challenges' | 'mics' | 'best' | 'learn'
const TABS: { id: Tab; label: string }[] = [
  { id: 'feed', label: 'Лента' },
  { id: 'challenges', label: 'Челленджи' },
  { id: 'mics', label: 'Открытые микрофоны' },
  { id: 'best', label: 'Лучшее' },
  { id: 'learn', label: 'Начинающим' },
]

const GLOSSARY = [
  ['Сетап', 'Подводка, которая создаёт у зала ожидание.'],
  ['Панч', 'Поворот, ломающий ожидание. Смех приходится на него.'],
  ['Тег (добивка)', 'Дополнительный панч на той же теме сразу после основного.'],
  ['Коллбэк', 'Возврат к образу из прошлой шутки. Обычно ставят в финал.'],
  ['LPM', 'Laughs per minute: сколько раз в минуту смеётся зал.'],
  ['Бит', 'Короткая пауза перед панчем, чтобы зал успел «догнать».'],
]

export function Community() {
  const { posts, challenges, openMics, jokes, addPost, toggleLike, addComment, toggleMic, joinChallenge, settings, toast, log } = useStore()
  const [tab, setTab] = useState<Tab>('feed')
  const [composer, setComposer] = useState(false)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [topic, setTopic] = useState<Topic>('work')
  const [ask, setAsk] = useState('')
  const [challengeId, setChallengeId] = useState<string>('')

  const myReviews = posts.reduce((s, p) => s + p.comments.filter((c) => c.author === PROFILE.name).length, 0)

  const publish = () => {
    if (!text.trim()) return toast('Добавьте текст шутки', 'error')
    addPost({ title: title || text.slice(0, 30), text, topic, ask: ask || 'Любой фидбек', challengeId: challengeId || undefined })
    if (challengeId) joinChallenge(challengeId)
    log('community', `Опубликовали шутку «${title || text.slice(0, 24)}» для обратной связи`)
    toast('Опубликовано в ленте гильдии')
    setTitle('')
    setText('')
    setAsk('')
    setChallengeId('')
    setComposer(false)
    setTab('feed')
  }

  const openComposer = (chId = '') => {
    setChallengeId(chId)
    setComposer(true)
    setTab('feed')
    setTimeout(() => document.getElementById('composer')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const best = [...posts].sort((a, b) => b.likes - a.likes).slice(0, 3)

  return (
    <div>
      <PageHeader
        icon={<Users className="size-6" />}
        title="Комьюнити"
        subtitle={`${COMMUNITY.name}: делимся материалом, разбираем друг друга, выходим на сцену вместе. ИИ ускоряет работу, а проверяют шутку люди.`}
        actions={
          <Button onClick={() => openComposer()} icon={<Send className="size-4" />}>
            Опубликовать шутку
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-4">
          <span className="grid size-11 place-items-center rounded-xl bg-canvas">
            <Users className="size-5" />
          </span>
          <div>
            <div className="font-display text-xl font-bold">{COMMUNITY.members}</div>
            <div className="text-xs text-muted">участников гильдии</div>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-4">
          <span className="grid size-11 place-items-center rounded-xl bg-canvas">
            <CalendarDays className="size-5" />
          </span>
          <div>
            <div className="font-display text-xl font-bold">{openMics.length}</div>
            <div className="text-xs text-muted">ближайших микрофона</div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Разбор за разбор</span>
            <span className="text-xs text-muted">{Math.min(myReviews, 3)}/3</span>
          </div>
          <div className="mt-2 flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className={cx('h-2 flex-1 rounded-full transition', i < myReviews ? 'bg-brand' : 'bg-canvas')} />
            ))}
          </div>
          <div className="mt-2 text-xs text-muted">{myReviews >= 3 ? 'Ваша следующая шутка получит приоритетный разбор' : 'Разберите 3 чужие шутки и получите приоритетный разбор своей'}</div>
        </Card>
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cx('h-10 shrink-0 rounded-xl px-4 text-sm font-semibold transition cursor-pointer', tab === t.id ? 'bg-ink text-white' : 'text-muted hover:text-ink')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'feed' && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            {composer && (
              <Card id="composer" className="scroll-mt-24 p-5 animate-fade-up">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold">Новая публикация</h3>
                  <select
                    className="h-8 rounded-lg border border-line bg-white px-2 text-xs cursor-pointer"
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
                    <option value="">Из библиотеки…</option>
                    {jokes.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-3">
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название" className={inputCls} />
                  <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Текст шутки" className={cx(inputCls, 'resize-y')} />
                  <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Какой фидбек нужен? Например: «Работает ли панч?»" className={inputCls} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className={cx(inputCls, 'cursor-pointer')}>
                      {Object.entries(TOPICS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <select value={challengeId} onChange={(e) => setChallengeId(e.target.value)} className={cx(inputCls, 'cursor-pointer')}>
                      <option value="">Без челленджа</option>
                      {challenges.map((c) => (
                        <option key={c.id} value={c.id}>
                          Челлендж: {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setComposer(false)}>
                      Отмена
                    </Button>
                    <Button onClick={publish} icon={<Send className="size-4" />}>
                      Опубликовать
                    </Button>
                  </div>
                </div>
              </Card>
            )}
            {posts.map((p) => (
              <PostCard key={p.id} post={p} onLike={() => toggleLike(p.id)} onComment={(t) => addComment(p.id, t)} challenge={challenges.find((c) => c.id === p.challengeId)?.title} aiReview={async () => {
                const r = await analyzeJoke(settings, p.text, p.topic, 'observe')
                addComment(p.id, `${r.data.verdict} Совет: ${r.data.recommendations[0]}`, 'ИИ-редактор STANDUP LAB')
              }} />
            ))}
          </div>
          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold">
                <Trophy className="size-4 text-brand" /> Челлендж недели
              </h3>
              <div className="font-semibold">{challenges[0].title}</div>
              <p className="mt-1 text-sm text-muted">{challenges[0].description}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-muted">
                <span>{challenges[0].participants} участников</span>
                <span>до {new Date(challenges[0].deadline).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>
              </div>
              <Button className="mt-4 w-full" variant="dark" size="sm" onClick={() => openComposer(challenges[0].id)}>
                Участвовать
              </Button>
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 font-display text-base font-bold">Совет дня</h3>
              <div className="text-sm font-semibold">{tips[new Date().getDate() % tips.length].title}</div>
              <p className="mt-1 text-sm text-muted">{tips[new Date().getDate() % tips.length].text}</p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'challenges' && (
        <div className="grid gap-4 md:grid-cols-3 stagger">
          {challenges.map((c, i) => (
            <Card key={c.id} className={cx('flex flex-col p-6', i === 0 && 'border-ink bg-ink text-white')}>
              <Trophy className={cx('size-6', i === 0 ? 'text-brand' : 'text-muted')} />
              <div className="mt-4 font-display text-lg font-bold">{c.title}</div>
              <p className={cx('mt-2 flex-1 text-sm', i === 0 ? 'text-white/70' : 'text-muted')}>{c.description}</p>
              <div className={cx('mt-4 space-y-1 text-xs', i === 0 ? 'text-white/60' : 'text-muted')}>
                <div>🏆 {c.prize}</div>
                <div>
                  👥 {c.participants} участников · до {new Date(c.deadline).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                </div>
              </div>
              <Button className="mt-5" variant={i === 0 ? 'primary' : 'outline'} onClick={() => openComposer(c.id)}>
                Участвовать
              </Button>
            </Card>
          ))}
        </div>
      )}

      {tab === 'mics' && (
        <div className="space-y-3 stagger">
          {openMics.map((m) => {
            const full = m.taken >= m.slots && !m.joined
            return (
              <Card key={m.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-canvas text-center">
                  <div>
                    <div className="font-display text-xl font-bold leading-none">{new Date(m.date).getDate()}</div>
                    <div className="text-[11px] text-muted">{new Date(m.date).toLocaleDateString('ru-RU', { month: 'short' })}</div>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="font-semibold">{m.title}</div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    <span>
                      {fmtDate(m.date)}, {new Date(m.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {m.place}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 w-40 overflow-hidden rounded-full bg-canvas">
                      <div className="h-full rounded-full bg-ink" style={{ width: `${(m.taken / m.slots) * 100}%` }} />
                    </div>
                    <span className="text-xs text-muted">
                      {m.taken}/{m.slots} слотов
                    </span>
                  </div>
                </div>
                <Button
                  variant={m.joined ? 'outline' : 'primary'}
                  disabled={full}
                  onClick={() => {
                    toggleMic(m.id)
                    toast(m.joined ? 'Запись отменена' : 'Вы записаны! Слот — 5 минут', m.joined ? 'info' : 'ok')
                  }}
                >
                  {full ? 'Мест нет' : m.joined ? 'Отменить запись' : 'Записаться'}
                </Button>
              </Card>
            )
          })}
          <p className="pt-2 text-xs text-muted">Расписание демонстрационное. Подключается к календарю гильдии.</p>
        </div>
      )}

      {tab === 'best' && (
        <div>
          <div className="mb-4 flex items-center gap-2">
            <Award className="size-5 text-brand" />
            <h2 className="font-display text-lg font-bold">Подборка недели</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3 stagger">
            {best.map((p, i) => (
              <Card key={p.id} className="relative flex flex-col p-6">
                <span className="absolute right-5 top-4 font-display text-5xl font-extrabold text-canvas">{i + 1}</span>
                <div className="relative text-xs font-semibold text-brand">{TOPICS[p.topic]}</div>
                <div className="relative mt-2 font-semibold">{p.title}</div>
                <p className="relative mt-2 flex-1 text-[15px] leading-relaxed">{p.text}</p>
                <div className="mt-4 flex items-center justify-between text-sm text-muted">
                  <span>{p.author}</span>
                  <span className="flex items-center gap-1">
                    <Heart className="size-4 fill-brand text-brand" /> {p.likes}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'learn' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
              <BookOpen className="size-5" /> Советы начинающим
            </h2>
            <div className="space-y-3 stagger">
              {tips.map((t, i) => (
                <Card key={t.title} className="flex gap-4 p-5">
                  <span className="font-display text-2xl font-bold text-brand">{i + 1}</span>
                  <div>
                    <div className="font-semibold">{t.title}</div>
                    <p className="mt-1 text-sm text-muted">{t.text}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-display text-lg font-bold">Словарь комика</h2>
            <Card className="divide-y divide-line">
              {GLOSSARY.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[120px_1fr] gap-4 p-4">
                  <span className="font-semibold">{k}</span>
                  <span className="text-sm text-muted">{v}</span>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

function PostCard({ post, onLike, onComment, aiReview, challenge }: { post: Post; onLike: () => void; onComment: (t: string) => void; aiReview: () => Promise<void>; challenge?: string }) {
  const [val, setVal] = useState('')
  const [show, setShow] = useState(post.comments.length <= 2)
  const [busy, setBusy] = useState(false)
  const hasAI = post.comments.some((c) => c.author.startsWith('ИИ'))
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full text-sm font-bold text-white" style={{ background: post.avatar }}>
          {post.author
            .split(' ')
            .map((w) => w[0])
            .join('')
            .slice(0, 2)}
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold">{post.author}</div>
          <div className="text-xs text-muted">
            {post.role} · {ago(post.createdAt)}
          </div>
        </div>
        {challenge && <span className="hidden rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand sm:inline">🏆 {challenge}</span>}
      </div>
      <div className="mt-4 font-semibold">{post.title}</div>
      <p className="mt-1 text-[16px] leading-relaxed">{post.text}</p>
      <div className="mt-3 rounded-xl bg-canvas px-3.5 py-2 text-sm">
        <span className="font-semibold">Нужен фидбек: </span>
        <span className="text-ink/75">{post.ask}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-line pt-3">
        <button onClick={onLike} className={cx('flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition cursor-pointer', post.liked ? 'text-brand' : 'text-muted hover:bg-canvas')}>
          <Heart className={cx('size-4', post.liked && 'fill-brand')} /> {post.likes}
        </button>
        <button onClick={() => setShow(!show)} className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted hover:bg-canvas cursor-pointer">
          <MessageCircle className="size-4" /> {post.comments.length}
        </button>
        {!hasAI && (
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              await aiReview()
              setBusy(false)
              setShow(true)
            }}
            className="ml-auto flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="size-4" /> {busy ? 'Разбираю…' : 'ИИ-разбор'}
          </button>
        )}
      </div>
      {show && (
        <div className="mt-2 space-y-2">
          {post.comments.map((c) => (
            <div key={c.id} className={cx('rounded-xl px-3.5 py-2.5', c.author.startsWith('ИИ') ? 'border border-brand/20 bg-brand-soft/60' : 'bg-canvas')}>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold">{c.author}</span>
                <span className="text-muted">{ago(c.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-sm">{c.text}</p>
            </div>
          ))}
          <form
            className="flex gap-2 pt-1"
            onSubmit={(e) => {
              e.preventDefault()
              if (!val.trim()) return
              onComment(val.trim())
              setVal('')
            }}
          >
            <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Конкретный совет: что убрать, что усилить" className={cx(inputCls, 'py-2 text-sm')} />
            <Button size="md" variant="dark" type="submit" aria-label="Отправить">
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      )}
    </Card>
  )
}


