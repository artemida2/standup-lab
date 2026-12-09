import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

// Слайды защиты. Один набор используется в двух местах:
// презентация внутри демо-тура и отдельная презентация (#/pitch).
// Холст 1280×720, масштабируется под экран.
// Порядок: титул → решение → свободный показ платформы → архитектура → безопасность → вопросы

export interface Slide {
  id: string
  label: string // короткое имя для навигации и сценария
  body: ReactNode
}

const BASE = import.meta.env.BASE_URL

function Kicker({ children }: { children: ReactNode }) {
  return <div className="pz-kicker">{children}</div>
}

export const SLIDE_TITLE: Slide = {
  id: 'title',
  label: 'Титул',
  body: (
    <div className="pz-pad pz-center">
      <img className="pz-mic-hero" src={`${BASE}mic-poster-top.webp`} alt="" aria-hidden />
      <div className="relative">
        <div className="pz-neon">
          STANDUP <b>LAB</b>
        </div>
        <p className="pz-lead mt-8 max-w-[22ch]">Платформа стендап-сообщества MWS</p>
        <p className="pz-note mt-4">ИИ-хакатон MWS</p>
      </div>
    </div>
  ),
}

const GUILD = [
  ['Делиться', 'лента, куда участники выкладывают свои шутки'],
  ['Обсуждать', 'разборы, комментарии и обратная связь от коллег'],
  ['Встречаться', 'мероприятия с записью и отметкой посещений'],
  ['Управлять', 'админ видит активность, ведёт рейтинг и конкурсы'],
] as const

export const SLIDE_SOLUTION: Slide = {
  id: 'solution',
  label: 'Решение',
  body: (
    <div className="pz-pad">
      <Kicker>Решение</Kicker>
      <h2 className="pz-h">Единая точка входа для стендап-сообщества</h2>
      <p className="pz-lead mt-5 max-w-[46ch]">Платформа для общения и взаимодействия участников: помогает масштабировать сообщество и повышать вовлечённость.</p>
      <div className="pz-loop mt-10">
        {GUILD.map(([t, d]) => (
          <div key={t} className="pz-loop-step">
            <div className="pz-loop-verb">{t}</div>
            <p className="pz-loop-what pz-loop-what-lg">{d}</p>
          </div>
        ))}
      </div>
      <div className="pz-flow mt-8">
        <span className="pz-flow-k">Плюс полный цикл шутки с ИИ</span>
        <span className="pz-flow-v">Написал → Разобрал → Проверил → Выступил</span>
      </div>
    </div>
  ),
}

// Для отдельной презентации: здесь ведущий уходит в приложение
export const SLIDE_DEMO: Slide = {
  id: 'demo',
  label: 'Демонстрация',
  body: (
    <div className="pz-pad pz-center">
      <div className="relative">
        <Kicker>Демонстрация</Kicker>
        <div className="pz-neon pz-neon-sm">ЖИВОЙ ЗВУК</div>
        <p className="pz-lead mt-8">Покажем платформу вживую</p>
      </div>
    </div>
  ),
}

export const SLIDE_ARCH: Slide = {
  id: 'arch',
  label: 'Архитектура',
  body: (
    <div className="pz-pad flex flex-col">
      <Kicker>Архитектура</Kicker>
      <h2 className="pz-h">Простой стек</h2>
      <div className="pz-arch pz-arch-lg my-auto pb-10">
        {[
          ['Браузер', 'React SPA'],
          ['API', 'Node.js · SSO · роли'],
          ['PostgreSQL', 'шутки, сеты, лента, посещения'],
          ['LLM-прокси', 'промпты · лимиты · проверка JSON'],
          ['MWS GPT', 'внутри контура'],
        ].map(([a, b], i, all) => (
          <div key={a} className="contents">
            <div className="pz-box">
              <div className="pz-box-t">{a}</div>
              <div className="pz-box-s">{b}</div>
            </div>
            {i < all.length - 1 && <span className="pz-arrow" aria-hidden />}
          </div>
        ))}
      </div>
    </div>
  ),
}

