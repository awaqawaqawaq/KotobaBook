import type { Exercise, ExerciseAnswer } from './protocol'

const normalize = (value: string) => value.normalize('NFC').trim()

export function canSubmitExercise(exercise: Exercise, answer: ExerciseAnswer): boolean {
  switch (exercise.type) {
    case 'multiple_select':
      return Array.isArray(answer) && answer.length > 0
    case 'matching':
      return Array.isArray(answer) && answer.length === exercise.prompts.length && answer.every(Boolean)
    case 'reordering':
      return Array.isArray(answer) && answer.length === exercise.options.length
    default:
      return typeof answer === 'string' && normalize(answer) !== ''
  }
}

export function isCorrectExerciseAnswer(exercise: Exercise, answer: ExerciseAnswer): boolean {
  if (!canSubmitExercise(exercise, answer)) return false

  switch (exercise.type) {
    case 'multiple_select':
    case 'matching':
    case 'reordering': {
      if (!Array.isArray(answer)) return false
      const selected = exercise.type === 'multiple_select' ? answer.toSorted() : answer
      return exercise.grading.acceptedAnswers.some((accepted) => {
        const expected = exercise.type === 'multiple_select' ? accepted.toSorted() : accepted
        return expected.length === selected.length && expected.every((id, index) => id === selected[index])
      })
    }
    default:
      return typeof answer === 'string' && Boolean(exercise.grading.acceptedAnswers?.some(
        (accepted) => normalize(accepted) === normalize(answer),
      ))
  }
}

export function exerciseReferenceAnswers(exercise: Exercise): string[] {
  if (exercise.grading.referenceAnswers?.length) return exercise.grading.referenceAnswers

  const options = new Map(exercise.options?.map(({ id, text }) => [id, text]))
  const optionText = (id: string) => options.get(id) ?? id
  switch (exercise.type) {
    case 'multiple_select':
      return exercise.grading.acceptedAnswers.map((accepted) => accepted.map(optionText).join('、'))
    case 'reordering':
      return exercise.grading.acceptedAnswers.map((accepted) => accepted.map(optionText).join(' '))
    case 'matching':
      return exercise.grading.acceptedAnswers.map((accepted) => exercise.prompts
        .map(({ text }, index) => `${text} → ${optionText(accepted[index])}`)
        .join('；'),
      )
    default:
      return (exercise.grading.acceptedAnswers ?? []).map(optionText)
  }
}
