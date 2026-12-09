import type { ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronRight, X } from 'lucide-react'
import type { JokeStatus } from '../types'
import { STATUSES } from '../config'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ---------- Кнопки ----------
type Variant = 'primary' | 'secondary' | 'tinted' | 'plain' | 'danger'
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md'; icon?: ReactNode }) {
  const v: Record<Variant, string> = {
    primary: 'bg-brand text-white hover:bg-brand-press',
    secondary: 'bg-fill text-ink hover:bg-fill-2',
    tinted: 'bg-white text-ink hover:bg-fill-2',
    plain: 'text-brand hover:bg-brand-tint',
    danger: 'text-brand hover:bg-brand-tint',
  }
  const s = { sm: 'h-8 px-3 text-[14px] gap-1.5', md: 'h-11 px-4 text-[15px] gap-2' }
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex max-w-full items-center justify-center rounded-[10px] font-medium whitespace-nowrap transition-colors duration-150 active:opacity-70 disabled:opacity-40 disabled:pointer-events-none cursor-pointer',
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

// ---------- Заголовок экрана (iOS large title) ----------
export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-title text-[28px] font-bold leading-tight tracking-[-0.01em] sm:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-[60ch] text-[15px] leading-snug text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

// ---------- Секция и строки списка ----------
export function Section({
  title,
  aside,
  footer,
  children,
  className,
  flush,
}: {
  title?: string
  aside?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
  flush?: boolean
}) {
  return (
    <section className={cx('mb-8', className)}>
      {(title || aside) && (
        <div className="mb-2 flex items-baseline justify-between gap-3 px-4">
          {title && <h2 className="text-[13px] font-medium text-muted">{title}</h2>}
          {aside}
        </div>
      )}
      <div className={cx('group-box', !flush && 'p-4 sm:p-5')}>{children}</div>
      {footer && <p className="mt-2 px-4 text-[13px] leading-snug text-muted">{footer}</p>}
    </section>
  )
}

export function List({ children }: { children: ReactNode }) {
  return <div className="hairline">{children}</div>
}

export function Row({
  title,
  detail,
  leading,
  trailing,
  onClick,
  chevron,
}: {
  title: ReactNode
  detail?: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  chevron?: boolean
}) {
  const inner = (
    <>
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug">{title}</span>
        {detail && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{detail}</span>}
      </span>
      {trailing && <span className="shrink-0 text-[14px] text-muted">{trailing}</span>}
      {chevron && <ChevronRight className="size-4 shrink-0 text-faint" />}
    </>
  )
  const cls = 'flex w-full items-center gap-3 px-4 py-3 text-left'
  return onClick ? (
    <button onClick={onClick} className={cx(cls, 'transition-colors hover:bg-fill/60 active:bg-fill cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]')}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  )
}

