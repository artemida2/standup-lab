import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MonitorPlay, Presentation, X } from 'lucide-react'
import { useStore } from '../store/store'
import type { Route, Store } from '../store/store'
import { Button, cx } from './ui'
import { SLIDE_ARCH, SLIDE_FINAL, SLIDE_IMPACT, SLIDE_PROBLEM, SLIDE_SECURITY, SLIDE_SOLUTION, SLIDE_TITLE, SlideCanvas } from '../pitch/slides'
import type { Slide } from '../pitch/slides'

// Демо-тур для жюри. Два режима:
//  product — только продукт (вариант А: слайды идут отдельной презентацией #/pitch)
//  show    — полный показ: слайды и экраны приложения в одном потоке (вариант Б)
// Листать: кнопки, стрелки ← → или кликер. Полный текст выступления: docs/DEMO-SCRIPT.md

type ScreenStep = { kind: 'screen'; route: Route; title: string; text: string; show: string; prepare?: (s: Store) => void }
type SlideStep = { kind: 'slide'; slide: Slide }
type Step = ScreenStep | SlideStep

const SCREENS: ScreenStep[] = [
  {
    kind: 'screen',
    route: 'home',
    title: 'Сцена гильдии',
    text: 'Главная собирает день комика: шутки в работе, ближайшее мероприятие и поле, куда можно сразу вставить шутку на разбор.',
    show: 'Прокрутите: свет в зале включается, видно месяц и шутку недели',
    prepare: (s) => s.setRole('member'),
  },
  {
    kind: 'screen',
    route: 'ideas',
    title: 'Написал: Генератор идей',
    text: 'Тема → идея → шутка. Модель предлагает идеи, по выбранной пишет шутки. Есть сетап без панча — допишет панч и объяснит приём.',
    show: 'Тема «Работа» → Найти идеи → Написать шутки → В бэклог шуток',
  },
  {
    kind: 'screen',
    route: 'doctor',
    title: 'Разобрал: Доктор шуток',
    text: 'Главный экран. Структура сетап → панч, оценки, что убрать, три варианта панча и новая версия рядом с оригиналом.',
    show: 'Нажмите «Разобрать». Можно взять шутку у кого-то из жюри',
  },
  {
    kind: 'screen',
    route: 'hall',
    title: 'Проверил: Симулятор зала',
    text: 'Прогноз реакции корпоративного зала и разбор как на занятии от трёх опытных комиков. Экран честно подписан как прогноз.',
    show: '«Прогнать шутку», показать, где зал проседает',
  },
  {
    kind: 'screen',
    route: 'sets',
    title: 'Выступил: Сеты',
    text: 'Сет на конкретный вечер: порядок, хронометраж под слот, прогон всего сета в зале и сет-лист для сцены.',
    show: 'Открыть сет → «Прогнать в зале» → самая слабая шутка',
  },
  {
    kind: 'screen',
    route: 'community',
    title: 'Гильдия',
    text: 'Центр жизни гильдии: лента шуток на разбор, мероприятия с записью, рейтинг участия за месяц.',
    show: 'Мероприятия → «Пойду»; Рейтинг → как считаются очки',
    prepare: (s) => {
      s.setRole('member')
      s.openCommunity('feed')
    },
  },
  {
    kind: 'screen',
    route: 'community',
    title: 'Гильдия глазами админа',
    text: 'Админ находит участника по ФИО и блокирует, отмечает, кто был и выступал, создаёт мероприятия и выгружает всех в Excel.',
    show: 'Найти «Рябов» → Заблокировать; раскрыть мероприятие → отметки',
    prepare: (s) => {
      s.setRole('admin')
      s.openCommunity('members')
    },
  },
  {
    kind: 'screen',
    route: 'settings',
    title: 'Что уходит в модель',
    text: 'Только текст шутки, без имени автора и профиля. Корпоративная модель по умолчанию, при сбое модели работает демо-движок.',
    show: 'Показать блок «Что уходит в модель»',
    prepare: (s) => s.setRole('member'),
  },
]

const slide = (s: Slide): SlideStep => ({ kind: 'slide', slide: s })
const FLOWS: Record<'product' | 'show', Step[]> = {
  product: SCREENS,
  show: [slide(SLIDE_TITLE), slide(SLIDE_PROBLEM), slide(SLIDE_SOLUTION), ...SCREENS, slide(SLIDE_SECURITY), slide(SLIDE_ARCH), slide(SLIDE_IMPACT), slide(SLIDE_FINAL)],
}

