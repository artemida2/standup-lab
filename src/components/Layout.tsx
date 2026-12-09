import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import {
  Armchair,
  Bell,
  BookOpen,
  ChevronDown,
  House,
  Lightbulb,
  ListOrdered,
  MessagesSquare,
  MoreHorizontal,
  Play,
  SlidersHorizontal,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { PROFILE } from '../config'
import { Segmented, Sheet, ago, cx, plural } from './ui'
import type { Role } from '../types'
import { DemoTour } from './DemoTour'
import { SideRail } from './SideRail'
import { ME } from '../data/seed'

const I = 'size-[19px]'
// Порядок разделов повторяет путь шутки: идея, шутка, разбор, проверка на зале, выступление
export const NAV: { id: Route; label: string; short: string; icon: ReactNode; group: 'top' | 'work' | 'guild' }[] = [
  { id: 'home', label: 'Главная', short: 'Главная', icon: <House className={I} />, group: 'top' },
  { id: 'ideas', label: 'Генератор идей', short: 'Идеи', icon: <Lightbulb className={I} />, group: 'work' },
  { id: 'doctor', label: 'Доктор шуток', short: 'Доктор', icon: <Stethoscope className={I} />, group: 'work' },
  { id: 'hall', label: 'Симулятор зала', short: 'Зал', icon: <Armchair className={I} />, group: 'work' },
  { id: 'sets', label: 'Выступления', short: 'Сеты', icon: <ListOrdered className={I} />, group: 'work' },
  { id: 'library', label: 'Библиотека шуток', short: 'Библиотека', icon: <BookOpen className={I} />, group: 'work' },
  { id: 'community', label: 'Комьюнити', short: 'Гильдия', icon: <MessagesSquare className={I} />, group: 'guild' },
]
const GROUPS = [
  ['top', ''],
  ['work', 'Работа над материалом'],
  ['guild', 'Гильдия'],
] as const
const TABBAR: Route[] = ['home', 'doctor', 'library', 'community']

export function Wordmark() {
  return (
    <span className="font-title text-[15px] font-bold uppercase tracking-[0.02em]">
      Standup<span className="text-brand"> Lab</span>
    </span>
  )
}

function initials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
}

function NavItem({ id, label, icon, onClick }: { id: Route; label: string; icon: ReactNode; onClick?: () => void }) {
  const { route, go } = useStore()
  const active = route === id
  return (
    <button
      onClick={() => {
        go(id)
        onClick?.()
      }}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[15px] transition-colors cursor-pointer',
        active ? 'bg-fill-2 font-medium text-ink' : 'text-ink-2 hover:bg-fill',
      )}
    >
      <span className={active ? 'text-brand' : 'text-muted'}>{icon}</span>
      {label}
    </button>
  )
}

