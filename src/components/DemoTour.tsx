import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useStore } from '../store/store'
import type { Route } from '../store/store'
import { Button } from './ui'

// Сценарий показа жюри на 5 минут. Каждый шаг открывает свой раздел.
// Сценарий на 10 минут защиты: 7:30 в продукте, остальное на архитектуру и стоимость
const STEPS: { route: Route; title: string; text: string; time: string }[] = [
  {
    route: 'home',
    title: 'Зачем это гильдии',
    text: 'Новички курса пишут шутки в одиночку, а фидбек получают раз в неделю на занятии. Главная показывает путь шутки из четырёх шагов, мой месяц и рейтинг гильдии.',
    time: '0:00',
  },
  {
    route: 'ideas',
    title: 'Генератор идей',
    text: 'Тема → идея → шутка. Модель предлагает идеи (подтемы), по выбранной идее пишет шутки, умеет дописать панч к сетапу или сетап к панчу. Шутки уходят в бэклог шуток в Библиотеке.',
    time: '1:30',
  },
  {
    route: 'doctor',
    title: 'Доктор шуток',
    text: 'Главный экран. Структура, оценки, три варианта панча, сравнение с оригиналом, новая версия в библиотеке. Попросите кого-то из жюри дать свою шутку.',
    time: '2:30',
  },
  {
    route: 'hall',
    title: 'Проверить',
    text: 'Прогноз зала и разбор как на занятии: три опытных комика, каждый про своё. Можно прогнать целый сет и увидеть, где он проседает. Экран честно говорит, что это прогноз.',
    time: '4:00',
  },
  {
    route: 'sets',
    title: 'Выступить',
    text: 'Сет из библиотеки с хронометражем под слот. Модель предлагает порядок и коллбэки, сет-лист можно распечатать для сцены.',
    time: '5:00',
  },
  {
    route: 'community',
    title: 'Гильдия',
    text: 'Лента на разбор, мероприятия с записью, рейтинг месяца. Переключите роль на админа в профиле: появятся участники, отметки посещений и выгрузка.',
    time: '6:00',
  },
  {
    route: 'settings',
    title: 'Безопасность',
    text: 'Что уходит в модель и что нет. Дальше слайд архитектуры: SSO, контур компании, корпоративная модель, стоимость.',
    time: '7:30',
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