export function DemoTour({ onClose }: { onClose: () => void }) {
  const store = useStore()
  const [mode, setMode] = useState<'product' | 'show' | null>(null)
  const [i, setI] = useState(0)
  const startRole = useRef(store.role)
  const steps = mode ? FLOWS[mode] : []
  const step = steps[i]
  const last = i === steps.length - 1

  const close = () => {
    store.setRole(startRole.current)
    onClose()
  }

  useEffect(() => {
    if (!step || step.kind !== 'screen') return
    step.prepare?.(store)
    if (step.route !== 'community' || !step.prepare) store.go(step.route)
  }, [mode, i]) // eslint-disable-line react-hooks/exhaustive-deps

  // стрелки и кликер, но не когда человек печатает
  useEffect(() => {
    if (!mode) return
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable]')) return
      if (['ArrowRight', 'PageDown'].includes(e.key)) setI((x) => Math.min(steps.length - 1, x + 1))
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) setI((x) => Math.max(0, x - 1))
      else if (e.key === 'Escape') close()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [mode, steps.length]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!mode) {
    return (
      <div className="fixed inset-x-3 bottom-24 z-50 sheet-in sm:left-auto sm:right-6 sm:w-[380px] lg:bottom-6" role="dialog" aria-label="Демо-тур">
        <div className="rounded-[18px] bg-white p-5 shadow-[0_12px_40px_rgba(13,16,18,.18)]">
          <div className="flex items-center justify-between">
            <div className="text-[17px] font-semibold">Демо-тур</div>
            <button onClick={onClose} className="grid size-7 place-items-center rounded-full bg-fill text-muted hover:text-ink cursor-pointer" aria-label="Закрыть тур">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="mt-3 grid gap-2">
            <TourOption
              icon={<Presentation className="size-5" />}
              title="Показ для жюри со слайдами"
              text={`Слайды и продукт одним потоком, ${FLOWS.show.length} шагов, ~10 минут`}
              onClick={() => setMode('show')}
            />
            <TourOption
              icon={<MonitorPlay className="size-5" />}
              title="Только продукт"
              text={`${SCREENS.length} экранов, ~7 минут. Слайды отдельно`}
              onClick={() => setMode('product')}
            />
          </div>
          <a href="#/pitch" className="mt-3 block text-center text-[13px] font-medium text-brand hover:underline">
            Открыть отдельную презентацию
          </a>
        </div>
      </div>
    )
  }

  const controls = (dark: boolean) => (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 flex-wrap gap-1">
        {steps.map((s, n) => (
          <button
            key={n}
            onClick={() => setI(n)}
            aria-label={`Шаг ${n + 1}`}
            className={cx(
              'h-1.5 rounded-full cursor-pointer',
              n === i ? 'w-4 bg-brand' : s.kind === 'slide' ? cx('w-1.5', dark ? 'bg-white/45' : 'bg-ink/35') : cx('w-1.5', dark ? 'bg-white/20' : 'bg-fill-2'),
            )}
          />
        ))}
      </div>
      {i > 0 && (
        <Button variant="secondary" size="sm" onClick={() => setI(i - 1)}>
          Назад
        </Button>
      )}
      <Button size="sm" onClick={() => (last ? close() : setI(i + 1))}>
        {last ? 'Завершить' : 'Дальше'}
      </Button>
    </div>
  )

  if (step.kind === 'slide') {
    return (
      <div className="pz-room" role="dialog" aria-label={`Слайд: ${step.slide.label}`}>
        <SlideCanvas slide={step.slide} />
        <div className="flex items-center gap-4 px-4 py-2.5">
          <span className="tabular text-[13px] text-white/50">
            {i + 1} из {steps.length} · {step.slide.label}
          </span>
          <div className="flex-1">{controls(true)}</div>
          <button onClick={close} className="grid size-8 place-items-center rounded-full bg-white/10 text-white/70 hover:text-white cursor-pointer" aria-label="Закрыть тур">
            <X className="size-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-x-3 bottom-24 z-50 sheet-in sm:left-auto sm:right-6 sm:w-[380px] lg:bottom-6" role="dialog" aria-label="Демо-тур">
      <div key={i} className="fade-in rounded-[18px] bg-white p-5 shadow-[0_12px_40px_rgba(13,16,18,.18)]">
        <div className="flex items-center justify-between text-[13px] text-muted">
          <span className="tabular">
            {i + 1} из {steps.length}
          </span>
          <button onClick={close} className="grid size-7 place-items-center rounded-full bg-fill text-muted hover:text-ink cursor-pointer" aria-label="Закрыть тур">
            <X className="size-3.5" />
          </button>
        </div>
        <div className="mt-2 text-[17px] font-semibold">{step.title}</div>
        <p className="mt-1.5 text-[15px] leading-snug text-ink-2">{step.text}</p>
        <p className="mt-2.5 rounded-[10px] bg-fill px-3 py-2 text-[13px] leading-snug text-muted">
          <span className="font-medium text-ink-2">Показать: </span>
          {step.show}
        </p>
        <div className="mt-4">{controls(false)}</div>
      </div>
    </div>
  )
}

function TourOption({ icon, title, text, onClick }: { icon: ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 rounded-[14px] bg-fill px-3.5 py-3 text-left hover:bg-fill-2 cursor-pointer">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[13px] leading-snug text-muted">{text}</span>
      </span>
    </button>
  )
}