function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { role, setRole, hideMe, setHideMe, members, setMeBlocked, toast } = useStore()
  const blocked = !!members.find((m) => m.id === ME)?.blocked
  const demoRole: Role | 'blocked' = blocked ? 'blocked' : role
  return (
    <Sheet open={open} onClose={onClose} title="Профиль">
      <div className="group-box flex items-center gap-3 p-4">
        <span className="grid size-12 place-items-center rounded-full bg-fill-2 text-[15px] font-semibold">{initials(PROFILE.name)}</span>
        <span className="leading-tight">
          <span className="block text-[17px] font-semibold">{PROFILE.name}</span>
          <span className="block text-[13px] text-muted">{PROFILE.level}</span>
        </span>
      </div>
      <div className="mt-5">
        <span className="mb-1.5 block px-1 text-[13px] text-muted">Роль в демо</span>
        <Segmented<Role | 'blocked'>
          options={[
            ['member', 'Участник'],
            ['admin', 'Админ гильдии'],
            ['blocked', 'Заблокирован'],
          ]}
          value={demoRole}
          onChange={(r) => {
            setMeBlocked(r === 'blocked')
            setRole(r === 'admin' ? 'admin' : 'member')
            toast(
              r === 'admin' ? 'Включена роль админа: в Комьюнити появилась вкладка «Участники»' : r === 'blocked' ? 'Вы смотрите глазами заблокированного участника: откройте Гильдию' : 'Включена роль участника',
              'info',
            )
          }}
          className="flex w-full"
        />
        <p className="mt-2 px-1 text-[13px] leading-snug text-muted">
          В рабочей версии роль не переключается вручную: она приходит из группы в корпоративном SSO. Админ модерирует ленту, видит участников, отмечает посещения и подводит итоги месяца.
        </p>
      </div>
      <div className="mt-5">
        <span className="mb-1.5 block px-1 text-[13px] text-muted">Приватность</span>
        <button
          role="switch"
          aria-checked={hideMe}
          onClick={() => {
            setHideMe(!hideMe)
            toast(hideMe ? 'Вы снова видны в рейтинге' : 'Вы скрыты из рейтинга', 'info')
          }}
          className="group-box flex w-full items-center gap-3 p-4 text-left cursor-pointer"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">Не показывать меня в рейтинге</span>
            <span className="block text-[13px] leading-snug text-muted">Очки продолжают копиться, но другие участники не видят вас в таблице и на подиуме.</span>
          </span>
          <span className={cx('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors', hideMe ? 'bg-ok' : 'bg-fill-2')}>
            <span className={cx('absolute top-[2px] size-[27px] rounded-full bg-white shadow transition-[left]', hideMe ? 'left-[22px]' : 'left-[2px]')} />
          </span>
        </button>
      </div>
    </Sheet>
  )
}

function AiStatus({ onClick }: { onClick?: () => void }) {
  const { settings, go } = useStore()
  const live = settings.mode === 'llm'
  return (
    <button
      onClick={() => {
        go('settings')
        onClick?.()
      }}
      className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[15px] text-ink-2 hover:bg-fill cursor-pointer"
    >
      <SlidersHorizontal className={cx(I, 'text-muted')} />
      <span className="flex-1">Подключение ИИ</span>
      <span className="flex items-center gap-1.5 text-[13px] text-muted">
        <span className={cx('size-1.5 rounded-full', live ? 'bg-ok' : 'bg-faint')} />
        {live ? 'Модель' : 'Демо'}
      </span>
    </button>
  )
}

function Notifications({ dark = false }: { dark?: boolean }) {
  const { notifications, readNotifications } = useStore()
  const [open, setOpen] = useState(false)
  const unread = notifications.filter((n) => !n.read).length
  return (
    <>
      <button
        onClick={() => {
          setOpen(true)
          readNotifications()
        }}
        className={cx('relative grid size-9 place-items-center rounded-full cursor-pointer', dark ? 'text-white/80 hover:bg-white/10' : 'text-ink-2 hover:bg-fill')}
        aria-label={unread ? `Уведомления, непрочитанных: ${unread}` : 'Уведомления'}
      >
        <Bell className="size-[19px]" />
        {unread > 0 && <span className={cx('absolute right-1.5 top-1.5 size-2 rounded-full bg-brand ring-2', dark ? 'ring-[#140c0e]' : 'ring-white')} />}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Уведомления">
        <div className="group-box hairline">
          {notifications.map((n) => (
            <div key={n.id} className="px-4 py-3">
              <div className="text-[15px]">{n.text}</div>
              <div className="mt-0.5 text-[13px] text-muted">{ago(n.at)}</div>
            </div>
          ))}
        </div>
      </Sheet>
    </>
  )
}

