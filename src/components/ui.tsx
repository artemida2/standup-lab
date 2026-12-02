import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useEffect } from 'react'
import { Sparkles, X } from 'lucide-react'
import type { JokeStatus } from '../types'
import { STATUSES } from '../config'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'dark' | 'ghost' | 'outline' | 'soft'
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode }) {
  const v: Record<Variant, string> = {
    primary: 'bg-brand text-white hover:bg-brand-dark shadow-[0_6px_16px_-6px_rgba(255,0,50,.55)]',
    dark: 'bg-ink text-white hover:bg-graphite',
    ghost: 'text-ink hover:bg-canvas',
    outline: 'border border-line bg-white text-ink hover:border-ink/30',
    soft: 'bg-brand-soft text-brand hover:bg-[#ffe0e7]',
  }
  const s = { sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg', md: 'h-10 px-4 text-sm gap-2 rounded-xl', lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl' }
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex max-w-full items-center justify-center font-semibold whitespace-nowrap transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        v[variant],
        s[size],
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('card', className)}>
      {children}
    </div>
  )
}

export function PageHeader({ title, subtitle, icon, actions }: { title: string; subtitle: string; icon: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-up">
      <div className="flex items-start gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-white">{icon}</div>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-muted">{subtitle}</p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2 sm:shrink-0">{actions}</div>}
    </div>
  )
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: Record<T, string> | [T, string][]
  value: T
  onChange: (v: T) => void
  size?: 'sm' | 'md'
}) {
  const entries = Array.isArray(options) ? options : (Object.entries(options) as [T, string][])
  return (
    <div className="flex flex-wrap gap-2">
      {entries.map(([k, label]) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={cx(
            'rounded-full border font-medium transition cursor-pointer',
            size === 'sm' ? 'px-3 py-1 text-[13px]' : 'px-3.5 py-1.5 text-sm',
            value === k ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink/80 hover:border-ink/30',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">{children}</div>
}

export const inputCls =
  'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-muted/70 focus:border-ink/40 focus:ring-4 focus:ring-ink/5'

const STATUS_CLS: Record<JokeStatus, string> = {
  idea: 'bg-[#f2f4f7] text-[#475467]',
  draft: 'bg-[#fff6e5] text-[#b54708]',
  ready: 'bg-[#eaf2ff] text-[#1d4ed8]',
  tested: 'bg-[#e7f8ef] text-[#067647]',
}
export function StatusBadge({ status }: { status: JokeStatus }) {
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_CLS[status])}>{STATUSES[status]}</span>
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink/70', className)}>{children}</span>
}

const scoreColor = (v: number) => (v >= 8 ? '#12b76a' : v >= 6 ? '#f79009' : '#ff0032')

export function ScoreBar({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-display font-bold" style={{ color: scoreColor(value) }}>
          {value}
          <span className="text-xs font-medium text-muted">/10</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-canvas">
        <div className="bar-grow h-full rounded-full" style={{ width: `${value * 10}%`, background: scoreColor(value) }} />
      </div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  )
}

export function ScoreRing({ value, size = 132, label = 'потенциал' }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 10
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#eef0f3" strokeWidth="10" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={scoreColor(value)}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 10)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-display text-4xl font-bold leading-none">{value}</div>
        <div className="mt-1 text-xs text-muted">{label}</div>
      </div>
    </div>
  )
}

export function Thinking({ text = 'ИИ-редактор читает материал' }: { text?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-white px-5 py-4 text-sm text-muted animate-fade-up">
      <Sparkles className="size-4 text-brand" />
      <span>{text}</span>
      <span className="ml-auto flex gap-1">
        <i className="dot size-1.5 rounded-full bg-brand" />
        <i className="dot size-1.5 rounded-full bg-brand" />
        <i className="dot size-1.5 rounded-full bg-brand" />
      </span>
    </div>
  )
}

export function SourceNote({ source, error }: { source: 'llm' | 'demo'; error?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold', source === 'llm' ? 'bg-[#e7f8ef] text-[#067647]' : 'bg-canvas text-ink/70')}>
        <Sparkles className="size-3" />
        {source === 'llm' ? 'Ответ языковой модели' : 'Демо-движок'}
      </span>
      {error && <span className="text-brand">Модель недоступна, показан демо-ответ ({error.slice(0, 80)})</span>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        className={cx('card max-h-[90vh] w-full overflow-auto p-6 shadow-2xl animate-pop', wide ? 'max-w-3xl' : 'max-w-lg')}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas cursor-pointer" aria-label="Закрыть">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-canvas text-muted">{icon}</div>
      <div className="font-semibold">{title}</div>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  )
}

export function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          className={cx('text-base leading-none transition', onChange && 'cursor-pointer hover:scale-110', n <= value ? 'text-brand' : 'text-line')}
          aria-label={`Оценка ${n}`}
        >
          ●
        </button>
      ))}
    </div>
  )
}

export const ago = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'только что'
  if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`
  const days = Math.floor(diff / 86400)
  if (days === 1) return 'вчера'
  if (days < 7) return `${days} дн назад`
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

export const fmtDate = (iso: string) => {
  const s = new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const fmtSec = (s: number) => (s < 60 ? `${s} сек` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} мин`)

export const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
