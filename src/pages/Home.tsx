import { useState } from 'react'
import type { ReactNode } from 'react'
import { Armchair, ArrowRight, Heart, Lightbulb, Mic, Stethoscope } from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { POINTS_RULE, PRIZE, useRating } from '../store/rating'
import { Button, Section, ago, cx, fmtDate, fmtTime, inputCls, plural } from '../components/ui'
import { PROFILE, TOPICS } from '../config'
import { EVENT_KIND } from './Community'
import { SAMPLE_JOKE, ME, tips } from '../data/seed'

export function Home() {
  const { jokes, ideas, posts, events, sets, go, sendTo, toast, toggleEvent, openCommunity } = useStore()
  const rating = useRating()
  const [text, setText] = useState('')

  const drafts = [...jokes].filter((j) => j.status === 'draft').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const ready = jokes.filter((j) => j.status === 'ready')
  const upcoming = [...events].filter((m) => new Date(m.date) > new Date()).sort((a, b) => a.date.localeCompare(b.date))
  const next = upcoming[0]
  const concert = upcoming.find((e) => e.kind === 'concert')
  const daysTo = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000))
  const me = rating.find((r) => r.member.id === ME)!
  const top = rating.slice(0, 3)
  const best = [...posts].sort((a, b) => b.likes - a.likes)[0]
  const feed = posts.slice(0, 3)
  const tip = tips[new Date().getDate() % tips.length]
  const firstName = PROFILE.name.split(' ')[0]

  const submit = () => {
    if (text.trim().split(/\s+/).length < 4) return toast('Нужна шутка хотя бы из нескольких слов', 'error')
    sendTo('doctor', text.trim())
  }

  return (
    <div>
      <div className="mb-7">
        <h1 className="font-title text-[28px] font-bold leading-tight sm:text-[32px]">Привет, {firstName}!</h1>
        <p className="mt-1.5 text-[15px] text-muted">Сегодня хороший день, чтобы написать шутку, которая разорвёт зал.</p>
      </div>

      {/* Путь шутки: он же карта разделов */}
      <section className="mb-8" aria-label="Путь шутки">
        <h2 className="mb-2 px-4 text-[13px] font-medium text-muted">Путь шутки</h2>
        <ol className="relative grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Step n={1} route="ideas" icon={<Lightbulb className="size-[18px]" />} title="Написать" value={ideas.length} unit={plural(ideas.length, ['идея', 'идеи', 'идей']).replace(/^\d+ /, '')} hint="в блокноте" />
          <Step n={2} route="doctor" icon={<Stethoscope className="size-[18px]" />} title="Разобрать" value={drafts.length} unit={plural(drafts.length, ['черновик', 'черновика', 'черновиков']).replace(/^\d+ /, '')} hint="ждут разбора" />
          <Step n={3} route="hall" icon={<Armchair className="size-[18px]" />} title="Проверить" value={ready.length} unit={plural(ready.length, ['шутка', 'шутки', 'шуток']).replace(/^\d+ /, '')} hint="готовы к залу" />
          <Step
            n={4}
            route="sets"
            icon={<Mic className="size-[18px]" />}
            title="Выступить"
            value={concert ? daysTo(concert.date) : sets.length}
            unit={concert ? 'дн.' : plural(sets.length, ['сет', 'сета', 'сетов']).replace(/^\d+ /, '')}
            hint={concert ? 'до итогового концерта' : 'собрано'}
          />
        </ol>
      </section>

      <Section
        footer={
          <>
            Нет своей?{' '}
            <button className="text-brand hover:underline cursor-pointer" onClick={() => setText(SAMPLE_JOKE)}>
              Вставить пример
            </button>{' '}
            или{' '}
            <button className="text-brand hover:underline cursor-pointer" onClick={() => go('ideas')}>
              начать с идеи
            </button>
            .
          </>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label htmlFor="quick" className="sr-only">
            Текст шутки
          </label>
          <textarea
            id="quick"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit()}
            rows={2}
            placeholder="Вставьте шутку и получите разбор за минуту"
            className={cx(inputCls, 'flex-1 resize-none bg-transparent px-0 text-[17px] leading-relaxed focus:bg-transparent focus:ring-0')}
          />
          <Button onClick={submit} className="self-end">
            Разобрать
          </Button>
        </div>
      </Section>

      {next && (
        <Section title="Ближайшее мероприятие" aside={<button onClick={() => openCommunity('events')} className="text-[13px] text-brand hover:underline cursor-pointer">Все</button>} flush>
          <div className="flex items-center gap-3 px-4 py-3">
            <DateTile iso={next.date} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-muted">{EVENT_KIND[next.kind]}</div>
              <div className="text-[15px] font-medium leading-snug">{next.title}</div>
              <div className="text-[13px] text-muted">
                {fmtTime(next.date)} · {next.place}
              </div>
            </div>
            <Button
              size="sm"
              variant={next.joined ? 'secondary' : 'primary'}
              onClick={() => {
                toggleEvent(next.id)
                toast(next.joined ? 'Вы отменили запись' : 'Вы записаны', next.joined ? 'info' : 'ok')
              }}
            >
              {next.joined ? 'Вы идёте' : 'Записаться'}
            </Button>
          </div>
        </Section>
      )}

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Мой месяц" footer={POINTS_RULE + '.'}>
          <div className="flex items-center gap-5">
            <Ring value={me.points} max={top[0].points} label={`${me.place}`} sub="место" />
            <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
              <Stat label="Очки" value={me.points} />
              <Stat label="Лайки" value={me.likes} />
              <Stat label="Разборы" value={me.comments} />
              <Stat label="Посещения" value={me.visits} />
            </dl>
          </div>
          {me.place > 1 && (
            <p className="mt-4 rounded-[10px] bg-fill px-3.5 py-2.5 text-[14px] leading-snug text-ink-2">
              До первого места {plural(top[0].points - me.points, ['очко', 'очка', 'очков'])}. Это примерно {Math.ceil((top[0].points - me.points) / 2)} разборов чужих шуток.
            </p>
          )}
        </Section>

        <Section title="Рейтинг гильдии" aside={<button onClick={() => openCommunity('rating')} className="text-[13px] text-brand hover:underline cursor-pointer">Весь</button>} footer={PRIZE + '.'}>
          <Podium top={top} />
        </Section>
      </div>

      {best && (
        <Section title="Шутка недели" flush>
          <button onClick={() => openCommunity('feed')} className="block w-full px-5 py-4 text-left hover:bg-fill/40 cursor-pointer rounded-[14px]">
            <p className="font-title text-[17px] font-semibold leading-snug sm:text-[22px]">{best.text}</p>
            <div className="mt-3 flex items-center gap-2 text-[13px] text-muted">
              <span className="font-medium text-ink">{best.author}</span>
              <span>·</span>
              <Heart className="size-3.5 fill-brand text-brand" />
              <span className="tabular">{best.likes}</span>
            </div>
          </button>
        </Section>
      )}

      <Section title="Свежее в ленте" aside={<button onClick={() => openCommunity('feed')} className="text-[13px] text-brand hover:underline cursor-pointer">Вся лента</button>} flush>
        <div className="hairline">
          {feed.map((p) => (
            <button key={p.id} onClick={() => openCommunity('feed')} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-fill/40 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-fill-2 text-[11px] font-semibold text-ink-2" aria-hidden>
                {p.author
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-muted">
                  {p.author} · {ago(p.createdAt)}
                </span>
                <span className="line-clamp-2 block text-[15px] leading-snug">{p.text}</span>
              </span>
              <span className="tabular shrink-0 text-[13px] text-muted">{p.comments.length} отв.</span>
            </button>
          ))}
        </div>
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Новичкам" flush>
          <button onClick={() => openCommunity('learn')} className="block w-full p-4 text-left hover:bg-fill/40 cursor-pointer rounded-[14px] sm:p-5">
            <div className="text-[13px] text-muted">Совет дня</div>
            <div className="mt-0.5 text-[16px] font-semibold">{tip.title}</div>
            <p className="mt-1 text-[14px] leading-snug text-ink-2">{tip.text}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium text-brand">
              С чего начать и словарь комика <ArrowRight className="size-4" />
            </span>
          </button>
        </Section>

        <Section title="Черновики в работе" footer="Сюда попадают шутки из Генератора идей, сохранённые в Докторе и добавленные вручную в Библиотеку." flush>
          {drafts.length ? (
            <div className="hairline">
              {drafts.slice(0, 3).map((j) => (
                <button key={j.id} onClick={() => sendTo('doctor', j.text)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-fill/40 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{j.title}</span>
                    <span className="block text-[13px] text-muted">
                      {TOPICS[j.topic]} · {ago(j.updatedAt)}
                    </span>
                  </span>
                  <span className="text-[14px] font-medium text-brand">Разобрать</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="p-4 text-[15px] text-muted">Черновиков нет. Начните с идеи.</p>
          )}
        </Section>
      </div>
    </div>
  )
}

function Step({ n, route, icon, title, value, unit, hint }: { n: number; route: Route; icon: ReactNode; title: string; value: number; unit: string; hint: string }) {
  const { go } = useStore()
  return (
    <li>
      <button onClick={() => go(route)} className="group flex h-full w-full flex-col rounded-[14px] bg-white p-4 text-left transition-shadow hover:shadow-[0_2px_10px_rgba(29,32,35,.08)] cursor-pointer">
        <div className="flex items-center justify-between">
          <span className="grid size-8 place-items-center rounded-full bg-fill text-ink-2 transition-colors group-hover:bg-brand group-hover:text-white">{icon}</span>
          <span className="tabular text-[13px] text-faint">{n} из 4</span>
        </div>
        <div className="mt-3 text-[15px] font-semibold">{title}</div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="tabular font-title text-[28px] font-bold leading-none">{value}</span>
          <span className="text-[13px] text-muted">{unit}</span>
        </div>
        <div className="mt-0.5 text-[13px] text-muted">{hint}</div>
      </button>
    </li>
  )
}

function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso)
  return (
    <span className="w-11 shrink-0 text-center" aria-label={fmtDate(iso)}>
      <span className="tabular block font-title text-[22px] font-bold leading-none">{d.getDate()}</span>
      <span className="block text-[11px] text-muted">{d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</span>
    </span>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="tabular text-[17px] font-semibold">{value}</dd>
    </div>
  )
}

// Кольцо прогресса: сколько очков от лидера месяца
export function Ring({ value, max, label, sub }: { value: number; max: number; label: string; sub: string }) {
  const r = 34
  const c = 2 * Math.PI * r
  const p = Math.min(1, value / Math.max(1, max))
  return (
    <div className="relative size-[88px] shrink-0">
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="#f2f3f7" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke="#ff0032" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} className="transition-[stroke-dasharray] duration-700" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">
        <div>
          <div className="tabular font-title text-[22px] font-bold">{label}</div>
          <div className="mt-0.5 text-[11px] text-muted">{sub}</div>
        </div>
      </div>
    </div>
  )
}

export function Podium({ top }: { top: ReturnType<typeof useRating> }) {
  const order = [top[1], top[0], top[2]].filter(Boolean)
  const h: Record<number, string> = { 1: 'h-24', 2: 'h-16', 3: 'h-12' }
  return (
    <div className="grid grid-cols-3 items-end gap-2">
      {order.map((s) => (
        <div key={s.member.id} className="flex flex-col items-center text-center">
          <span className={cx('grid size-10 place-items-center rounded-full text-[13px] font-semibold', s.member.id === ME ? 'bg-brand text-white' : 'bg-fill-2 text-ink-2')}>
            {s.member.name
              .split(' ')
              .map((w) => w[0])
              .join('')}
          </span>
          <span className="mt-1.5 line-clamp-1 text-[13px] font-medium">{s.member.name.split(' ')[0]}</span>
          <span className="tabular text-[11px] text-muted">{s.points} оч.</span>
          <span className={cx('mt-2 grid w-full place-items-center rounded-t-[10px] font-title text-[22px] font-bold', h[s.place], s.place === 1 ? 'bg-ink text-white' : 'bg-fill text-ink-2')}>
            {s.place}
          </span>
        </div>
      ))}
    </div>
  )
}
