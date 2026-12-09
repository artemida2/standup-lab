import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useStore } from '../store/store'
import { cx } from './ui'
import { SLIDE_ARCH, SLIDE_FINAL, SLIDE_SECURITY, SLIDE_SOLUTION, SLIDE_TITLE, SlideCanvas } from '../pitch/slides'
import type { Slide } from '../pitch/slides'

// Презентация для жюри внутри приложения:
// титул → решение → свободный показ платформы → архитектура → безопасность → вопросы.
// На шаге «Демонстрация» слайды убираются, ведущий сам ходит по платформе,
// а внизу остаётся только маленькая кнопка «Дальше».
// Листать: кнопки, стрелки ← → или кликер. Текст выступления: docs/DEMO-SCRIPT.md

type Step = { kind: 'slide'; slide: Slide } | { kind: 'free' }

const STEPS: Step[] = [
  { kind: 'slide', slide: SLIDE_TITLE },
  { kind: 'slide', slide: SLIDE_SOLUTION },
  { kind: 'free' },
  { kind: 'slide', slide: SLIDE_ARCH },
  { kind: 'slide', slide: SLIDE_SECURITY },
  { kind: 'slide', slide: SLIDE_FINAL },
]

export function DemoTour({ onClose }: { onClose: () => void }) {
  const store = useStore()
  const [i, setI] = useState(0)
  const startRole = useRef(store.role)
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const next = () => (last ? close() : setI(i + 1))
  const back = () => setI(Math.max(0, i - 1))

  const close = () => {
    store.setRole(startRole.current)
    onClose()
  }

  // перед показом платформы всегда начинаем с главной
  useEffect(() => {
    if (step.kind === 'free') store.go('home')
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  // стрелки и кликер, но не когда человек печатает
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable]')) return
      if (['ArrowRight', 'PageDown'].includes(e.key)) setI((x) => Math.min(STEPS.length - 1, x + 1))
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) setI((x) => Math.max(0, x - 1))
      else if (e.key === 'Escape') close()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (step.kind === 'free') {
    return (
      <div className="fixed bottom-24 right-3 z-50 sheet-in sm:right-6 lg:bottom-6" role="dialog" aria-label="Демонстрация платформы">
        <div className="flex items-center gap-1 rounded-full bg-ink p-1.5 text-white shadow-[0_12px_40px_rgba(13,16,18,.28)]">
          <button onClick={back} className="grid size-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white cursor-pointer" aria-label="Назад к слайдам">
            <ChevronLeft className="size-4" />
          </button>
          <span className="px-2 text-[13px] leading-tight">
            <span className="block font-semibold">Демонстрация</span>
            <span className="block text-white/55">дальше: архитектура</span>
          </span>
          <button onClick={next} className="flex h-9 items-center gap-1 rounded-full bg-brand pl-3.5 pr-2.5 text-[13px] font-semibold hover:bg-brand-press cursor-pointer">
            Дальше
            <ChevronRight className="size-4" />
          </button>
          <button onClick={close} className="grid size-9 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white cursor-pointer" aria-label="Закрыть презентацию">
            <X className="size-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pz-room" role="dialog" aria-label={`Слайд: ${step.slide.label}`}>
      <SlideCanvas slide={step.slide} />
      <div className="flex items-center gap-4 px-4 py-2.5">
        <span className="tabular text-[13px] text-white/50">
          {i + 1} из {STEPS.length} · {step.slide.label}
        </span>
        <div className="flex flex-1 justify-center gap-1">
          {STEPS.map((s, n) => (
            <button
              key={n}
              onClick={() => setI(n)}
              aria-label={s.kind === 'slide' ? s.slide.label : 'Демонстрация'}
              className={cx('h-1.5 rounded-full cursor-pointer', n === i ? 'w-4 bg-brand' : 'w-1.5 bg-white/30')}
            />
          ))}
        </div>
        {i > 0 && (
          <button onClick={back} className="h-8 rounded-full bg-white/10 px-3.5 text-[13px] font-medium text-white/80 hover:bg-white/15 cursor-pointer">
            Назад
          </button>
        )}
        <button onClick={next} className="h-8 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-press cursor-pointer">
          {last ? 'Завершить' : STEPS[i + 1].kind === 'free' ? 'К платформе' : 'Дальше'}
        </button>
        <button onClick={close} className="grid size-8 place-items-center rounded-full bg-white/10 text-white/70 hover:text-white cursor-pointer" aria-label="Закрыть презентацию">
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}
