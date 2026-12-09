import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

// Слайды защиты. Один набор используется в двух местах:
// отдельная презентация (#/pitch) и полный показ внутри демо-тура.
// Холст 1280×720, масштабируется под экран.

export interface Slide {
  id: string
  label: string // короткое имя для навигации и сценария
  body: ReactNode
}

const BASE = import.meta.env.BASE_URL
export const APP_URL = 'artemida2.github.io/standup-lab'

function Kicker({ children }: { children: ReactNode }) {
  return <div className="pz-kicker">{children}</div>
}

const LOOP = [
  ['Написал', 'Генератор идей', 'тема → идея → шутка, дописать панч или сетап'],
  ['Разобрал', 'Доктор шуток', 'структура, оценки, три панча, новая версия'],
  ['Проверил', 'Симулятор зала', 'прогноз реакции и разбор от трёх ролей'],
  ['Выступил', 'Сеты', 'порядок, хронометраж, прогон сета, сет-лист'],
] as const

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
        <p className="pz-lead mt-8 max-w-[24ch]">Мастерская комика для стендап-гильдии MWS</p>
        <p className="pz-note mt-4">ИИ-хакатон MWS · {APP_URL}</p>
      </div>
    </div>
  ),
}

export const SLIDE_PROBLEM: Slide = {
  id: 'problem',
  label: 'Проблема',
  body: (
    <div className="pz-pad">
      <Kicker>Проблема</Kicker>
      <h2 className="pz-h">Между занятиями шутку никто не слышит</h2>
      <div className="pz-cols3 mt-14">
        <div>
          <div className="pz-num">~150</div>
          <p className="pz-p">участников в гильдии, из них около 30 регулярно пишут материал</p>
        </div>
        <div>
          <div className="pz-num">1 раз</div>
          <p className="pz-p">в неделю разбор на занятии. Всё остальное время автор пишет вслепую</p>
        </div>
        <div>
          <div className="pz-num">0</div>
          <p className="pz-p">учёта: кто ходит, кто выступает, кто пропал, лидеры ведут вручную в чатах</p>
        </div>
      </div>
      <p className="pz-note mt-14">Шутку пишут в заметках телефона, а проверяют только на открытом микрофоне, перед живым залом.</p>
    </div>
  ),
}

export const SLIDE_SOLUTION: Slide = {
  id: 'solution',
  label: 'Решение',
  body: (
    <div className="pz-pad">
      <Kicker>Решение</Kicker>
      <h2 className="pz-h">Полный цикл шутки и жизнь гильдии в одном месте</h2>
      <div className="pz-loop mt-12">
        {LOOP.map(([verb, name, what], i) => (
          <div key={verb} className="pz-loop-step">
            <span className="pz-loop-n">{i + 1}</span>
            <div className="pz-loop-verb">{verb}</div>
            <div className="pz-loop-name">{name}</div>
            <p className="pz-loop-what">{what}</p>
          </div>
        ))}
      </div>
      <div className="pz-guild mt-6">
        <span className="pz-loop-verb">Гильдия</span>
        <span className="pz-p">лента на разбор, мероприятия с записью, рейтинг участия, учёт посещений для админа</span>
      </div>
    </div>
  ),
}

export const SLIDE_DEMO: Slide = {
  id: 'demo',
  label: 'Переход к демо',
  body: (
    <div className="pz-pad pz-center">
      <div className="relative">
        <Kicker>Живое демо</Kicker>
        <div className="pz-neon pz-neon-sm">ЖИВОЙ ЗВУК</div>
        <p className="pz-lead mt-8">Покажем путь одной шутки: от идеи до сцены</p>
        <p className="pz-note mt-4">{APP_URL}</p>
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

export const SLIDE_ARCH: Slide = {
  id: 'arch',
  label: 'Архитектура и стоимость',
  body: (
    <div className="pz-pad">
      <Kicker>Архитектура и стоимость</Kicker>
      <h2 className="pz-h">Простой стек, без GPU и новых интеграций</h2>
      <div className="pz-arch mt-12">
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
      <div className="pz-cols3 mt-12">
        <div>
          <div className="pz-num pz-num-sm">3–4 недели</div>
          <p className="pz-p">один разработчик до рабочей версии: бэкенд, SSO, база, тесты</p>
        </div>
        <div>
          <div className="pz-num pz-num-sm">2 × 1 vCPU</div>
          <p className="pz-p">бэкенд и маленький PostgreSQL на 150 человек. GPU не нужен</p>
        </div>
        <div>
          <div className="pz-num pz-num-sm">4–5 млн</div>
          <p className="pz-p">токенов в месяц по оценке, лимиты длины не дают раздуть счёт</p>
        </div>
      </div>
    </div>
  ),
}

export const SLIDE_IMPACT: Slide = {
  id: 'impact',
  label: 'Эффект и метрики',
  body: (
    <div className="pz-pad">
      <Kicker>Эффект</Kicker>
      <h2 className="pz-h">Что изменится через 2–3 месяца</h2>
      <div className="pz-metrics mt-12">
        {[
          ['30 → 45', 'активных авторов в месяц'],
          ['×2', 'разборов чужих шуток на участника: комментарий стоит больше лайка'],
          ['> 50%', 'шуток проходят «написал → разобрал → проверил» до микрофона'],
          ['видно', 'посещаемость занятий и микрофонов, раньше её не считали'],
        ].map(([n, t]) => (
          <div key={t} className="pz-metric">
            <div className="pz-num pz-num-sm">{n}</div>
            <p className="pz-p">{t}</p>
          </div>
        ))}
      </div>
      <p className="pz-note mt-12">Ядро не привязано к стендапу: лента с разбором, мероприятия, рейтинг и учёт подойдут импрову, ораторскому клубу, музыкантам.</p>
    </div>
  ),
}

export const SLIDE_FINAL: Slide = {
  id: 'final',
  label: 'Финал',
  body: (
    <div className="pz-pad pz-center">
      <img className="pz-mic-hero" src={`${BASE}mic-poster-top.webp`} alt="" aria-hidden />
      <div className="relative">
        <h2 className="pz-h pz-h-xl max-w-[16ch]">Разбор шутки за минуту, а не через неделю</h2>
        <p className="pz-lead mt-8">{APP_URL}</p>
        <div className="pz-neon pz-neon-sm mt-12">
          ВОПРОС<b>Ы</b>?
        </div>
      </div>
    </div>
  ),
}

// Вариант А: отдельная презентация, демо в середине
export const DECK: Slide[] = [SLIDE_TITLE, SLIDE_PROBLEM, SLIDE_SOLUTION, SLIDE_DEMO, SLIDE_SECURITY, SLIDE_ARCH, SLIDE_IMPACT, SLIDE_FINAL]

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
