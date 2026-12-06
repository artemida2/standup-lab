import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useStore } from '../store/store'
import { ping } from '../ai/engine'
import { DEFAULT_AI } from '../config'
import type { AISettings } from '../types'
import { Button, Field, PageTitle, Section, Segmented, Sheet, cx, inputCls } from '../components/ui'

const PRESETS: { id: string; name: string; baseUrl: string; model: string; hint: string }[] = [
  { id: 'mws', name: 'Корпоративная', baseUrl: '', model: '', hint: 'MWS GPT или другая модель, разрешённая политикой ИБ. Работает внутри контура компании, данные не уходят наружу. Адрес и модель выдаёт команда платформы.' },
  { id: 'openai', name: 'OpenAI', baseUrl: DEFAULT_AI.baseUrl, model: DEFAULT_AI.model, hint: 'Только для демо на вымышленных шутках. Ключ начинается с sk-, поставьте на него лимит расходов.' },
  { id: 'proxy', name: 'Свой сервер', baseUrl: '', model: DEFAULT_AI.model, hint: 'Прокси сам добавляет ключ, поле ключа можно оставить пустым.' },
]

export function SettingsPage() {
  const { settings, setSettings, resetDemo, toast } = useStore()
  const [s, setS] = useState<AISettings>(settings)
  const [show, setShow] = useState(false)
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [preset, setPreset] = useState(settings.baseUrl.includes('openai.com') ? 'openai' : 'mws')
  const [confirmReset, setConfirmReset] = useState(false)

  const dirty = JSON.stringify(s) !== JSON.stringify(settings)

  const save = (next = s) => {
    setSettings(next)
    toast(next.mode === 'llm' ? 'Модель подключена' : 'Включён демо-режим')
  }

  const check = async () => {
    setBusy(true)
    setTest(null)
    try {
      const r = await ping(s)
      setTest({ ok: true, text: r.joke ? `Модель ответила: «${r.joke}»` : 'Модель отвечает' })
    } catch (e) {
      setTest({ ok: false, text: e instanceof Error ? e.message : String(e) })
    }
    setBusy(false)
  }

  const pick = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!
    setPreset(id)
    setS({ ...s, baseUrl: p.baseUrl || s.baseUrl, model: p.model || s.model })
  }

  return (
    <div className="max-w-[640px]">
      <PageTitle title="Настройки" subtitle="Работайте без сети на демо-движке или подключите языковую модель с OpenAI-совместимым API." />

      <Section
        title="Режим"
        footer={s.mode === 'demo' ? 'Готовые сценарии и правила. Работает офлайн и сразу, ключ не нужен.' : 'Ответы настоящей модели. Если она не ответит, приложение покажет демо-ответ.'}
      >
        <Segmented
          options={[
            ['demo', 'Демо-движок'],
            ['llm', 'Языковая модель'],
          ]}
          value={s.mode}
          onChange={(m) => setS({ ...s, mode: m })}
          className="flex w-full"
        />
      </Section>

      {s.mode === 'llm' && (
        <Section
          title="Подключение"
          footer="Ключ хранится только в этом браузере и уходит напрямую провайдеру. В код и репозиторий он не попадает. Для публичного стенда надёжнее свой сервер, который подставит ключ сам."
          className="fade-in"
        >
          <div className="space-y-4">
            <div>
              <span className="mb-1.5 block text-[13px] text-muted">Провайдер</span>
              <Segmented options={PRESETS.map((p) => [p.id, p.name] as [string, string])} value={preset} onChange={pick} className="flex w-full" />
              <p className="mt-1.5 text-[13px] text-muted">{PRESETS.find((p) => p.id === preset)?.hint}</p>
            </div>
            <Field label="Адрес API">
              <input value={s.baseUrl} onChange={(e) => setS({ ...s, baseUrl: e.target.value })} placeholder="https://api.openai.com/v1" className={inputCls} spellCheck={false} />
            </Field>
            <Field label="Модель">
              <input value={s.model} onChange={(e) => setS({ ...s, model: e.target.value })} placeholder="gpt-4o-mini" className={inputCls} spellCheck={false} />
            </Field>
            <Field label="Ключ API">
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={s.apiKey}
                  onChange={(e) => setS({ ...s, apiKey: e.target.value })}
                  placeholder="Вставьте ключ"
                  autoComplete="off"
                  spellCheck={false}
                  className={cx(inputCls, 'pr-11 font-mono text-[14px]')}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-fill-2 cursor-pointer"
                  aria-label={show ? 'Скрыть ключ' : 'Показать ключ'}
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            {test && (
              <p role="status" className={cx('break-all rounded-[10px] px-3.5 py-2.5 text-[14px]', test.ok ? 'bg-ok-tint text-ok' : 'bg-brand-tint text-brand')}>
                {test.text}
              </p>
            )}
            <Button variant="secondary" onClick={check} disabled={busy || !s.baseUrl}>
              {busy ? 'Проверяю…' : 'Проверить подключение'}
            </Button>
          </div>
        </Section>
      )}

      <div className="mb-10 flex flex-wrap gap-2">
        {dirty ? <Button onClick={() => save()}>Сохранить</Button> : <span className="self-center px-1 text-[13px] text-muted">Изменений нет</span>}
        {settings.apiKey && (
          <Button
            variant="danger"
            onClick={() => {
              const next = { ...s, apiKey: '', mode: 'demo' as const }
              setS(next)
              save(next)
            }}
          >
            Удалить ключ
          </Button>
        )}
      </div>

      <Section title="Что уходит в модель" flush>
        <ul className="hairline text-[15px] leading-snug">
          <li className="px-4 py-3">Только текст шутки или идеи, который вы отправили на разбор. Профиль, рейтинг и лента в модель не передаются.</li>
          <li className="px-4 py-3">Почта, телефоны и ссылки вырезаются из текста до отправки.</li>
          <li className="px-4 py-3">Не пишите в шутках настоящие имена коллег и детали внутренних проектов. Модель тоже просит заменять их на «коллега» и «проект».</li>
          <li className="px-4 py-3">Ответ модели проверяется: если он сломан или не пришёл, вы увидите демо-ответ с пометкой.</li>
        </ul>
      </Section>

      <Section title="Данные" footer="Вернёт исходные шутки, идеи, выступление и ленту. Удобно перед показом жюри.">
        <Button variant="danger" className="-ml-3" onClick={() => setConfirmReset(true)}>
          Сбросить к демо-данным
        </Button>
      </Section>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title="Сбросить данные?">
        <p className="text-[15px] text-ink-2">Все ваши шутки, идеи и выступления заменятся демонстрационными. Отменить это нельзя. Ключ и настройки модели останутся.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>
            Отмена
          </Button>
          <Button
            onClick={() => {
              resetDemo()
              setConfirmReset(false)
            }}
          >
            Сбросить
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