function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-28" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex max-w-md items-center gap-4 rounded-[14px] bg-ink/95 py-3 pl-4 pr-3 text-[15px] text-white shadow-[0_8px_24px_rgba(13,16,18,.25)] sheet-in">
          <span className="flex-1">{t.text}</span>
          {t.action && (
            <button
              onClick={() => {
                t.action!.run()
                dismissToast(t.id)
              }}
              className="rounded-lg px-2 py-1 text-[15px] font-semibold text-[#f98983] hover:bg-white/10 cursor-pointer"
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

// На Главной в начале страницы зал тёмный: шапка и док тоже тёмные, пока не включился свет
function useStageDark(route: Route) {
  const [dark, setDark] = useState(route === 'home')
  useEffect(() => {
    if (route !== 'home') return setDark(false)
    let raf = 0
    const check = () => {
      raf = 0
      const w = document.querySelector<HTMLElement>('.st-wrap')
      if (!w) return setDark(false)
      // шапка тёмная, пока под ней тёмная сцена
      setDark(w.getBoundingClientRect().bottom - innerHeight * 0.06 > 64)
    }
    const on = () => (raf ||= requestAnimationFrame(check))
    check()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
    }
  }, [route])
  return dark
}

// Сет-лист: все разделы на листке комика, открывается по логотипу
function SetList({ open, onClose, onProfile, onTour }: { open: boolean; onClose: () => void; onProfile: () => void; onTour: () => void }) {
  const { route, go, jokes, ideas, sets, posts, settings } = useStore()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('[aria-current="page"], button')?.focus()
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', on)
    return () => {
      removeEventListener('keydown', on)
      opener?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  const drafts = jokes.filter((j) => j.status === 'draft').length
  const ready = jokes.filter((j) => j.status === 'ready').length
  const note: Partial<Record<Route, string>> = {
    home: '',
    ideas: `${ideas.length} в блокноте`,
    doctor: `${drafts} в работе`,
    hall: `${ready} готовы`,
    sets: plural(sets.length, ['сет', 'сета', 'сетов']),
    library: plural(jokes.length, ['шутка', 'шутки', 'шуток']),
    community: plural(posts.length, ['пост', 'поста', 'постов']),
  }
  let n = 0
  return createPortal(
    <div className="sl-scrim fixed inset-0 z-50" onMouseDown={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label="Сет-лист: разделы" className="sl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pt-5">
          <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
            <span className="sl-dot" aria-hidden />
            Сет-лист на сегодня
          </span>
          <button onClick={onClose} className="rounded-full px-2 py-0.5 text-[13px] text-white/45 hover:bg-white/10 hover:text-white cursor-pointer" aria-label="Закрыть">
            Esc
          </button>
        </div>
        {GROUPS.map(([g, label]) => (
          <div key={g} className="px-2.5">
            {label && <div className="mx-2.5 mb-1 mt-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/35">{label}</div>}
            <ol className={g === 'top' ? 'mt-3' : ''}>
              {NAV.filter((x) => x.group === g).map((x) => {
                const i = ++n
                const on = route === x.id
                return (
                  <li key={x.id} className="sl-item" style={{ animationDelay: `${40 + i * 30}ms` }}>
                    <button
                      onClick={() => {
                        go(x.id)
                        onClose()
                      }}
                      aria-current={on ? 'page' : undefined}
                      className={cx('group grid w-full grid-cols-[38px_1fr_auto] items-center rounded-[14px] px-2.5 py-2 text-left cursor-pointer transition-colors', on ? 'bg-white/[.08]' : 'hover:bg-white/[.06]')}
                    >
                      <b className={cx('tabular font-title text-[15px] font-bold', on ? 'text-brand' : 'text-white/30 group-hover:text-brand')}>{String(i).padStart(2, '0')}</b>
                      <span className="text-[17px] font-semibold leading-tight text-white">{x.label}</span>
                      {on ? (
                        <span className="flex items-center gap-1.5 text-[13px] font-medium text-brand">
                          <span className="sl-dot" aria-hidden />
                          на сцене
                        </span>
                      ) : (
                        <span className="text-[13px] text-white/40">{note[x.id]}</span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/10 px-5 pb-5 pt-4">
          {[
            [`Подключение ИИ · ${settings.mode === 'llm' ? 'модель' : 'демо'}`, () => (go('settings'), onClose())],
            ['Профиль и роль', () => (onClose(), onProfile())],
            ['Презентация', () => (onClose(), onTour())],
          ].map(([t, fn]) => (
            <button key={t as string} onClick={fn as () => void} className="rounded-full bg-white/[.08] px-3 py-1.5 text-[13px] text-white/80 hover:bg-white/15 hover:text-white cursor-pointer">
              {t as string}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { route, go, role } = useStore()
  const [more, setMore] = useState(false)
  const [profile, setProfile] = useState(false)
  const [tour, setTour] = useState(false)
  const [setlist, setSetlist] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const dark = useStageDark(route)
  const closeSet = useCallback(() => setSetlist(false), [])
  const home = route === 'home'
  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [route])

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Шапка на компьютере: логотип открывает сет-лист, справа профиль и уведомления */}
      <header
        className={cx(
          'fixed inset-x-0 top-0 z-40 hidden h-16 items-center gap-3 px-6 transition-[background-color,border-color,color] duration-300 lg:flex',
          dark ? 'border-b border-transparent text-white' : 'border-b border-line/70 bg-canvas/85 text-ink backdrop-blur-xl',
        )}
      >
        <button
          onClick={() => setSetlist(true)}
          className={cx('-ml-2 flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 cursor-pointer', dark ? 'hover:bg-white/10' : 'hover:bg-fill-2')}
          aria-label="Открыть сет-лист разделов"
          title="Сет-лист"
        >
          <Wordmark />
          <ChevronDown className="size-4 opacity-60" />
        </button>
        <div className="ml-auto flex items-center gap-1">
          <AiPill dark={dark} />
          <button onClick={() => setTour(true)} className={cx('flex h-9 items-center gap-2 rounded-full px-3 text-[14px] cursor-pointer', dark ? 'text-white/80 hover:bg-white/10' : 'text-ink-2 hover:bg-fill-2')}>
            <Play className="size-4" />
            Презентация
          </button>
          <Notifications dark={dark} />
          <button onClick={() => setProfile(true)} className={cx('ml-1 flex items-center gap-2 rounded-full py-1 pl-1 pr-3 cursor-pointer', dark ? 'hover:bg-white/10' : 'hover:bg-fill-2')}>
            <span className={cx('grid size-8 place-items-center rounded-full text-[13px] font-semibold', dark ? 'bg-white/15' : 'bg-fill-2')}>{initials(PROFILE.name)}</span>
            <span className="text-left leading-tight">
              <span className="block text-[14px] font-medium">{PROFILE.name.split(' ')[0]}</span>
              <span className={cx('block text-[11px]', dark ? 'text-white/55' : 'text-muted')}>{role === 'admin' ? 'Админ гильдии' : 'Участник'}</span>
            </span>
          </button>
        </div>
      </header>

      {/* Верхняя строка на телефоне */}
      <header
        className={cx(
          'sticky top-0 z-30 flex h-14 items-center justify-between px-4 backdrop-blur-xl transition-colors lg:hidden',
          dark ? 'bg-[#0c0708]/80 text-white' : 'border-b border-line/70 bg-canvas/90',
        )}
      >
        <button onClick={() => setSetlist(true)} className="flex items-center gap-1 cursor-pointer" aria-label="Открыть сет-лист разделов">
          <Wordmark />
          <ChevronDown className="size-4 opacity-60" />
        </button>
        <div className="flex items-center">
          <button onClick={() => setTour(true)} className={cx('grid size-9 place-items-center rounded-full cursor-pointer', dark ? 'text-white/80 hover:bg-white/10' : 'text-ink-2 hover:bg-fill')} aria-label="Презентация">
            <Play className="size-[19px]" />
          </button>
          <Notifications dark={dark} />
        </div>
      </header>

      {home ? (
        <main ref={mainRef} tabIndex={-1} className="outline-none">
          {children}
        </main>
      ) : (
        // Основная колонка 960 px; на экранах от 1400 px справа появляется сводка
        <div className="mx-auto flex max-w-[960px] gap-8 px-4 sm:px-8 min-[1400px]:max-w-[1320px]">
          <main ref={mainRef} tabIndex={-1} className="min-w-0 flex-1 pb-28 pt-6 outline-none lg:pb-36 lg:pt-28">
            {children}
          </main>
          <SideRail />
        </div>
      )}

      {/* Док на компьютере */}
      <nav
        aria-label="Разделы"
        className={cx(
          'fixed bottom-5 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-1 rounded-[22px] border p-1.5 backdrop-blur-xl backdrop-saturate-150 transition-colors duration-300 lg:flex',
          dark ? 'border-white/12 bg-[#140c0e]/60' : 'border-line bg-white/85 shadow-[0_10px_30px_-12px_rgba(13,16,18,.28)]',
        )}
      >
        {NAV.map((n, i) => (
          <Fragment key={n.id}>
            {(i === 1 || i === NAV.length - 1) && <span className={cx('mx-1 h-8 w-px', dark ? 'bg-white/15' : 'bg-line')} aria-hidden />}
            <DockItem {...n} dark={dark} />
          </Fragment>
        ))}
      </nav>

      {/* Нижняя панель вкладок на телефоне */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Разделы">
        <div className="grid grid-cols-5">
          {TABBAR.map((id) => {
            const n = NAV.find((x) => x.id === id)!
            return (
              <button
                key={id}
                onClick={() => go(id)}
                aria-current={route === id ? 'page' : undefined}
                className={cx('flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] cursor-pointer', route === id ? 'text-brand' : 'text-muted')}
              >
                {n.icon}
                {n.short}
              </button>
            )
          })}
          <button
            onClick={() => setMore(true)}
            className={cx('flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] cursor-pointer', !TABBAR.includes(route) ? 'text-brand' : 'text-muted')}
          >
            <MoreHorizontal className={I} />
            Ещё
          </button>
        </div>
      </nav>

      <Sheet open={more} onClose={() => setMore(false)} title="Разделы">
        <div className="group-box space-y-0.5 p-2">
          {NAV.filter((n) => !TABBAR.includes(n.id)).map((n) => (
            <NavItem key={n.id} {...n} onClick={() => setMore(false)} />
          ))}
          <AiStatus onClick={() => setMore(false)} />
          <button
            onClick={() => {
              setMore(false)
              setProfile(true)
            }}
            className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[15px] text-ink-2 hover:bg-fill cursor-pointer"
          >
            <UserRound className={cx(I, 'text-muted')} />
            <span className="flex-1">Профиль и роль</span>
            <span className="text-[13px] text-muted">{role === 'admin' ? 'Админ' : 'Участник'}</span>
          </button>
        </div>
      </Sheet>

      <SetList open={setlist} onClose={closeSet} onProfile={() => setProfile(true)} onTour={() => setTour(true)} />
      <ProfileSheet open={profile} onClose={() => setProfile(false)} />

      {tour && <DemoTour onClose={() => setTour(false)} />}
      <Toasts />
    </div>
  )
}

function DockItem({ id, short, icon, dark }: { id: Route; short: string; icon: ReactNode; dark: boolean }) {
  const { route, go } = useStore()
  const active = route === id
  return (
    <button
      onClick={() => go(id)}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'relative flex w-[68px] flex-col items-center gap-1 rounded-[16px] pb-1.5 pt-2 text-[11px] font-medium transition-colors cursor-pointer',
        dark ? (active ? 'text-white' : 'text-white/65 hover:bg-white/10 hover:text-white') : active ? 'text-brand' : 'text-muted hover:bg-fill hover:text-ink',
      )}
    >
      {icon}
      {short}
      {active && <span className="absolute -bottom-0.5 size-1 rounded-full bg-brand" aria-hidden />}
    </button>
  )
}

function AiPill({ dark }: { dark: boolean }) {
  const { settings, go } = useStore()
  const live = settings.mode === 'llm'
  return (
    <button onClick={() => go('settings')} className={cx('flex h-9 items-center gap-2 rounded-full px-3 text-[14px] cursor-pointer', dark ? 'text-white/80 hover:bg-white/10' : 'text-ink-2 hover:bg-fill-2')} title="Подключение ИИ">
      <span className={cx('size-1.5 rounded-full', live ? 'bg-ok' : dark ? 'bg-white/40' : 'bg-faint')} />
      {live ? 'Модель' : 'Демо-движок'}
    </button>
  )
}
