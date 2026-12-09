export type JokeStatus = 'backlog' | 'draft' | 'ready' | 'tested'
export type HumorStyle = 'absurd' | 'self' | 'observe' | 'sarcasm' | 'dark' | 'twist'
export type Topic =
  | 'relations'
  | 'family'
  | 'work'
  | 'it'
  | 'money'
  | 'daily'
  | 'travel'
  | 'society'
  | 'free'
export type Audience = 'openmic' | 'corporate' | 'young' | 'wide' | 'experts'
export type SetSection = 'opening' | 'main' | 'closing'

export interface JokeVersion {
  version: number
  text: string
  date: string
  note?: string
}

export interface Joke {
  id: string
  title: string
  text: string
  topic: Topic
  style: HumorStyle
  status: JokeStatus
  version: number
  rating: number // 1–5, личная оценка
  createdAt: string
  updatedAt: string
  history: JokeVersion[]
  stageRuns?: number // сколько раз проверена на сцене
  laughs?: number // средний смех со сцены (раз за шутку)
}

// Идея = подтема внутри темы, о которой можно написать шутки. Это ещё не шутка.
export interface Idea {
  id: string
  text: string // подтема
  angle?: string // с какой стороны зайти
  topic: Topic
  theme?: string // своя тема, если выбрана «Свободная тема»
  createdAt: string
}

export interface SetItem {
  jokeId: string
  section: SetSection
}

export interface ComedySet {
  id: string
  title: string
  duration: number // минут
  topic: string
  audience: Audience
  items: SetItem[]
  createdAt: string
  notes?: string
}

export interface Comment {
  id: string
  author: string
  text: string
  createdAt: string
}

export interface Post {
  id: string
  author: string
  role: string
  avatar: string // цвет
  title: string
  text: string
  topic: Topic
  likes: number
  liked: boolean
  comments: Comment[]
  createdAt: string
  ask: string // какой фидбек нужен
}

export interface Activity {
  id: string
  kind: 'doctor' | 'idea' | 'set' | 'library' | 'community' | 'hall'
  text: string
  at: string
}

export interface Notification {
  id: string
  text: string
  at: string
  read: boolean
}

export type EventKind = 'class' | 'openmic' | 'concert'

export interface GuildEvent {
  id: string
  title: string
  kind: EventKind
  date: string
  place: string
  slots: number // слотов на сцене, 0 = только слушать
  going: string[] // кто записался прийти (запись = посещение, не выступление)
  attendees: string[] // кто был: отмечает админ, за это очки «посещение»
  performers: string[] // кто выступал: отмечает админ, за это очки «выступление»
}

export interface Member {
  id: string
  name: string
  job: string
  level: string
  likes: number // за месяц, до лайков в ленте
  comments: number // разборы чужих шуток за месяц
  admin?: boolean
  blocked?: boolean // заблокирован админом: не публикует и не комментирует
}

export type Role = 'member' | 'admin'

// ===== ИИ =====

export interface JokeAnalysis {
  structure: { setup: string; development: string; punchline: string }
  scores: { potential: number; brevity: number; surprise: number; clarity: number }
  verdict: string
  weaknesses: string[]
  recommendations: string[]
  punchlines: { text: string; why: string }[]
  tags: string[]
  bayan: { score: number; matches: string[]; comment: string }
  improved: string
  wordCount: number
  seconds: number
}

export interface IdeaDraft {
  text: string
  angle: string
}

export interface JokeDraft {
  title: string
  text: string
}

export interface Completion {
  text: string // готовая шутка целиком
  part: string // что дописала модель: сетап или панч
  why: string
}

export interface HallResult {
  clarity: number
  reactions: { strong: number; smile: number; neutral: number; miss: number }
  problems: string[]
  attentionRisk: 'низкий' | 'средний' | 'высокий'
  format: string
  verdict: string
  timeline: { phrase: string; reaction: 'strong' | 'smile' | 'neutral' | 'miss' }[]
  panel: { name: string; role: string; text: string }[] // разбор как на занятии: опытные комики
}

export interface SetAdvice {
  order: string[]
  sections: Record<string, SetSection>
  comments: string[]
  callbacks: string[]
  lpm: number
}

export interface AISettings {
  mode: 'demo' | 'llm'
  apiKey: string
  baseUrl: string
  model: string
}
