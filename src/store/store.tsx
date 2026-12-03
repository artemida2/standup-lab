import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  Activity,
  AISettings,
  Challenge,
  ComedySet,
  Comment,
  Idea,
  Joke,
  JokeStatus,
  Notification,
  OpenMic,
  Post,
} from '../types'
import {
  seedActivities,
  seedChallenges,
  seedIdeas,
  seedJokes,
  seedNotifications,
  seedOpenMics,
  seedPosts,
  seedSets,
} from '../data/seed'
import { DEFAULT_AI, PROFILE } from '../config'

const DATA_KEY = 'standup-lab:data:v1'
const SETTINGS_KEY = 'standup-lab:ai:v1'

interface Data {
  jokes: Joke[]
  ideas: Idea[]
  sets: ComedySet[]
  posts: Post[]
  activities: Activity[]
  notifications: Notification[]
  openMics: OpenMic[]
  challenges: Challenge[]
}

const seed = (): Data => ({
  jokes: seedJokes,
  ideas: seedIdeas,
  sets: seedSets,
  posts: seedPosts,
  activities: seedActivities,
  notifications: seedNotifications,
  openMics: seedOpenMics,
  challenges: seedChallenges,
})

const load = <T,>(key: string, fallback: () => T): T => {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return { ...fallback(), ...JSON.parse(raw) }
  } catch {
    /* повреждённые данные — начинаем с демо */
  }
  return fallback()
}

export const uid = () => Math.random().toString(36).slice(2, 10)
const now = () => new Date().toISOString()

// ===== Маршрутизация по хэшу (работает на GitHub Pages) =====
export type Route = 'home' | 'doctor' | 'ideas' | 'hall' | 'sets' | 'library' | 'community' | 'settings'
const ROUTES: Route[] = ['home', 'doctor', 'ideas', 'hall', 'sets', 'library', 'community', 'settings']
const readHash = (): Route => {
  const h = window.location.hash.replace('#/', '') as Route
  return ROUTES.includes(h) ? h : 'home'
}

export interface ToastAction {
  label: string
  run: () => void
}
interface Toast {
  id: string
  text: string
  tone: 'ok' | 'info' | 'error'
  action?: ToastAction
}

