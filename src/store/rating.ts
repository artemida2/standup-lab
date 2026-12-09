import { useMemo } from 'react'
import { useStore } from './store'
import type { Member } from '../types'
import { ME } from '../data/seed'

// Очки за месяц. Правило простое и видно всем: так рейтинг поощряет
// не только смешные шутки, но и помощь другим и выход на сцену.
export const POINTS = { like: 1, comment: 2, performance: 5, visit: 3 } as const
export const POINTS_RULE = 'Лайк на вашу шутку 1 очко, разбор чужой шутки 2, посещение занятия или мероприятия 3, выступление 5'

// Таблица для экрана «Рейтинг»: за что и сколько
export const POINTS_TABLE: [string, string, number][] = [
  ['Лайк на вашу шутку в ленте', 'Каждый лайк от участника гильдии', POINTS.like],
  ['Разбор чужой шутки', 'Ваш комментарий к шутке в ленте: что работает, что убрать', POINTS.comment],
  ['Посещение', 'Занятие курса, открытый микрофон или концерт. Отмечает админ гильдии', POINTS.visit],
  ['Выступление', 'Выход на сцену на открытом микрофоне или концерте. Тоже отмечает админ', POINTS.performance],
]
export const PRIZE = 'Первое место месяца получает подарок от гильдии и слот хедлайнера на открытом микрофоне'

export interface Score {
  member: Member
  likes: number
  comments: number
  performances: number
  visits: number
  points: number
  place: number
}

// withHidden: false убирает из таблицы тех, кто попросил не показывать себя в рейтинге
export function useRating(withHidden = true): Score[] {
  const { members, posts, events, hideMe } = useStore()
  return useMemo(() => {
    const now = Date.now()
    const scores = members.filter((m) => withHidden || !(m.id === ME && hideMe)).map((m) => {
      const likes = m.likes + posts.filter((p) => p.author === m.name).reduce((s, p) => s + p.likes, 0)
      const comments = m.comments + posts.reduce((s, p) => s + p.comments.filter((c) => c.author === m.name).length, 0)
      // Посещения и выступления берём из отметок админа на прошедших мероприятиях
      const past = events.filter((e) => new Date(e.date).getTime() < now)
      const visits = past.filter((e) => e.attendees.includes(m.id)).length
      const performances = past.filter((e) => e.performers.includes(m.id)).length
      const points = likes * POINTS.like + comments * POINTS.comment + performances * POINTS.performance + visits * POINTS.visit
      return { member: m, likes, comments, performances, visits, points, place: 0 }
    })
    scores.sort((a, b) => b.points - a.points)
    scores.forEach((s, i) => (s.place = i + 1))
    return scores
  }, [members, posts, events, hideMe, withHidden])
}
