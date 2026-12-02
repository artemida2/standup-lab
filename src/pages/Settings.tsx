import { useState } from 'react'
import { CheckCircle2, Eye, EyeOff, KeyRound, Plug, RotateCcw, Settings, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import { ping } from '../ai/engine'
import { DEFAULT_AI } from '../config'
import type { AISettings } from '../types'
import { Button, Card, Label, PageHeader, cx, inputCls } from '../components/ui'

const PRESETS: { id: string; name: string; baseUrl: string; model: string; hint: string }[] = [
  { id: 'openai', name: 'OpenAI', baseUrl: DEFAULT_AI.baseUrl, model: DEFAULT_AI.model, hint: 'Ключ вида sk-…' },
  { id: 'mws', name: 'MWS GPT', baseUrl: '', model: '', hint: 'OpenAI-совместимый API. Адрес и модель возьмите в документации MWS GPT.' },
  { id: 'proxy', name: 'Свой backend', baseUrl: '', model: DEFAULT_AI.model, hint: 'Прокси, который сам добавляет ключ. Поле ключа можно оставить пустым.' },
]

export function SettingsPage() {
  const { settings, setSettings, resetDemo, toast } = useStore()
  const [s, setS] = useState<AISettings>(settings)
  const [show, setShow] = useState(false)
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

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

  return (
    <div className="max-w-3xl">
      <PageHeader icon={<Settings className="size-6" />} title="Подключение ИИ" subtitle="Работайте в демо-режиме без сети или подключите языковую модель через OpenAI-совместимый API." />

      <Card className="p-6">
        <Label>Режим</Label>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { id: 'demo' as const, title: 'Демо-движок', text: 'Готовые сценарии и эвристики. Работает офлайн, мгновенно, без ключа.' },
            { id: 'llm' as const, title: 'Языковая модель', text: 'Настоящие ответы модели. При ошибке автоматически включается демо-ответ.' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setS({ ...s, mode: m.id })}
              className={cx('rounded-2xl border-2 p-4 text-left transition cursor-pointer', s.mode === m.id ? 'border-ink' : 'border-line hover:border-ink/30')}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{m.title}</span>
                <span className={cx('size-4 rounded-full border-2', s.mode === m.id ? 'border-[5px] border-ink' : 'border-line')} />
              </div>
              <p className="mt-1 text-sm text-muted">{m.text}</p>
            </button>
          ))}
        </div>

        {s.mode === 'llm' && (
          <div className="mt-6 space-y-4 animate-fade-up">
            <div>
              <Label>Провайдер</Label>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setS({ ...s, baseUrl: p.baseUrl || s.baseUrl, model: p.model || s.model })}
                    className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-medium hover:border-ink/30 cursor-pointer"
                    title={p.hint}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Адрес API (base URL)</Label>
              <input value={s.baseUrl} onChange={(e) => setS({ ...s, baseUrl: e.target.value })} placeholder="https://api.openai.com/v1" className={inputCls} />
              <div className="mt-1 text-xs text-muted">Запрос уходит на {`{base URL}`}/chat/completions</div>
            </div>
            <div>
              <Label>Модель</Label>
              <input value={s.model} onChange={(e) => setS({ ...s, model: e.target.value })} placeholder="gpt-4o-mini" className={inputCls} />
            </div>
            <div>
              <Label>API-ключ</Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  type={show ? 'text' : 'password'}
                  value={s.apiKey}
                  onChange={(e) => setS({ ...s, apiKey: e.target.value })}
                  placeholder="Вставьте ключ сюда"
                  autoComplete="off"
                  spellCheck={false}
                  className={cx(inputCls, 'pl-10 pr-11 font-mono text-sm')}
                />
                <button onClick={() => setShow(!show)} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-canvas cursor-pointer" aria-label="Показать ключ">
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-canvas p-4 text-sm">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" />
              <div className="text-ink/80">
                Ключ хранится <b>только в этом браузере</b> (localStorage) и отправляется напрямую провайдеру. В код и репозиторий он не попадает. Для публичного стенда
                лучше указать адрес своего backend-прокси, который сам подставит ключ.
              </div>
            </div>

            {test && (
              <div className={cx('flex items-start gap-2 rounded-xl p-3 text-sm', test.ok ? 'bg-[#e7f8ef] text-[#067647]' : 'bg-brand-soft text-brand')}>
                {test.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <Plug className="mt-0.5 size-4 shrink-0" />}
                <span className="break-all">{test.text}</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
          <Button onClick={() => save()} icon={<Sparkles className="size-4" />}>
            Сохранить
          </Button>
          {s.mode === 'llm' && (
            <Button variant="outline" onClick={check} disabled={busy || !s.baseUrl} icon={<Plug className="size-4" />}>
              {busy ? 'Проверяю…' : 'Проверить подключение'}
            </Button>
          )}
          {settings.apiKey && (
            <Button
              variant="ghost"
              onClick={() => {
                const next = { ...s, apiKey: '', mode: 'demo' as const }
                setS(next)
                save(next)
              }}
              icon={<Trash2 className="size-4" />}
            >
              Удалить ключ
            </Button>
          )}
        </div>
      </Card>

      <Card className="mt-6 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="font-semibold">Демо-данные</div>
          <p className="mt-1 text-sm text-muted">Вернуть исходные шутки, идеи, выступление и ленту. Пригодится перед показом жюри.</p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            if (confirm('Сбросить все данные к демонстрационным?')) resetDemo()
          }}
          icon={<RotateCcw className="size-4" />}
        >
          Сбросить демо
        </Button>
      </Card>
    </div>
  )
}
