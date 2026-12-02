import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { Button } from './ui'

// Сценарий показа жюри на 5 минут: шаги переключают разделы
const STEPS: { route: Route; title: string; text: string; time: string }[] = [
  {
    route: 'home',
    title: 'Проблема и решение',
    text: 'Путь шутки от идеи до сцены занимает недели: заметки в телефоне, разборы в чатах, сеты в голове. STANDUP LAB собирает весь путь в одном месте. На главной видно, сколько материала на каждом этапе.',
    time: '0:00–0:40',
  },
  {
    route: 'ideas',
    title: 'Нет идеи? Генератор',
    text: 'Выбираем тему и уровень абсурда, ИИ предлагает заходы без баянов. Любую идею одной кнопкой превращаем в черновик или отправляем Доктору шуток.',
    time: '0:40–1:20',
  },
  {
    route: 'doctor',
    title: 'Доктор шуток — сердце продукта',
    text: 'ИИ-редактор раскладывает шутку на сетап и панч, ставит оценки, ищет заезженные ходы («Антибаян»), даёт три варианта панча и добивки. Голос автора сохраняется. Нажмите «Попробовать на своей шутке» и вставьте шутку из зала.',
    time: '1:20–2:50',
  },
  {
    route: 'hall',
    title: 'Прогон перед сценой',
    text: 'Одна и та же шутка по-разному заходит на корпоративе и у опытных зрителей. Симулятор показывает прогноз реакции и риски. Это симуляция ИИ, а не реальный зал, и мы честно это пишем.',
    time: '2:50–3:30',
  },
  {
    route: 'sets',
    title: 'Сет за минуту',
    text: 'Собираем выступление из библиотеки. ИИ выстраивает порядок: сильное начало, закрывающая шутка в финале, коллбэки. Считает хронометраж и прогноз LPM (смехов в минуту).',
    time: '3:30–4:10',
  },
  {
    route: 'community',
    title: 'Сообщество',
    text: 'ИИ ускоряет работу, а проверяют шутку сцена и люди. Здесь запись на открытые микрофоны гильдии, челленджи недели и взаимные разборы.',
    time: '4:10–5:00',
  },
]

export function DemoTour({ onClose }: { onClose: () => void }) {
  const { go } = useStore()
  const [i, setI] = useState(0)
  const step = STEPS[i]

  useEffect(() => {
    go(step.route)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-[380px] animate-pop">
      <div className="overflow-hidden rounded-2xl bg-ink text-white shadow-2xl">
        <div className="h-1 bg-white/10">
          <div className="h-full bg-brand transition-all duration-500" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} />
        </div>
        <div className="p-5">
          <div className="mb-2 flex items-center justify-between text-xs text-white/50">
            <span>
              Шаг {i + 1} из {STEPS.length} · {step.time}
            </span>
            <button onClick={onClose} className="grid size-7 place-items-center rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Закрыть тур">
              <X className="size-4" />
            </button>
          </div>
          <div className="font-display text-[17px] font-bold">{step.title}</div>
          <p className="mt-2 text-sm leading-relaxed text-white/75">{step.text}</p>
          <div className="mt-4 flex gap-2">
            <Button variant="ghost" size="sm" className="!text-white hover:!bg-white/10" disabled={i === 0} onClick={() => setI(i - 1)} icon={<ArrowLeft className="size-4" />}>
              Назад
            </Button>
            <Button
              size="sm"
              className="ml-auto"
              onClick={() => (i === STEPS.length - 1 ? onClose() : setI(i + 1))}
              icon={i === STEPS.length - 1 ? undefined : <ArrowRight className="size-4" />}
            >
              {i === STEPS.length - 1 ? 'Завершить' : 'Дальше'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