interface Store extends Data {
  route: Route
  go: (r: Route) => void
  settings: AISettings
  setSettings: (s: AISettings) => void
  // перенос материала между модулями
  handoff: { doctor?: string; hall?: string }
  sendTo: (target: 'doctor' | 'hall', text: string) => void
  takeHandoff: (target: 'doctor' | 'hall') => string | undefined
  // шутки
  addJoke: (j: Partial<Joke> & { text: string }) => Joke
  updateJoke: (id: string, patch: Partial<Joke>, versionNote?: string) => void
  deleteJoke: (id: string) => void
  duplicateJoke: (id: string) => void
  setStatus: (id: string, status: JokeStatus) => void
  // идеи
  addIdea: (i: Omit<Idea, 'id' | 'createdAt'>) => void
  deleteIdea: (id: string) => void
  // сеты
  saveSet: (s: ComedySet) => void
  deleteSet: (id: string) => void
  // комьюнити
  addPost: (p: Pick<Post, 'title' | 'text' | 'topic' | 'ask'> & { challengeId?: string }) => void
  toggleLike: (id: string) => void
  addComment: (postId: string, text: string, author?: string) => void
  toggleMic: (id: string) => void
  joinChallenge: (id: string) => void
  // прочее
  log: (kind: Activity['kind'], text: string) => void
  readNotifications: () => void
  resetDemo: () => void
  toasts: Toast[]
  toast: (text: string, tone?: Toast['tone'], action?: ToastAction) => void
  dismissToast: (id: string) => void
  restoreJoke: (j: Joke) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(() => load(DATA_KEY, seed))
  const [settings, setSettingsState] = useState<AISettings>(() =>
    load<AISettings>(SETTINGS_KEY, () => ({ mode: 'demo', apiKey: '', ...DEFAULT_AI })),
  )
  const [route, setRoute] = useState<Route>(readHash)
  const [handoff, setHandoff] = useState<{ doctor?: string; hall?: string }>({})
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    localStorage.setItem(DATA_KEY, JSON.stringify(data))
  }, [data])

  useEffect(() => {
    const on = () => setRoute(readHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = useCallback((r: Route) => {
    window.location.hash = `#/${r}`
    setRoute(r)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok', action?: ToastAction) => {
    const id = uid()
    setToasts((t) => [...t.slice(-2), { id, text, tone, action }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 6000 : 3000)
  }, [])

  const patch = (fn: (d: Data) => Partial<Data>) => setData((d) => ({ ...d, ...fn(d) }))

  const log = useCallback((kind: Activity['kind'], text: string) => {
    patch((d) => ({ activities: [{ id: uid(), kind, text, at: now() }, ...d.activities].slice(0, 30) }))
  }, [])

  const store: Store = useMemo(
    () => ({
      ...data,
      route,
      go,
      settings,
      setSettings: (s) => {
        setSettingsState(s)
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
      },
      handoff,
      sendTo: (target, text) => {
        setHandoff((h) => ({ ...h, [target]: text }))
        go(target)
      },
      takeHandoff: (target) => {
        const v = handoff[target]
        if (v !== undefined) setHandoff((h) => ({ ...h, [target]: undefined }))
        return v
      },
      addJoke: (j) => {
        const created: Joke = {
          id: uid(),
          title: j.title || j.text.split(/[.!?—]/)[0].slice(0, 40) || 'Новая шутка',
          text: j.text,
          topic: j.topic ?? 'free',
          style: j.style ?? 'observe',
          status: j.status ?? 'draft',
          version: 1,
          rating: j.rating ?? 3,
          createdAt: now(),
          updatedAt: now(),
          history: [{ version: 1, text: j.text, date: now(), note: 'Первая версия' }],
        }
        patch((d) => ({ jokes: [created, ...d.jokes] }))
        log('library', `Добавили в библиотеку: «${created.title}»`)
        return created
      },
      updateJoke: (id, p, versionNote) =>
        patch((d) => ({
          jokes: d.jokes.map((j) => {
            if (j.id !== id) return j
            const textChanged = p.text !== undefined && p.text !== j.text
            const version = textChanged ? j.version + 1 : j.version
            return {
              ...j,
              ...p,
              version,
              updatedAt: now(),
              history: textChanged
                ? [...j.history, { version, text: p.text!, date: now(), note: versionNote }]
                : j.history,
            }
          }),
        })),
      deleteJoke: (id) =>
        patch((d) => ({
          jokes: d.jokes.filter((j) => j.id !== id),
          sets: d.sets.map((s) => ({ ...s, items: s.items.filter((i) => i.jokeId !== id) })),
        })),
      duplicateJoke: (id) =>
        patch((d) => {
          const src = d.jokes.find((j) => j.id === id)
          if (!src) return {}
          const copy: Joke = {
            ...src,
            id: uid(),
            title: `${src.title} (копия)`,
            status: 'draft',
            version: 1,
            createdAt: now(),
            updatedAt: now(),
            history: [{ version: 1, text: src.text, date: now(), note: 'Копия' }],
            stageRuns: 0,
          }
          return { jokes: [copy, ...d.jokes] }
        }),
      setStatus: (id, status) =>
        patch((d) => ({ jokes: d.jokes.map((j) => (j.id === id ? { ...j, status, updatedAt: now() } : j)) })),
      addIdea: (i) => patch((d) => ({ ideas: [{ ...i, id: uid(), createdAt: now() }, ...d.ideas] })),
      deleteIdea: (id) => patch((d) => ({ ideas: d.ideas.filter((i) => i.id !== id) })),
      saveSet: (s) =>
        patch((d) => ({
          sets: d.sets.some((x) => x.id === s.id) ? d.sets.map((x) => (x.id === s.id ? s : x)) : [s, ...d.sets],
        })),
      deleteSet: (id) => patch((d) => ({ sets: d.sets.filter((s) => s.id !== id) })),
      addPost: (p) =>
        patch((d) => ({
          posts: [
            {
              id: uid(),
              author: PROFILE.name,
              role: PROFILE.level,
              avatar: '#FF0032',
              likes: 0,
              liked: false,
              comments: [],
              createdAt: now(),
              ...p,
            },
            ...d.posts,
          ],
        })),
      toggleLike: (id) =>
        patch((d) => ({
          posts: d.posts.map((p) => (p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p)),
        })),
      addComment: (postId, text, author = PROFILE.name) =>
        patch((d) => ({
          posts: d.posts.map((p) =>
            p.id === postId
              ? { ...p, comments: [...p.comments, { id: uid(), author, text, createdAt: now() } as Comment] }
              : p,
          ),
        })),
      toggleMic: (id) =>
        patch((d) => ({
          openMics: d.openMics.map((m) =>
            m.id === id ? { ...m, joined: !m.joined, taken: m.taken + (m.joined ? -1 : 1) } : m,
          ),
        })),
      joinChallenge: (id) =>
        patch((d) => ({
          challenges: d.challenges.map((c) => (c.id === id ? { ...c, participants: c.participants + 1 } : c)),
        })),
      log,
      readNotifications: () =>
        patch((d) => ({ notifications: d.notifications.map((n) => ({ ...n, read: true })) })),
      resetDemo: () => {
        setData(seed())
        toast('Демо-данные восстановлены', 'info')
      },
      toasts,
      toast,
      dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
      restoreJoke: (j) => patch((d) => (d.jokes.some((x) => x.id === j.id) ? {} : { jokes: [j, ...d.jokes] })),
    }),
    [data, route, go, settings, handoff, toasts, toast, log],
  )

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore вне StoreProvider')
  return s
}
