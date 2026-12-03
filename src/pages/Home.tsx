import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { useStore } from '../store/store'
import { Button, Row, Section, STATUS_COLOR, ago, cx, fmtDate, fmtTime, inputCls, plural } from '../components/ui'
import { STATUSES, TOPICS } from '../config'
import type { JokeStatus } from '../types'
import { SAMPLE_JOKE } from '../data/seed'

const ORDER: JokeStatus[] = ['idea', 'draft', 'ready', 'tested']

export function Home() {
  const { jokes, ideas, sets, activities, openMics, go, sendTo, toast } = useStore()
  const [text, setText] = useState('')

  const counts = ORDER.map((s) => ({ s, n: jokes.filter((j) => j.status === s).length }))
  const total = counts.reduce((a, c) => a + c.n, 0) || 1
  const drafts = [...jokes].filter((j) => j.status === 'draft').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const nextMic = [...openMics].filter((m) => new Date(m.date) > new Date()).sort((a, b) => a.date.localeCompare(b.date))[0]
  const days = nextMic ? Math.max(0, Math.ceil((new Date(nextMic.date).getTime() - Date.now()) / 86400000)) : 0

  const submit = () => {
    if (text.trim().split(/\s+/).length < 4) return toast('Нужна шутка хотя бы из нескольких слов', 'error')
    sendTo('doctor', text.trim())
  }

  return (
    <div>
      <div className="mb-7">
        <h1 className="font-title text-[28px] font-bold leading-tight sm:text-[32px]">Привет, комик!</h1>
        <p className="mt-1.5 text-[15px] text-muted">Сегодня хороший день, чтобы написать шутку, которая разорвёт зал.</p>
      </div>

      {/* Первое действие: сразу на разбор */}
      <Section footer={<>Нет своей? <button className="text-brand hover:underline cursor-pointer" onClick={() => setText(SAMPLE_JOKE)}>Вставить пример</button> или <button className="text-brand hover:underline cursor-pointer" onClick={() => go('ideas')}>найти идею</button>.</>}>
        <label htmlFor="quick" className="sr-only">
          Текст шутки
        </label>
        <textarea
          id="quick"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit()}
          rows={3}
          placeholder="Вставьте шутку целиком: сетап и панч"
          className={cx(inputCls, 'resize-none bg-transparent px-0 text-[17px] leading-relaxed focus:bg-transparent focus:ring-0')}
        />
        <div className="mt-2 flex justify-end">
          <Button onClick={submit}>Разобрать</Button>
        </div>
      </Section>

      {nextMic && (
        <Section title="Ближайший открытый микрофон" flush>
          <Row
            leading={
              <span className="grid size-10 place-items-center rounded-[10px] bg-fill text-ink-2">
                <CalendarDays className="size-5" />
              </span>
            }
            title={nextMic.title}
            detail={`${fmtDate(nextMic.date)}, ${fmtTime(nextMic.date)} · свободно ${nextMic.slots - nextMic.taken} из ${nextMic.slots}`}
            trailing={days === 0 ? 'сегодня' : `через ${days} дн.`}
            chevron
            onClick={() => go('community')}
          />
        </Section>
      )}

      <Section title="Материал" aside={<button onClick={() => go('library')} className="text-[13px] text-brand hover:underline cursor-pointer">Библиотека</button>}>
        <div className="flex items-baseline gap-2">
          <span className="tabular font-title text-[28px] font-bold">{jokes.length}</span>
          <span className="text-[15px] text-muted">
            {plural(jokes.length, ['шутка', 'шутки', 'шуток']).replace(/^\d+ /, '')} · {plural(ideas.length, ['идея', 'идеи', 'идей'])} в блокноте · {plural(sets.length, ['выступление', 'выступления', 'выступлений'])}
          </span>
        </div>
        <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {counts.map((c) => c.n > 0 && <span key={c.s} className="grow-x h-full" style={{ width: `${(c.n / total) * 100}%`, background: STATUS_COLOR[c.s] }} />)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-4">
          {counts.map((c) => (
            <div key={c.s} className="flex items-center gap-2 text-[14px]">
              <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[c.s] }} />
              <span className="text-muted">{STATUSES[c.s]}</span>
              <span className="tabular ml-auto font-medium sm:ml-0">{c.n}</span>
            </div>
          ))}
        </div>
      </Section>

      {drafts.length > 0 && (
        <Section title="Черновики, которые ждут разбора" flush>
          <div className="hairline">
            {drafts.slice(0, 4).map((j) => (
              <Row key={j.id} title={j.title} detail={`${TOPICS[j.topic]} · версия ${j.version} · ${ago(j.updatedAt)}`} chevron onClick={() => sendTo('doctor', j.text)} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Недавно" flush>
        <div className="hairline">
          {activities.slice(0, 4).map((a) => (
            <Row key={a.id} title={a.text} trailing={ago(a.at)} />
          ))}
        </div>
      </Section>
    </div>
  )
}
