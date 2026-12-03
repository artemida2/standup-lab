import { useState } from 'react'
import { Heart, MessageCircle } from 'lucide-react'
import { useStore } from '../store/store'
import { analyzeJoke } from '../ai/engine'
import { COMMUNITY, PROFILE, TOPICS } from '../config'
import { tips } from '../data/seed'
import type { Post, Topic } from '../types'
import { Button, Field, PageTitle, Section, Segmented, Select, Sheet, ago, cx, fmtDate, fmtTime, inputCls } from '../components/ui'

type Tab = 'feed' | 'mics' | 'challenges' | 'learn'
const TABS: [Tab, string][] = [
  ['feed', 'Лента'],
  ['mics', 'Микрофоны'],
  ['challenges', 'Челленджи'],
  ['learn', 'Новичкам'],
]

const GLOSSARY = [
  ['Сетап', 'Подводка, которая создаёт у зала ожидание.'],
  ['Панч', 'Поворот, ломающий ожидание. Смех приходится на него.'],
  ['Тег', 'Добивка: ещё один панч на ту же тему сразу после основного.'],
  ['Коллбэк', 'Возврат к образу из прошлой шутки. Обычно ставят в финал.'],
  ['LPM', 'Laughs per minute, сколько раз в минуту смеётся зал.'],
  ['Бит', 'Короткая пауза перед панчем, чтобы зал успел догнать.'],
]

const AI_AUTHOR = 'Редактор STANDUP LAB'
const isAI = (a: string) => a.startsWith('ИИ') || a === AI_AUTHOR

export function Community() {
  const { posts, challenges, openMics, jokes, addPost, toggleLike, addComment, toggleMic, joinChallenge, settings, toast, log } = useStore()
  const [tab, setTab] = useState<Tab>('feed')
  const [sort, setSort] = useState<'new' | 'top'>('new')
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
    setSort('new')
  }

  const openComposer = (chId = '') => {
    setChallengeId(chId)
    setComposer(true)
  }

  const feed = sort === 'top' ? [...posts].sort((a, b) => b.likes - a.likes) : posts
  const tip = tips[new Date().getDate() % tips.length]

  return (
    <div>
      <PageTitle
        title="Комьюнити"
        subtitle={`${COMMUNITY.name}, ${COMMUNITY.members} участников. Модель помогает с черновиком, а проверяют шутку люди.`}
        actions={<Button onClick={() => openComposer()}>Показать шутку</Button>}
      />

      <Segmented options={TABS} value={tab} onChange={setTab} className="mb-6 flex w-full sm:w-auto" />

      {tab === 'feed' && (
        <>
          <Section
            title="Разбор за разбор"
            footer={myReviews >= 3 ? 'Ваша следующая шутка получит разбор первой.' : 'Разберите три чужие шутки, и вашу разберут первой.'}
          >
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
                challenge={challenges.find((c) => c.id === p.challengeId)?.title}
                aiReview={async () => {
                  const r = await analyzeJoke(settings, p.text, p.topic, 'observe')
                  addComment(p.id, `${r.data.verdict} Совет: ${r.data.recommendations[0]}`, AI_AUTHOR)
                }}
              />
            ))}
          </div>
        </>
      )}

      {tab === 'mics' && (
        <Section footer="Расписание демонстрационное. В рабочей версии берётся из календаря гильдии." flush>
          <div className="hairline">
            {openMics.map((m) => {
              const full = m.taken >= m.slots && !m.joined
              const d = new Date(m.date)
              return (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-11 shrink-0 text-center">
                    <div className="tabular font-title text-[22px] font-bold leading-none">{d.getDate()}</div>
                    <div className="text-[13px] text-muted">{d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium leading-snug">{m.title}</div>
                    <div className="text-[13px] leading-snug text-muted">
                      {fmtDate(m.date).split(',')[0]}, {fmtTime(m.date)} · {m.place}
                    </div>
                    <div className="tabular text-[13px] text-muted">
                      Свободно {Math.max(0, m.slots - m.taken)} из {m.slots}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={m.joined ? 'secondary' : 'primary'}
                    disabled={full}
                    onClick={() => {
                      toggleMic(m.id)
                      toast(m.joined ? 'Запись отменена' : 'Вы записаны, слот на 5 минут', m.joined ? 'info' : 'ok')
                    }}
                  >
                    {full ? 'Мест нет' : m.joined ? 'Вы идёте' : 'Записаться'}
                  </Button>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {tab === 'challenges' && (
        <Section flush>
          <div className="hairline">
            {challenges.map((c) => (
              <div key={c.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[16px] font-semibold leading-snug">{c.title}</div>
                    <p className="mt-1 text-[14px] leading-snug text-ink-2">{c.description}</p>
                    <p className="mt-1.5 text-[13px] text-muted">
                      {c.prize} · {c.participants} участников · до {new Date(c.deadline).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => openComposer(c.id)}>
                    Участвовать
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {tab === 'learn' && (
        <>
          <Section title="Совет дня">
            <div className="text-[16px] font-semibold">{tip.title}</div>
            <p className="mt-1 text-[15px] leading-snug text-ink-2">{tip.text}</p>
          </Section>
          <Section title="С чего начать" flush>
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
            <Field label="Челлендж">
              <Select value={challengeId} onChange={(e) => setChallengeId(e.target.value)} className="[&_select]:bg-white">
                <option value="">Без челленджа</option>
                {challenges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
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

function PostCard({ post, onLike, onComment, aiReview, challenge }: { post: Post; onLike: () => void; onComment: (t: string) => void; aiReview: () => Promise<void>; challenge?: string }) {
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
            {challenge && ` · ${challenge}`}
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