// ---------- Сегментированный переключатель ----------
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: [T, string][]
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div role="tablist" className={cx('inline-flex rounded-[9px] bg-fill-2 p-0.5', className)}>
      {options.map(([k, label]) => (
        <button
          key={k}
          role="tab"
          aria-selected={value === k}
          type="button"
          onClick={() => onChange(k)}
          className={cx(
            'h-8 flex-1 whitespace-nowrap rounded-[7px] px-2 text-[13px] sm:px-3 font-medium transition-all duration-150 cursor-pointer',
            value === k ? 'bg-white text-ink shadow-[0_1px_3px_rgba(29,32,35,.12)]' : 'text-ink-2 hover:text-ink',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// ---------- Поля ----------
export const inputCls =
  'w-full rounded-[10px] bg-fill px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-faint focus:bg-white focus:ring-2 focus:ring-ink/10'

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cx('relative', className)}>
      <select {...rest} className={cx(inputCls, 'appearance-none pr-9 cursor-pointer')}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-muted">{label}</span>
      {children}
    </label>
  )
}

// ---------- Статус ----------
export const STATUS_COLOR: Record<JokeStatus, string> = {
  backlog: '#969fa8',
  draft: '#b16c19',
  ready: '#0070e5',
  tested: '#008f2f',
}
export function StatusBadge({ status }: { status: JokeStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
      <span className="size-1.5 rounded-full" style={{ background: STATUS_COLOR[status] }} />
      {STATUSES[status]}
    </span>
  )
}

// ---------- Оценки ----------
const scoreColor = (v: number) => (v >= 8 ? '#008f2f' : v >= 6 ? '#b16c19' : '#ff0032')

export function Meter({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[15px]">{label}</span>
        <span className="tabular text-[15px] font-semibold" style={{ color: scoreColor(value) }}>
          {value}
          <span className="font-normal text-faint"> из 10</span>
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-fill">
        <div className="grow-x h-full rounded-full" style={{ width: `${value * 10}%`, background: scoreColor(value) }} />
      </div>
      {hint && <div className="mt-1.5 text-[13px] text-muted">{hint}</div>}
    </div>
  )
}

export function Thinking({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 py-6 text-[15px] text-muted fade-in" role="status">
      <span className="flex gap-1">
        <i className="dot size-1.5 rounded-full bg-brand" />
        <i className="dot size-1.5 rounded-full bg-brand" />
        <i className="dot size-1.5 rounded-full bg-brand" />
      </span>
      {text}
    </div>
  )
}

export function SourceNote({ source, error }: { source: 'llm' | 'demo'; error?: string }) {
  return (
    <span className="text-[13px] text-muted">
      {source === 'llm' ? 'Ответ языковой модели' : 'Демо-ответ без сети'}
      {error && <span className="text-brand">. Модель не ответила: {error.slice(0, 70)}</span>}
    </span>
  )
}

// ---------- Лист (модальное окно) ----------
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const first = box.current?.querySelector<HTMLElement>('[autofocus], input, textarea, select') ?? box.current?.querySelector<HTMLElement>('button')
    first?.focus()
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close.current()
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea, select, [href]')]
      if (!f.length) return
      const [a, z] = [f[0], f[f.length - 1]]
      if (e.shiftKey && document.activeElement === a) (e.preventDefault(), z.focus())
      else if (!e.shiftKey && document.activeElement === z) (e.preventDefault(), a.focus())
    }
    window.addEventListener('keydown', on)
    return () => {
      window.removeEventListener('keydown', on)
      opener?.focus?.()
    }
  }, [open])
  if (!open) return null
  // Портал в body: иначе лист, открытый из шапки с backdrop-blur, зажимается в её 56 px
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 fade-in sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx('sheet-in max-h-[92vh] w-full overflow-auto rounded-t-[20px] bg-canvas sm:rounded-[20px]', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-canvas/95 px-5 pb-3 pt-4 backdrop-blur">
          <h3 className="text-[17px] font-semibold">{title}</h3>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-fill-2 text-muted hover:text-ink cursor-pointer" aria-label="Закрыть">
            <X className="size-4" />
          </button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="text-[17px] font-semibold">{title}</div>
      <p className="max-w-sm text-[15px] text-muted">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Rating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  if (!onChange)
    return (
      <span className="flex gap-1" role="img" aria-label={`Оценка ${value} из 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={cx('size-2 rounded-full', n <= value ? 'bg-ink' : 'bg-fill-2')} />
        ))}
      </span>
    )
  return (
    <div className="-mr-1.5 flex" role="radiogroup" aria-label="Личная оценка">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          role="radio"
          aria-checked={n === value}
          className="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-fill"
          aria-label={`Оценка ${n} из 5`}
        >
          <span className={cx('size-3 rounded-full transition-colors', n <= value ? 'bg-ink' : 'bg-fill-2')} />
        </button>
      ))}
    </div>
  )
}

// ---------- Форматирование ----------
export const ago = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'только что'
  if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`
  const days = Math.floor(diff / 86400)
  if (days === 1) return 'вчера'
  if (days < 7) return `${days} дн. назад`
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

export const fmtDate = (iso: string) => {
  const s = new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

// Русские формы числа: plural(5, ['шутка', 'шутки', 'шуток']) → «5 шуток»
export const plural = (n: number, [one, few, many]: [string, string, string]) => {
  const m10 = n % 10
  const m100 = n % 100
  const w = m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many
  return `${n} ${w}`
}

export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export const fmtSec = (s: number) => (s < 60 ? `${s} с` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)

export const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
