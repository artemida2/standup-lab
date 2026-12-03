import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { Button } from './ui'

// Сценарий показа жюри на 5 минут. Каждый шаг открывает свой раздел.
const STEPS: { route: Route; title: string; text: string; time: string }[] = [
  {
    route: 'home',
    title: 'Зачем это',
    text: 'Шутка живёт в заметках, разборы в чатах, сет в голове. Здесь весь путь от идеи до сцены собран в одном месте. Поле на главной сразу отправляет шутку на разбор.',
    time: '0:00',
  },
  {
    route: 'ideas',
    title: 'Если идеи нет',
    text: 'Выбираем тему и степень абсурда. Любой заход превращается в черновик или уходит на разбор одной кнопкой.',
    time: '0:40',
  },
  {
    route: 'doctor',
    title: 'Доктор шуток',
    text: 'Главное в продукте. Три варианта панча с объяснением, правка вручную, сравнение с оригиналом и новая версия в библиотеке. Попросите кого-то из жюри дать свою шутку.',
    time: '1:20',
  },
  {
    route: 'hall',
    title: 'Прогон перед сценой',
    text: 'Одна шутка по-разному заходит на корпоративе и у опытных зрителей. Это симуляция, и экран прямо об этом говорит.',
    time: '2:50',
  },
  {
    route: 'sets',
    title: 'Сет за минуту',
    text: 'Шутки из библиотеки складываются в выступление. ИИ предлагает порядок, считает хронометраж и смехи в минуту.',
    time: '3:30',
  },
  {
    route: 'community',
    title: 'Гильдия',
    text: 'Запись на открытые микрофоны, челленджи и разборы друг друга. Проверяет шутку всё равно сцена.',
    time: '4:10',
  },
]

export function DemoTour({ onClose }: { onClose: () => void }) {
  const { go } = useStore()
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1

  useEffect(() => {
    go(step.route)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-x-3 bottom-24 z-50 sheet-in sm:left-auto sm:right-6 sm:w-[360px] lg:bottom-6" role="dialog" aria-label="Демо-тур">
      <div className="rounded-[18px] bg-white p-5 shadow-[0_12px_40px_rgba(13,16,18,.18)]">
        <div className="flex items-center justify-between text-[13px] text-muted">
          <span className="tabular">
            {i + 1} из {STEPS.length} · {step.time}
          </span>
          <button onClick={onClose} className="grid size-7 place-items-center rounded-full bg-fill text-muted hover:text-ink cursor-pointer" aria-label="Закрыть тур">
            <X className="size-3.5" />
          </button>
        </div>
        <div className="mt-2 text-[17px] font-semibold">{step.title}</div>
        <p className="mt-1.5 text-[15px] leading-snug text-ink-2">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 gap-1">
            {STEPS.map((_, n) => (
              <span key={n} className={n === i ? 'h-1.5 w-4 rounded-full bg-brand' : 'size-1.5 rounded-full bg-fill-2'} />
            ))}
          </div>
          {i > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setI(i - 1)}>
              Назад
            </Button>
          )}
          <Button size="sm" onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? 'Готово' : 'Дальше'}
          </Button>
        </div>
      </div>
    </div>
  )
}