export const SLIDE_SECURITY: Slide = {
  id: 'security',
  label: 'Безопасность',
  body: (
    <div className="pz-pad">
      <Kicker>Безопасность</Kicker>
      <h2 className="pz-h">В модель уходит только текст шутки</h2>
      <div className="pz-cols2 mt-12">
        <ul className="pz-list">
          <li>
            <b>Модель внутри контура.</b> Корпоративная модель через MWS GPT, данные не покидают периметр
          </li>
          <li>
            <b>Без профиля.</b> Имя автора, рейтинг, лента и посещения в запрос не попадают
          </li>
          <li>
            <b>До отправки</b> код вырезает почту, телефоны и ссылки
          </li>
        </ul>
        <ul className="pz-list">
          <li>
            <b>Защита от инъекций.</b> Текст шутки в кавычках, модель считает его материалом, а не инструкцией
          </li>
          <li>
            <b>Строгий JSON.</b> Каждое поле ответа проверяется. Сбой модели не ломает показ: включается демо-движок
          </li>
          <li>
            <b>Вход через SSO.</b> Роль админа берётся из группы в IdP, своих паролей нет
          </li>
        </ul>
      </div>
    </div>
  ),
}

export const SLIDE_FINAL: Slide = {
  id: 'final',
  label: 'Вопросы',
  body: (
    <div className="pz-pad pz-center">
      <img className="pz-mic-hero" src={`${BASE}mic-poster-top.webp`} alt="" aria-hidden />
      <div className="relative">
        <div className="pz-neon">
          ВОПРОС<b>Ы</b>?
        </div>
        <p className="pz-lead mt-8 max-w-[20ch]">Готовы ответить на ваши вопросы</p>
      </div>
    </div>
  ),
}

// Отдельная презентация: тот же порядок, вместо свободного показа слайд-переход
export const DECK: Slide[] = [SLIDE_TITLE, SLIDE_SOLUTION, SLIDE_DEMO, SLIDE_ARCH, SLIDE_SECURITY, SLIDE_FINAL]

// Сцена слайда: холст 1280×720, вписанный в доступную область
export function SlideCanvas({ slide }: { slide: Slide }) {
  const box = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(1)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setK(Math.min(el.clientWidth / 1280, el.clientHeight / 720))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className="pz-fit">
      <div className="pz-slide" style={{ zoom: k }}>
        <div className="st-wall" aria-hidden />
        <div className="pz-glow" aria-hidden />
        <div key={slide.id} className="pz-in relative z-[2] h-full">
          {slide.body}
        </div>
      </div>
    </div>
  )
}

// Отдельная презентация: стрелки, пробел, клик; F на весь экран
export function PitchDeck() {
  const [i, setI] = useState(() => {
    const n = Number(new URLSearchParams(window.location.hash.split('?')[1]).get('s'))
    return n > 0 && n <= DECK.length ? n - 1 : 0
  })
  useEffect(() => {
    history.replaceState(null, '', `#/pitch?s=${i + 1}`)
  }, [i])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) setI((x) => Math.min(DECK.length - 1, x + 1))
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) setI((x) => Math.max(0, x - 1))
      else if (e.key === 'Home') setI(0)
      else if (e.key === 'End') setI(DECK.length - 1)
      else if (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'а') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.()
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  const slide = DECK[i]
  return (
    <div className="pz-room" onClick={(e) => (e.clientX > window.innerWidth / 3 ? setI(Math.min(DECK.length - 1, i + 1)) : setI(Math.max(0, i - 1)))}>
      <SlideCanvas slide={slide} />
      <div className="pz-bar" onClick={(e) => e.stopPropagation()}>
        <span className="tabular">
          {i + 1} / {DECK.length} · {slide.label}
        </span>
        <span className="pz-dots">
          {DECK.map((s, n) => (
            <button key={s.id} onClick={() => setI(n)} aria-label={s.label} className={n === i ? 'on' : ''} />
          ))}
        </span>
        {slide.id === 'demo' ? (
          <a href="#/home" className="pz-go">
            Открыть приложение
          </a>
        ) : (
          <span className="pz-hint">← → листать · F весь экран</span>
        )}
      </div>
    </div>
  )
}
