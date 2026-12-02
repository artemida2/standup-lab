import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Bell,
  Library,
  Lightbulb,
  LayoutDashboard,
  ListOrdered,
  Menu,
  Mic,
  PlayCircle,
  Settings,
  Sparkles,
  Stethoscope,
  Theater,
  Users,
  X,
  CheckCircle2,
  Info,
  AlertTriangle,
} from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { COMMUNITY, PROFILE } from '../config'
import { ago, cx } from './ui'
import { DemoTour } from './DemoTour'

export const NAV: { id: Route; label: string; icon: ReactNode; hint: string }[] = [
  { id: 'home', label: 'Главная', icon: <LayoutDashboard className="size-[18px]" />, hint: 'Обзор' },
  { id: 'doctor', label: 'Доктор шуток', icon: <Stethoscope className="size-[18px]" />, hint: 'Разбор и правка' },
  { id: 'ideas', label: 'Генератор идей', icon: <Lightbulb className="size-[18px]" />, hint: 'Заходы и темы' },
  { id: 'hall', label: 'Симулятор зала', icon: <Theater className="size-[18px]" />, hint: 'Прогноз реакции' },
  { id: 'sets', label: 'Конструктор выступлений', icon: <ListOrdered className="size-[18px]" />, hint: 'Сет и хронометраж' },
  { id: 'library', label: 'Библиотека шуток', icon: <Library className="size-[18px]" />, hint: 'Весь материал' },
  { id: 'community', label: 'Комьюнити', icon: <Users className="size-[18px]" />, hint: COMMUNITY.short },
]

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5 cursor-pointer">
      <span className="grid size-9 place-items-center rounded-xl bg-brand text-white">
        <Mic className="size-[18px]" strokeWidth={2.4} />
      </span>
      <span className="whitespace-nowrap font-display text-[17px] font-extrabold tracking-tight">
        STANDUP<span className="text-brand"> LAB</span>
      </span>
    </button>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { route, go, jokes, settings } = useStore()
  const inWork = jokes.filter((j) => j.status === 'draft').length
  return (
    <nav className="flex h-full flex-col gap-1 p-4">
      {NAV.map((n) => (
        <button
          key={n.id}
          onClick={() => {
            go(n.id)
            onNavigate?.()
          }}
          className={cx(
            'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] font-medium transition cursor-pointer',
            route === n.id ? 'bg-ink text-white' : 'text-ink/75 hover:bg-canvas hover:text-ink',
          )}
        >
          <span className={cx(route === n.id ? 'text-brand' : 'text-ink/50 group-hover:text-ink')}>{n.icon}</span>
          <span className="flex-1">{n.label}</span>
          {n.id === 'library' && inWork > 0 && (
            <span className={cx('rounded-full px-1.5 text-[11px] font-bold', route === n.id ? 'bg-white/15' : 'bg-canvas text-muted')}>{inWork}</span>
          )}
        </button>
      ))}

      <div className="mt-auto space-y-3 pt-6">
        <button
          onClick={() => {
            go('settings')
            onNavigate?.()
          }}
          className={cx(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] font-medium transition cursor-pointer',
            route === 'settings' ? 'bg-ink text-white' : 'text-ink/75 hover:bg-canvas',
          )}
        >
          <Settings className="size-[18px] opacity-60" />
          Подключение ИИ
        </button>
        <div className="rounded-2xl bg-ink p-4 text-white">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <Sparkles className="size-4 text-brand" />
            {settings.mode === 'llm' ? 'Модель подключена' : 'Демо-режим ИИ'}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-white/60">
            {settings.mode === 'llm' ? `${settings.model} · ответы генерирует модель` : 'Работает без сети. Подключите модель в настройках.'}
          </p>
        </div>
      </div>
    </nav>
  )
}

function Notifications() {
  const { notifications, readNotifications } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const unread = notifications.filter((n) => !n.read).length
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [])
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => {
          setOpen(!open)
          if (!open) setTimeout(readNotifications, 1500)
        }}
        className="relative grid size-10 place-items-center rounded-xl border border-line bg-white hover:border-ink/30 cursor-pointer"
        aria-label="Уведомления"
      >
        <Bell className="size-[18px]" />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 top-12 z-40 w-80 p-2 shadow-xl animate-pop">
          <div className="px-3 py-2 text-sm font-semibold">Уведомления</div>
          {notifications.map((n) => (
            <div key={n.id} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-canvas">
              <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-line' : 'bg-brand')} />
              <div>
                <div className="text-sm">{n.text}</div>
                <div className="text-xs text-muted">{ago(n.at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Toasts() {
  const { toasts } = useStore()
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-xl animate-fade-up">
          {t.tone === 'ok' ? <CheckCircle2 className="size-4 text-ok" /> : t.tone === 'error' ? <AlertTriangle className="size-4 text-brand" /> : <Info className="size-4 text-white/70" />}
          {t.text}
        </div>
      ))}
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { go } = useStore()
  const [mobile, setMobile] = useState(false)
  const [tour, setTour] = useState(false)

  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
          <button className="grid size-10 place-items-center rounded-xl hover:bg-canvas lg:hidden cursor-pointer" onClick={() => setMobile(true)} aria-label="Меню">
            <Menu className="size-5" />
          </button>
          <Logo onClick={() => go('home')} />
          <span className="ml-3 hidden rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted md:inline">{COMMUNITY.name}</span>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setTour(true)}
              className="hidden h-10 items-center gap-2 rounded-xl bg-brand-soft px-3.5 text-sm font-semibold text-brand hover:bg-[#ffe0e7] sm:flex cursor-pointer"
            >
              <PlayCircle className="size-4" />
              Демо-тур
            </button>
            <Notifications />
            <div className="ml-1 flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2">
              <span className="grid size-9 place-items-center rounded-full bg-ink text-sm font-bold text-white">
                {PROFILE.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </span>
              <span className="hidden leading-tight xl:block">
                <span className="block text-sm font-semibold">{PROFILE.name}</span>
                <span className="block text-xs text-muted">{PROFILE.handle}</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[272px] shrink-0 border-r border-line bg-white lg:block">
          <Sidebar />
        </aside>

        {mobile && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setMobile(false)} />
            <div className="absolute inset-y-0 left-0 w-[280px] bg-white shadow-2xl animate-fade-up">
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Logo />
                <button onClick={() => setMobile(false)} className="grid size-9 place-items-center rounded-lg hover:bg-canvas cursor-pointer" aria-label="Закрыть">
                  <X className="size-5" />
                </button>
              </div>
              <div className="h-[calc(100%-4rem)]">
                <Sidebar onNavigate={() => setMobile(false)} />
              </div>
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-[1240px]">{children}</div>
        </main>
      </div>

      {tour && <DemoTour onClose={() => setTour(false)} />}
      <Toasts />
    </div>
  )
}
