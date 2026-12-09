import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '../store/store'
import { useRating } from '../store/rating'
import { ME } from '../data/seed'
import { EVENT_KIND } from '../pages/Community'
import { cx, fmtDate, fmtTime, plural } from './ui'

// Боковая колонка для широких экранов (от 1400 px): занимает пустые поля полезным,
// а основная колонка остаётся узкой, чтобы текст шуток читался удобно.
export function SideRail() {
  const { events, jokes, members, go, sendTo, openCommunity, toggleEvent, toast } = useStore()
  const rating = useRating(false)
  const blocked = !!members.find((m) => m.id === ME)?.blocked
  const now = Date.now()
  const next = events.filter((e) => new Date(e.date).getTime() > now).sort((a, b) => a.date.localeCompare(b.date))[0]
  const going = next?.going.includes(ME)
  const inWork = jokes.filter((j) => j.status === 'draft')
  const top = rating.slice(0, 5)
  const me = rating.find((r) => r.member.id === ME)

  return (
    <aside aria-label="Сводка" className="hidden w-[300px] shrink-0 min-[1400px]:block">
      <div className="sticky top-28 space-y-3 pb-36 pt-6 lg:pt-28">
        {!blocked && next && (
          <Card title="Ближайшее" onMore={() => openCommunity('events')}>
            <div className="text-[13px] text-muted">
              {EVENT_KIND[next.kind]} · {fmtDate(next.date)}, {fmtTime(next.date)}
            </div>
            <div className="mt-1 text-[15px] font-semibold leading-snug">{next.title}</div>
            <div className="mt-0.5 text-[13px] text-muted">
              {next.place} · {plural(next.going.length, ['записался', 'записались', 'записались'])}
            </div>
            <button
              onClick={() => {
                toggleEvent(next.id)
                toast(going ? 'Запись отменена' : 'Вы записаны, отметка о посещении появится после мероприятия')
              }}
              className={cx(
                'mt-3 h-9 w-full rounded-[10px] text-[13px] font-semibold cursor-pointer',
                going ? 'bg-fill text-ink-2 hover:bg-fill-2' : 'bg-brand text-white hover:bg-brand-press',
              )}
            >
              {going ? 'Вы записаны · отменить' : 'Пойду'}
            </button>
          </Card>
        )}

        {!blocked && (
          <Card title="Рейтинг месяца" onMore={() => openCommunity('rating')}>
            <ol className="space-y-2">
              {top.map((r) => (
                <li key={r.member.id} className="flex items-center gap-2.5 text-[13px]">
                  <span className={cx('tabular w-4 text-center font-semibold', r.place === 1 ? 'text-brand' : 'text-muted')}>{r.place}</span>
                  <span className={cx('min-w-0 flex-1 truncate', r.member.id === ME && 'font-semibold')}>{r.member.name}</span>
                  <span className="tabular text-muted">{r.points}</span>
                </li>
              ))}
            </ol>
            {me && me.place > 5 && (
              <div className="mt-2 flex items-center gap-2.5 border-t border-line pt-2 text-[13px]">
                <span className="tabular w-4 text-center font-semibold text-muted">{me.place}</span>
                <span className="flex-1 font-semibold">Вы</span>
                <span className="tabular text-muted">{me.points}</span>
              </div>
            )}
          </Card>
        )}

        <Card title={`Шутки в работе · ${inWork.length}`} onMore={() => go('library')}>
          {inWork.length === 0 ? (
            <p className="text-[13px] text-muted">Пока пусто. Идеи для шуток есть в Генераторе.</p>
          ) : (
            <ul className="space-y-1">
              {inWork.slice(0, 4).map((j) => (
                <li key={j.id}>
                  <button
                    onClick={() => sendTo('doctor', j.text)}
                    className="block w-full truncate rounded-[8px] px-2 py-1.5 text-left text-[13px] hover:bg-fill cursor-pointer"
                    title="Открыть в Докторе шуток"
                  >
                    {j.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </aside>
  )
}

function Card({ title, onMore, children }: { title: string; onMore: () => void; children: ReactNode }) {
  return (
    <section className="rounded-[16px] bg-white p-4">
      <button onClick={onMore} className="group mb-2.5 flex w-full items-center justify-between text-[13px] font-medium text-muted hover:text-ink cursor-pointer">
        {title}
        <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </button>
      {children}
    </section>
  )
}
