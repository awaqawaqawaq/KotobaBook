export type ContentBlock = { id: string } & (
  | { type: 'heading'; text: string; level?: number }
  | { type: 'prose'; markdown: string }
  | { type: 'callout'; markdown: string; title?: string; variant?: string }
  | { type: 'grammar_card'; grammarId: string }
  | { type: 'word_card'; wordId: string }
  | { type: 'vocabulary_group'; title: string; wordIds: string[] }
  | { type: 'example'; exampleId: string }
  | { type: 'comparison'; title: string; items: { title: string; text: string; meaning?: string }[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'passage'; title: string; exampleIds: string[] }
  | { type: 'columns'; children: ContentBlock[] }
  | { type: 'accordion'; title: string; children: ContentBlock[] }
  | { type: 'exercise'; exerciseId: string }
  | { type: 'exercise_group'; title: string; markdown: string; exerciseIds: string[] }
  | { type: 'summary'; points: string[] }
)

export type Course = { id: string; title: string; description: string }
type Unit = Course & { courseId: string; order: number }
export type Lookup = { kind: 'word' | 'grammar'; id: string }
type KnowledgeRef = Lookup & { role: 'teach' | 'review' | 'mention' }

export type EntityRef = {
  kind: 'word' | 'grammar' | 'example' | 'exercise'
  id: string
  blockId?: string
  role?: 'teach' | 'review' | 'mention'
}

export type Lesson = {
  id: string
  unitId: string
  order: number
  type: 'grammar' | 'vocabulary' | 'reading' | 'practice' | 'review' | 'assessment'
  title: string
  objectives: string[]
  knowledgeRefs: KnowledgeRef[]
  blocks: ContentBlock[]
  exerciseIds: string[]
  entityRefs?: EntityRef[]
}

export type Word = {
  id: string
  surface: string
  reading: string
  meanings: string[]
  pos: string
  conjugationClass?: string
  kanjiRefs?: { kanji: string; reading: string; baseReading?: string; readingType?: string }[]
  collocations?: string[]
  notes?: string
  tags?: string[]
}

export type Grammar = {
  id: string
  pattern: string
  meanings: string[]
  connection: string[]
  explanation: string
  nativeIntuition?: string
  prerequisiteIds?: string[]
  relatedIds?: string[]
  tags?: string[]
}

export type Example = {
  id: string
  segments: { text: string; ruby?: string; wordId?: string; grammarIds?: string[] }[]
  translation: string
  explanation: string
  grammarIds?: string[]
}

export type ExerciseOption = { id: string; text: string }
export type ExerciseAnswer = string | string[]

export type Exercise = {
  id: string
  prompt: string
  knowledgeRefs: KnowledgeRef[]
  explanation: string
} & (
  | {
      type: 'multiple_choice' | 'fill_blank' | 'conjugation' | 'reading' | 'translation' | 'comprehension'
      options?: ExerciseOption[]
      grading: { mode: 'exact' | 'self'; acceptedAnswers?: string[]; referenceAnswers?: string[] }
    }
  | {
      type: 'multiple_select' | 'reordering'
      options: ExerciseOption[]
      grading: { mode: 'exact'; acceptedAnswers: string[][]; referenceAnswers?: string[] }
    }
  | {
      type: 'matching'
      prompts: ExerciseOption[]
      options: ExerciseOption[]
      grading: { mode: 'exact'; acceptedAnswers: string[][]; referenceAnswers?: string[] }
    }
)

export type CurriculumPackage = {
  schemaVersion: 1
  packageId: string
  courses: Course[]
  units: Unit[]
  lessons: Lesson[]
  words: Word[]
  grammarPoints: Grammar[]
  examples: Example[]
  exercises: Exercise[]
}

export type LessonSummary = Pick<Lesson, 'id' | 'unitId' | 'order' | 'type' | 'title'>
export type CourseOutline = { course: Course; units: (Unit & { lessons: LessonSummary[] })[] }
export type LessonKnowledge = Pick<CurriculumPackage, 'words' | 'grammarPoints' | 'examples' | 'exercises'>
export type LessonDetail = LessonKnowledge & { lesson: Lesson & { revision: number } }

export type ContentIndex = {
  words: ReadonlyMap<string, Word>
  grammars: ReadonlyMap<string, Grammar>
  examples: ReadonlyMap<string, Example>
  exercises: ReadonlyMap<string, Exercise>
}
