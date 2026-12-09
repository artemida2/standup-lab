import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Armchair, ArrowRight, Heart, Lightbulb, Mic, Stethoscope } from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { POINTS_RULE, PRIZE, useRating } from '../store/rating'
import { Button, ago, cx, fmtDate, fmtTime, plural } from '../components/ui'
import { Mic3D } from '../components/Mic3D'
import { PROFILE, TOPICS } from '../config'
import { EVENT_KIND } from './Community'
import { ME, tips } from '../data/seed'

const daysTo = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000))

export function Home() {
  const { jokes, ideas, posts, events, members, sets, go, sendTo, toast, toggleEvent, openCommunity } = useStore()
  const rating = useRating()
  const publicRating = useRating(false)

  const drafts = [...jokes].filter((j) => j.status === 'draft').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const ready = jokes.filter((j) => j.status === 'ready')
  const upcoming = [...events].filter((m) => new Date(m.date) > new Date()).sort((a, b) => a.date.localeCompare(b.date))
  const next = upcoming[0]
  const concert = upcoming.find((e) => e.kind === 'concert')
  const me = rating.find((r) => r.member.id === ME)!
  const top = publicRating.slice(0, 3)
  // Шутка недели: больше всех лайков среди опубликованных за 7 дней
  const weekPosts = posts.filter((p) => Date.now() - new Date(p.createdAt).getTime() < 7 * 86400000)
  const best = [...(weekPosts.length ? weekPosts : posts)].sort((a, b) => b.likes - a.likes)[0]
  const feed = posts.slice(0, 3)
  const tip = tips[new Date().getDate() % tips.length]
  const firstName = PROFILE.name.split(' ')[0]

  const onStage = useMemo(() => [...posts].filter((p) => p.text.length <= 150).sort((a, b) => b.likes - a.likes).slice(0, 4).map((p) => p.text), [posts])

  return (
    <div>
      <Stage
        name={firstName}
        sub={
          concert
            ? `Свет в зале погашен. До итогового концерта ${plural(daysTo(concert.date), ['день', 'дня', 'дней'])}, ${plural(drafts.length, ['шутка', 'шутки', 'шуток'])} в работе.`
            : `Свет в зале погашен. ${plural(drafts.length, ['шутка', 'шутки', 'шуток'])} в работе.`
        }
        jokes={onStage}
        onSubmit={(t) => {
          if (t.trim().split(/\s+/).length < 4) return toast('Нужна шутка хотя бы из нескольких слов', 'error')
          sendTo('doctor', t.trim())
        }}
      />

      <section className="lit-sheet">
        <div className="mx-auto max-w-[1180px] px-4 pb-32 pt-10 sm:px-8 lg:pb-36">
          <Reveal>
            <h2 className="font-title text-[28px] font-bold leading-tight sm:text-[32px]">Свет включили.</h2>
            <p className="mb-6 mt-1.5 text-[17px] text-muted">Вот что у вас и у гильдии на этой неделе.</p>
          </Reveal>

          <div className="bento">
            {/* Ближайшее мероприятие */}
            <Reveal area="event" className="tile bg-brand text-white" delay={0}>
              {next ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[13px] text-white/75">
                        {EVENT_KIND[next.kind]} · {fmtDate(next.date)}, {fmtTime(next.date)}
                      </div>
                      <div className="mt-1.5 font-title text-[22px] font-bold leading-tight">{next.title}</div>
                    </div>
                    <span className="shrink-0 text-center leading-none" aria-hidden>
                      <span className="tabular block font-title text-[40px] font-bold">{new Date(next.date).getDate()}</span>
                      <span className="block text-[13px] text-white/75">{new Date(next.date).toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</span>
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-[14px] text-white/85">{next.place}</span>
                    <button
                      onClick={() => {
                        if (members.find((m) => m.id === ME)?.blocked) return toast('Админ гильдии закрыл вам запись на мероприятия', 'error')
                        toggleEvent(next.id)
                        toast(next.going.includes(ME) ? 'Вы отменили запись' : 'Вы записаны. Посещение отметит админ гильдии', next.going.includes(ME) ? 'info' : 'ok')
                      }}
                      className="h-9 shrink-0 rounded-[10px] bg-white px-4 text-[14px] font-semibold text-ink hover:bg-white/90 cursor-pointer"
                    >
                      {next.going.includes(ME) ? 'Вы идёте ✓' : 'Пойду'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-[15px]">Ближайших мероприятий пока нет.</div>
              )}
            </Reveal>

            {/* Мой месяц */}
            <Reveal area="month" className="tile" delay={70}>
              <div className="text-[13px] text-muted">Мой месяц</div>
              <div className="mt-2 flex items-center gap-4">
                <Ring value={me.points} max={top[0].points} label={`${me.place}`} sub="место" />
                <div>
                  <div className="tabular font-title text-[28px] font-bold leading-none">{me.points}</div>
                  <div className="mt-1 text-[13px] text-muted">{plural(me.points, ['очко', 'очка', 'очков']).replace(/^\d+ /, '')}</div>
                </div>
              </div>
              <p className="mt-3 text-[13px] leading-snug text-muted">{me.place > 1 ? `До лидера ${plural(top[0].points - me.points, ['очко', 'очка', 'очков'])}` : 'Вы лидер месяца'}</p>
            </Reveal>

            {/* Проверить в зале */}
            <Reveal area="hall" className="tile" delay={140}>
              <button onClick={() => go('hall')} className="flex h-full flex-col justify-between text-left cursor-pointer" title="Открыть Симулятор зала">
                <span className="text-[13px] text-muted">Симулятор зала</span>
                <Eq />
                <span className="text-[15px] font-semibold">
                  {plural(ready.length, ['шутка готова', 'шутки готовы', 'шуток готовы'])} к залу
                </span>
              </button>
            </Reveal>

            {/* Путь шутки */}
            <Reveal area="path" className="tile" delay={0}>
              <div className="text-[13px] text-muted">Путь шутки</div>
              <ol className="mt-3 grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                <Step route="ideas" icon={<Lightbulb className="size-4" />} title="Генератор идей" value={ideas.length} hint={`${plural(ideas.length, ['идея', 'идеи', 'идей']).replace(/^\d+ /, '')} в блокноте`} />
                <Step route="doctor" icon={<Stethoscope className="size-4" />} title="Доктор шуток" value={drafts.length} hint="в работе" />
                <Step route="hall" icon={<Armchair className="size-4" />} title="Симулятор зала" value={ready.length} hint="готовы" />
                <Step
                  route="sets"
                  icon={<Mic className="size-4" />}
                  title="Выступить"
                  value={concert ? daysTo(concert.date) : sets.length}
                  hint={concert ? 'дн. до концерта' : 'сетов'}
                  hot
                />
              </ol>
            </Reveal>

            {/* Рейтинг */}
            <Reveal area="pod" className="tile" delay={70}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-muted">Рейтинг гильдии</span>
                <button onClick={() => openCommunity('rating')} className="text-[13px] font-medium text-brand hover:underline cursor-pointer">
                  Весь рейтинг
                </button>
              </div>
              <div className="my-4 flex-1 content-end">
                <Podium top={top} />
              </div>
              <p className="text-[13px] leading-snug text-muted">
                {PRIZE}. Очки: {POINTS_RULE.toLowerCase()}.
              </p>
            </Reveal>

            {/* Шутка недели */}
            {best && (
              <Reveal area="joke" className="tile bg-brand-tint" delay={0}>
                <button onClick={() => openCommunity('feed')} className="flex h-full flex-col justify-between text-left cursor-pointer">
                  <span className="text-[13px] text-muted">Шутка недели</span>
                  <span className="my-3 font-title text-[17px] font-semibold leading-snug sm:text-[22px]">{best.text}</span>
                  <span className="flex items-center gap-2 text-[13px] text-muted">
                    <span className="font-medium text-ink">{best.author}</span>·
                    <Heart className="size-3.5 fill-brand text-brand" />
                    <span className="tabular">{best.likes}</span>
                  </span>
                </button>
              </Reveal>
            )}

            {/* Лента */}
            <Reveal area="feed" className="tile justify-start" delay={0}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-muted">Свежее в ленте</span>
                <button onClick={() => openCommunity('feed')} className="text-[13px] font-medium text-brand hover:underline cursor-pointer">
                  Вся лента
                </button>
              </div>
              <div className="mt-3 grid gap-2">
                {feed.map((p) => (
                  <button key={p.id} onClick={() => openCommunity('feed')} className="rounded-[14px] bg-fill px-3.5 py-3 text-left hover:bg-fill-2 cursor-pointer">
                    <span className="line-clamp-2 block text-[15px] leading-snug">{p.text}</span>
                    <span className="mt-1 block text-[13px] text-muted">
                      {p.author} · {ago(p.createdAt)} · {plural(p.comments.length, ['разбор', 'разбора', 'разборов'])}
                    </span>
                  </button>
                ))}
              </div>
            </Reveal>

            {/* Шутки в работе */}
            <Reveal area="drafts" className="tile justify-start" delay={70}>
              <span className="text-[13px] text-muted">Шутки в работе</span>
              {drafts.length ? (
                <div className="mt-2 flex-1">
                  {drafts.slice(0, 3).map((j) => (
                    <button key={j.id} onClick={() => sendTo('doctor', j.text)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-2 rounded-[10px] px-2 py-2 text-left hover:bg-fill cursor-pointer">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px]">{j.title}</span>
                        <span className="block text-[13px] text-muted">{TOPICS[j.topic]}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-brand" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 flex-1 text-[15px] text-muted">Шуток в работе нет. Возьмите шутку из бэклога или найдите идею.</p>
              )}
              <p className="mt-2 text-[11px] leading-snug text-faint">Статус «В работе» в Библиотеке. Нажмите, чтобы отправить в Доктор шуток</p>
            </Reveal>

            {/* Новичкам */}
            <Reveal area="new" className="tile bg-ink text-white" delay={140}>
              <button onClick={() => openCommunity('learn')} className="flex h-full flex-col justify-between text-left cursor-pointer">
                <span className="text-[13px] text-white/60">Новичкам · совет дня</span>
                <span className="my-3">
                  <span className="block font-title text-[17px] font-bold leading-snug">{tip.title}</span>
                  <span className="mt-1.5 line-clamp-3 block text-[13px] leading-snug text-white/70">{tip.text}</span>
                </span>
                <span className="grid size-9 place-items-center rounded-full bg-white/12">
                  <ArrowRight className="size-4" />
                </span>
              </button>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  )
}

/* ================= Зал ================= */

function Stage({ name, sub, jokes, onSubmit }: { name: string; sub: string; jokes: string[]; onSubmit: (t: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLElement>(null)
  const light = useRef(0)
  const [text, setText] = useState('')

  // --p от 0 до 1, пока сцена уезжает вверх: гасим надписи, без перерисовки React
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const el = wrap.current
      if (!el) return
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight * 0.6)))
      light.current = p
      el.style.setProperty('--p', p.toFixed(3))
    }
    const on = () => (raf ||= requestAnimationFrame(update))
    update()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div ref={wrap} className="st-wrap">
      <section ref={stage} className="st" aria-label="Сцена">
        <div className="st-wall" />
        <div className="st-neon" aria-hidden>
          <div className="st-wash" />
          <div className="st-neon-1">
            STAND<b>U</b>P
          </div>
          <div className="st-neon-2">lab · стендап-сообщество</div>
        </div>
        <div className="st-spot" />
        <div className="st-lip" />
        <Mic3D light={light} />
        <Crowd />

        <div className="st-hello">
          <h1 className="font-title text-[22px] font-bold leading-tight">Привет, {name}.</h1>
          <p className="mt-2 text-[15px] leading-snug text-white/60">Добро пожаловать в стендап-сообщество MWS. {sub}</p>
        </div>

        <div className="st-cue">
          <Subtitles jokes={jokes} />
          <form
            className="mx-auto mt-3 flex max-w-[600px] gap-1.5 rounded-[16px] border border-white/12 bg-white/[.07] p-1.5 backdrop-blur-md"
            onSubmit={(e) => {
              e.preventDefault()
              onSubmit(text)
            }}
          >
            <label htmlFor="stage-joke" className="sr-only">
              Ваша шутка
            </label>
            <input
              id="stage-joke"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ваша шутка. Доктор шуток разберёт её…"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent px-3 text-[15px] text-white outline-none placeholder:text-white/45"
            />
            <Button type="submit">В Доктор шуток</Button>
          </form>
        </div>

        <div className="st-hint flex flex-col items-center gap-2 text-center text-[13px] leading-tight text-white/55" aria-hidden>
          <span className="st-wheel" />
          Листайте
          <br />
          дальше
        </div>
      </section>
    </div>
  )
}

// Комик на сцене читает шутку: сетап, пауза, панч
function Subtitles({ jokes }: { jokes: string[] }) {
  const [shown, setShown] = useState('')
  useEffect(() => {
    if (!jokes.length) return
    let alive = true
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    ;(async () => {
      for (let i = 0; alive; i = (i + 1) % jokes.length) {
        const parts = jokes[i].split(/(?<=[.!?…])\s+/)
        const setup = parts.length > 1 ? parts.slice(0, -1).join(' ') : ''
        const punch = parts[parts.length - 1]
        let out = ''
        setShown('')
        for (const [k, chunk] of [setup, punch].entries()) {
          if (!chunk) continue
          if (out) out += ' '
          if (reduce) out += chunk
          else
            for (const ch of chunk) {
              if (!alive) return
              out += ch
              setShown(out)
              await sleep(ch === ' ' ? 28 : 40)
            }
          setShown(out)
          if (k === 0) await sleep(900)
        }
        if (!alive) return
        await sleep(3000)
      }
    })()
    return () => {
      alive = false
    }
  }, [jokes])

  return (
    <>
      <p className="st-line" aria-live="off">
        {shown}
        <span className="st-caret" />
      </p>
    </>
  )
}

// Зрители со спины: два ряда силуэтов, мы сидим среди них
export function Crowd() {
  const svg = useMemo(() => {
    let s = 7
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280
    const W = 1600
    const H = 260
    const person = (x: number, base: number, sc: number) => {
      const r = 26 * sc
      const sh = 70 * sc
      const hy = base - sh - r * 0.8
      return `<g class="h" style="animation-delay:${(rnd() * 0.3).toFixed(2)}s"><path d="M${x - sh} ${base} Q${x - sh * 0.9} ${base - sh * 0.9} ${x} ${base - sh * 1.02} Q${x + sh * 0.9} ${base - sh * 0.9} ${x + sh} ${base} Z"/><ellipse cx="${x}" cy="${hy}" rx="${r * 0.86}" ry="${r}"/></g><ellipse class="rim" cx="${x}" cy="${hy}" rx="${r * 0.86}" ry="${r}" stroke-dasharray="${r * 1.2} ${r * 9}"/>`
    }
    let out = ''
    for (let x = 40; x < W; x += 120 + rnd() * 40) out += person(x, H - 40, 0.95 + rnd() * 0.2)
    for (let x = 0; x < W; x += 150 + rnd() * 50) out += person(x + 60, H + 20, 1.35 + rnd() * 0.2)
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${out}</svg>`
  }, [])
  return <div className="st-crowd" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
}

/* ================= Плитки ================= */

function Reveal({ children, className, area, delay = 0 }: { children: ReactNode; className?: string; area?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('is-in')
          io.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={cx('reveal', className)} data-area={area} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

function Eq() {
  const bars = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ h: 35 + ((i * 37) % 65), d: -((i * 0.37) % 1.6), t: 0.9 + ((i * 0.23) % 0.9) })), [])
  return (
    <span className="eq my-3" aria-hidden>
      {bars.map((b, i) => (
        <i key={i} style={{ height: `${b.h}%`, animationDelay: `${b.d}s`, animationDuration: `${b.t}s` }} />
      ))}
    </span>
  )
}

function Step({ route, icon, title, value, hint, hot }: { route: Route; icon: ReactNode; title: string; value: number; hint: string; hot?: boolean }) {
  const { go } = useStore()
  return (
    <li>
      <button onClick={() => go(route)} className={cx('group flex h-full w-full flex-col justify-between gap-3 rounded-[14px] p-3 text-left transition-colors cursor-pointer', hot ? 'bg-brand-tint hover:bg-[#ffe3e9]' : 'bg-fill hover:bg-fill-2')}>
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          <span className={hot ? 'text-brand' : 'text-ink-2'}>{icon}</span>
          {title}
        </span>
        <span>
          <span className={cx('tabular block font-title text-[28px] font-bold leading-none', hot && 'text-brand')}>{value}</span>
          <span className="mt-1 block text-[13px] text-muted">{hint}</span>
        </span>
      </button>
    </li>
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
  const h: Record<number, string> = { 1: 'h-28', 2: 'h-20', 3: 'h-14' }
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
          <span className={cx('mt-2 grid w-full place-items-start justify-center rounded-t-[12px] pt-2 font-title text-[22px] font-bold', h[s.place], s.place === 1 ? 'bg-brand text-white' : 'bg-fill text-ink-2')}>
            {s.place}
          </span>
        </div>
      ))}
    </div>
  )
}
