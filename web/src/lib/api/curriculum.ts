import type { Course, CourseOutline, LessonDetail } from '../../curriculum/protocol'

async function fetchCurriculum<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, { signal })
  if (!response.ok) throw new Error(`Curriculum API returned ${response.status}`)
  return response.json()
}

export function fetchCourses(signal: AbortSignal) {
  return fetchCurriculum<Course[]>('courses', signal)
}

export function fetchCourseOutline(id: string, signal: AbortSignal) {
  return fetchCurriculum<CourseOutline>(`courses/${encodeURIComponent(id)}`, signal)
}

export function fetchLesson(id: string, signal: AbortSignal) {
  return fetchCurriculum<LessonDetail>(`lessons/${encodeURIComponent(id)}`, signal)
}
