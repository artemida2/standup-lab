import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Armchair,
  Bell,
  BookOpen,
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
import { COMMUNITY, PROFILE } from '../config'
import { Segmented, Sheet, ago, cx } from './ui'
import type { Role } from '../types'
import { DemoTour } from './DemoTour'

const I = 'size-[19px]'
// Порядок разделов повторяет путь шутки: написать, разобрать, проверить, выступить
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
  const { role, setRole, toast } = useStore()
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
        <Segmented<Role>
          options={[
            ['member', 'Участник'],
            ['admin', 'Админ гильдии'],
          ]}
          value={role}
          onChange={(r) => {
            setRole(r)
            toast(r === 'admin' ? 'Включена роль админа: в Комьюнити появилась вкладка «Участники»' : 'Включена роль участника', 'info')
          }}
          className="flex w-full"
        />
        <p className="mt-2 px-1 text-[13px] leading-snug text-muted">
          В рабочей версии роль не переключается вручную: она приходит из группы в корпоративном SSO. Админ видит участников, отмечает посещения и подводит итоги месяца.
        </p>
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

function Notifications() {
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
        className="relative grid size-9 place-items-center rounded-full text-ink-2 hover:bg-fill cursor-pointer"
        aria-label={unread ? `Уведомления, непрочитанных: ${unread}` : 'Уведомления'}
      >
        <Bell className="size-[19px]" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-brand ring-2 ring-white" />}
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
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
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

export function Layout({ children }: { children: ReactNode }) {
  const { route, go, role } = useStore()
  const [more, setMore] = useState(false)
  const [profile, setProfile] = useState(false)
  const [tour, setTour] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => mainRef.current?.focus({ preventScroll: true }), [route])

  return (
    <div className="min-h-screen overflow-x-clip lg:flex">
      {/* Боковая панель, как в iPadOS */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-line bg-white lg:flex">
        <div className="flex h-16 items-center px-6">
          <button onClick={() => go('home')} className="cursor-pointer" aria-label="На главную">
            <Wordmark />
          </button>
        </div>
        <nav className="flex-1 overflow-auto px-3" aria-label="Разделы">
          {GROUPS.map(([g, label]) => (
            <div key={g} className="mb-4 space-y-0.5">
              {label && <div className="px-3 pb-1 text-[13px] text-faint">{label}</div>}
              {NAV.filter((n) => n.group === g).map((n) => (
                <NavItem key={n.id} {...n} />
              ))}
            </div>
          ))}
        </nav>
        <div className="space-y-0.5 border-t border-line px-3 py-3">
          <AiStatus />
          <button onClick={() => setTour(true)} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[15px] text-ink-2 hover:bg-fill cursor-pointer">
            <Play className={cx(I, 'text-muted')} />
            Демо-тур
          </button>
        </div>
        <div className="flex items-center gap-1 border-t border-line px-3 py-3">
          <button onClick={() => setProfile(true)} className="flex min-w-0 flex-1 items-center gap-3 rounded-[10px] px-2 py-1.5 text-left hover:bg-fill cursor-pointer">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fill-2 text-[13px] font-semibold">{initials(PROFILE.name)}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[15px] font-medium">{PROFILE.name}</span>
              <span className="block truncate text-[13px] text-muted">{role === 'admin' ? 'Админ гильдии' : COMMUNITY.name}</span>
            </span>
          </button>
          <Notifications />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Верхняя строка на телефоне */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line/70 bg-canvas/90 px-4 backdrop-blur-xl lg:hidden">
          <button onClick={() => go('home')} className="cursor-pointer" aria-label="На главную">
            <Wordmark />
          </button>
          <div className="flex items-center">
            <button onClick={() => setTour(true)} className="grid size-9 place-items-center rounded-full text-ink-2 hover:bg-fill cursor-pointer" aria-label="Демо-тур">
              <Play className="size-[19px]" />
            </button>
            <Notifications />
          </div>
        </header>

        <main ref={mainRef} tabIndex={-1} className="mx-auto max-w-[920px] px-4 pb-28 pt-6 outline-none sm:px-8 lg:pb-16 lg:pt-12">
          {children}
        </main>
      </div>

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

      <ProfileSheet open={profile} onClose={() => setProfile(false)} />

      {tour && <DemoTour onClose={() => setTour(false)} />}
      <Toasts />
    </div>
  )
}
