import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Flame,
  Library,
  Lightbulb,
  ListOrdered,
  Mic,
  Plus,
  Stethoscope,
  Theater,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { Button, Card, StatusBadge, ago, cx, fmtDate } from '../components/ui'
import { popularTopics } from '../data/seed'
import { PROFILE, TOPICS } from '../config'
import type { Activity } from '../types'

const ACT_ICON: Record<Activity['kind'], ReactNode> = {
  doctor: <Stethoscope className="size-4" />,
  idea: <Lightbulb className="size-4" />,
  set: <ListOrdered className="size-4" />,
  library: <Library className="size-4" />,
  community: <Users className="size-4" />,
  hall: <Theater className="size-4" />,
}

export function Home() {
  const { jokes, ideas, sets, activities, openMics, go, sendTo } = useStore()
  const tested = jokes.filter((j) => j.status === 'tested').length
  const ready = jokes.filter((j) => j.status === 'ready').length
  const draft = jokes.filter((j) => j.status === 'draft').length
  const ideaJokes = jokes.filter((j) => j.status === 'idea').length
  const nextMic = [...openMics].filter((m) => new Date(m.date) > new Date()).sort((a, b) => a.date.localeCompare(b.date))[0]

  const stats: { label: string; value: number; note: string; icon: ReactNode; to: Route }[] = [
    { label: 'Сохранённых шуток', value: jokes.length, note: `${ready} готовы к сцене`, icon: <Library className="size-5" />, to: 'library' },
    { label: 'Готовых выступлений', value: sets.length, note: sets[0] ? `${sets[0].duration} мин · ${sets[0].title.slice(0, 18)}…` : 'Соберите первый сет', icon: <ListOrdered className="size-5" />, to: 'sets' },
    { label: 'Идей в работе', value: ideas.length + draft, note: `${ideas.length} идей · ${draft} черновиков`, icon: <Lightbulb className="size-5" />, to: 'ideas' },
    { label: 'Проверено на сцене', value: tested, note: 'Смех — лучшая метрика', icon: <Mic className="size-5" />, to: 'library' },
  ]

  const funnel = [
    { label: 'Идеи', value: ideas.length + ideaJokes, color: '#d0d5dd' },
    { label: 'В работе', value: draft, color: '#f79009' },
    { label: 'Готовы', value: ready, color: '#2e6bff' },
    { label: 'На сцене', value: tested, color: '#12b76a' },
  ]
  const fMax = Math.max(...funnel.map((f) => f.value), 1)

  const tools: { to: Route; title: string; text: string; icon: ReactNode }[] = [
    { to: 'doctor', title: 'Доктор шуток', text: 'Разбор, оценки, 3 новых панча', icon: <Stethoscope className="size-5" /> },
    { to: 'ideas', title: 'Генератор идей', text: 'Свежие заходы без баянов', icon: <Lightbulb className="size-5" /> },
    { to: 'hall', title: 'Симулятор зала', text: 'Прогноз реакции аудитории', icon: <Theater className="size-5" /> },
    { to: 'sets', title: 'Конструктор', text: 'Порядок, хронометраж, LPM', icon: <ListOrdered className="size-5" /> },
  ]

  return (
    <div className="space-y-6">
      {/* Приветствие */}
      <section className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-white sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-[380px] rounded-full bg-brand/25 blur-3xl" />
        <div className="pointer-events-none absolute right-10 top-8 hidden opacity-[0.07] lg:block">
          <Mic className="size-56" strokeWidth={1.2} />
        </div>
        <div className="relative max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
            <span className="size-1.5 rounded-full bg-brand" /> {PROFILE.level}
          </div>
          <h1 className="font-display text-[26px] font-bold leading-tight sm:text-4xl">Привет, комик!</h1>
          <p className="mt-3 text-lg text-white/75 sm:text-xl">
            Сегодня хороший день, чтобы написать шутку, которая <span className="font-semibold text-white">разорвёт зал</span>.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" icon={<Plus className="size-5" />} onClick={() => sendTo('doctor', '')}>
              Создать новую шутку
            </Button>
            <Button size="lg" variant="ghost" className="!text-white hover:!bg-white/10" onClick={() => go('ideas')} icon={<Lightbulb className="size-5" />}>
              Нет идеи? Сгенерировать
            </Button>
          </div>
        </div>
      </section>

      {/* Метрики */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4 stagger">
        {stats.map((s) => (
          <button key={s.label} onClick={() => go(s.to)} className="card group p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-canvas text-ink/70 group-hover:bg-brand-soft group-hover:text-brand">{s.icon}</span>
              <ArrowUpRight className="size-4 text-muted opacity-0 transition group-hover:opacity-100" />
            </div>
            <div className="mt-4 font-display text-3xl font-bold">{s.value}</div>
            <div className="mt-0.5 text-sm font-medium">{s.label}</div>
            <div className="mt-1 truncate text-xs text-muted">{s.note}</div>
          </button>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* Путь материала */}
          <Card className="p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Путь материала</h2>
              <span className="text-sm text-muted">от идеи до сцены</span>
            </div>
            <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
              {funnel.map((f, i) => (
                <div key={f.label}>
                  <div className="flex h-28 items-end rounded-xl bg-canvas p-1.5">
                    <div className="bar-grow w-full rounded-lg" style={{ height: `${Math.max(12, (f.value / fMax) * 100)}%`, background: f.color, transformOrigin: 'bottom', animationDelay: `${i * 0.08}s` }} />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-display text-xl font-bold">{f.value}</span>
                    <span className="truncate text-xs text-muted sm:text-sm">{f.label}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-sm text-ink/80">
              <b>Подсказка:</b> у вас {draft} {draft === 1 ? 'черновик' : 'черновика'} в работе. Прогоните их через Доктора шуток перед открытым микрофоном.
            </p>
          </Card>

          {/* Быстрый доступ */}
          <section>
            <h2 className="mb-3 font-display text-lg font-bold">Инструменты</h2>
            <div className="grid gap-3 sm:grid-cols-2 stagger">
              {tools.map((t) => (
                <button key={t.to} onClick={() => go(t.to)} className="card group flex items-center gap-4 p-4 text-left transition hover:border-ink/20 hover:shadow-md cursor-pointer">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-white transition group-hover:bg-brand">{t.icon}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{t.title}</span>
                    <span className="block text-sm text-muted">{t.text}</span>
                  </span>
                  <ArrowRight className="size-4 text-muted transition group-hover:translate-x-1 group-hover:text-ink" />
                </button>
              ))}
            </div>
          </section>

          {/* Последние шутки */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Последние шутки</h2>
              <Button variant="ghost" size="sm" onClick={() => go('library')}>
                Вся библиотека <ArrowRight className="size-3.5" />
              </Button>
            </div>
            <div className="divide-y divide-line">
              {[...jokes]
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                .slice(0, 4)
                .map((j) => (
                  <div key={j.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{j.title}</span>
                        <StatusBadge status={j.status} />
                        <span className="text-xs text-muted">v{j.version} · {TOPICS[j.topic]}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-sm text-muted">{j.text}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => sendTo('doctor', j.text)} icon={<Stethoscope className="size-3.5" />}>
                      К доктору
                    </Button>
                  </div>
                ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {nextMic && (
            <Card className="overflow-hidden">
              <div className="bg-brand px-5 py-4 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80">
                  <CalendarDays className="size-4" /> Ближайший микрофон
                </div>
                <div className="mt-1 font-display text-lg font-bold">{nextMic.title}</div>
              </div>
              <div className="space-y-1 p-5 text-sm">
                <div className="font-medium">{fmtDate(nextMic.date)}, {new Date(nextMic.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div>
                <div className="text-muted">{nextMic.place}</div>
                <div className="flex items-center justify-between pt-3">
                  <span className="text-muted">
                    Свободно {nextMic.slots - nextMic.taken} из {nextMic.slots}
                  </span>
                  <Button size="sm" variant={nextMic.joined ? 'outline' : 'dark'} onClick={() => go('community')}>
                    {nextMic.joined ? 'Вы записаны' : 'Записаться'}
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <Flame className="size-4 text-brand" /> Популярно в сообществе
            </h2>
            <div className="space-y-3">
              {popularTopics.map((t, i) => (
                <button key={t.name} onClick={() => go('ideas')} className="flex w-full items-center gap-3 text-left cursor-pointer group">
                  <span className="w-5 text-sm font-bold text-muted">{i + 1}</span>
                  <span className="flex-1 text-sm font-medium group-hover:text-brand">{t.name}</span>
                  <span className="text-xs text-muted">{t.count} шуток</span>
                  <span className="w-11 text-right text-xs font-semibold text-ok">{t.trend}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 font-display text-base font-bold">Последние действия</h2>
            <div className="space-y-4">
              {activities.slice(0, 6).map((a) => (
                <div key={a.id} className="flex gap-3">
                  <span className={cx('grid size-8 shrink-0 place-items-center rounded-lg', a.kind === 'doctor' ? 'bg-brand-soft text-brand' : 'bg-canvas text-ink/60')}>{ACT_ICON[a.kind]}</span>
                  <div className="min-w-0">
                    <div className="text-sm leading-snug">{a.text}</div>
                    <div className="mt-0.5 text-xs text-muted">{ago(a.at)}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-canvas px-3 py-2 text-xs text-muted">
              <CheckCircle2 className="size-3.5 text-ok" /> Данные сохраняются в браузере
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
