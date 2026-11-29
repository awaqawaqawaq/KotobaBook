import { relative, sep } from 'node:path'
import { exerciseReferenceAnswers } from '../../src/curriculum/exerciseGrading.ts'
import { markdown } from './markdown.mjs'

const text = (value) => ({ type: 'text', value })
const paragraph = (value) => ({ type: 'paragraph', children: [text(value)] })
const heading = (depth, value) => ({ type: 'heading', depth: Math.min(depth, 6), children: [text(value)] })
const quote = (...values) => ({ type: 'blockquote', children: values.map(paragraph) })

function list(values, ordered = false) {
  return {
    type: 'list', ordered, start: ordered ? 1 : undefined, children: values.map((value) => ({
      type: 'listItem', children: [paragraph(value)],
    }))
  }
}

function table(rows) {
  return {
    type: 'table', children: rows.map((row) => ({
      type: 'tableRow', children: row.map((value) => ({ type: 'tableCell', children: [text(value)] })),
    }))
  }
}

function reading(segment) {
  return segment.text + (segment.ruby ? '（' + segment.ruby + '）' : '')
}

function formatChapter({ lesson, markdownNodes }, records, depth) {
  const knowledge = new Map()
  const answers = []
  const blockNames = {
    example: '例句', exercise: '练习', table: '接续表', summary: '本课小结', columns: '对照内容',
  }
  const blockTitle = (block) => block.title ?? block.text
    ?? (block.type === 'word_card' ? records.words.get(block.wordId).surface : undefined)
    ?? (block.type === 'grammar_card' ? records.grammarPoints.get(block.grammarId).pattern : undefined)
    ?? blockNames[block.type]
  const anchors = new Map(lesson.blocks.map((block) => [block.id, blockTitle(block)]))

  function readProse(id) {
    function portable(node) {
      const children = node.children?.flatMap(portable)
      if (node.type === 'link' && node.url.startsWith('#')) {
        return [...children, text('（见〈' + anchors.get(node.url.slice(1)) + '〉）')]
      }
      if (node.type !== 'textDirective') {
        return [children ? { ...node, children } : node]
      }

      switch (node.name) {
        case 'ruby': return [...children, text('（' + node.attributes.reading + '）')]
        case 'aside': return [text('（'), ...children, text('）')]
        case 'quote':
          return node.attributes?.lang === 'zh-Hans'
            ? [text('“'), ...children, text('”')]
            : [text('「'), ...children, text('」')]
        case 'mark': return [{ type: 'strong', children }]
        case 'term': {
          const { id } = node.attributes
          const word = records.words.get(id)
          knowledge.set(id, word
            ? word.surface + '（' + word.reading + '）　' + word.meanings.join('；')
            : records.grammarPoints.get(id).pattern + '　' + records.grammarPoints.get(id).meanings.join('；'))
          return children
        }
        case 'ja': return children
      }
    }
    return markdownNodes.get(id).flatMap(portable)
  }

  function example(id) {
    const record = records.examples.get(id)
    const sentence = record.segments.map(reading).join('')
    return [quote(sentence, ...(record.translation ? [record.translation] : [])),
    ...(record.explanation ? [paragraph(record.explanation)] : [])]
  }

  function question(id, level) {
    const exercise = records.exercises.get(id)
    const number = answers.length + 1
    answers.push('答案　' + exerciseReferenceAnswers(exercise).join(' / ')
      + (exercise.explanation ? '　' + exercise.explanation : ''))

    const nodes = [heading(level, '第 ' + number + ' 题'), paragraph(exercise.prompt)]
    if (exercise.prompts) nodes.push(paragraph('待配项'), list(exercise.prompts.map(({ text: value }) => value)))
    if (exercise.options) {
      nodes.push(list(exercise.options.map(({ text: value }, i) =>
        String.fromCharCode(65 + i) + '. ' + value,
      )))
    }
    return nodes
  }

  function renderBlocks(blocks, nesting = 0) {
    const titleDepth = Math.min(depth + 2 + nesting, 6)
    return blocks.flatMap((block) => {
      switch (block.type) {
        case 'heading':
          return [heading(depth - 1 + block.level + nesting, block.text)]
        case 'prose':
          return readProse(block.id)
        case 'example':
          return example(block.exampleId)
        case 'passage':
          return [heading(titleDepth, block.title), ...block.exampleIds.flatMap(example)]
        case 'word_card': {
          const word = records.words.get(block.wordId)
          return [heading(titleDepth, word.surface + '（' + word.reading + '）'), paragraph(word.meanings.join('；')),
          ...(word.collocations?.length ? [paragraph('搭配　' + word.collocations.join('、'))] : []),
          ...(word.notes ? [paragraph(word.notes)] : [])]
        }
        case 'grammar_card': {
          const grammar = records.grammarPoints.get(block.grammarId)
          return [heading(titleDepth, grammar.pattern), paragraph(grammar.meanings.join('；')),
          paragraph('接续　' + grammar.connection.join('、')), paragraph(grammar.explanation),
          ...(grammar.nativeIntuition ? [paragraph(grammar.nativeIntuition)] : [])]
        }
        case 'vocabulary_group':
          return [heading(titleDepth, block.title), table([['词汇', '读音', '释义'],
          ...block.wordIds.map((id) => {
            const word = records.words.get(id)
            return [word.surface, word.reading, word.meanings.join('；')]
          })])]
        case 'comparison':
          return [heading(titleDepth, block.title), table([['用法', '例句', '译文'],
          ...block.items.map(({ title, text: sentence, meaning }) => [title, sentence, meaning ?? ''])])]
        case 'table':
          return [table([block.headers, ...block.rows])]
        case 'callout':
          return [heading(titleDepth, block.title), { type: 'blockquote', children: readProse(block.id) }]
        case 'accordion':
          return [heading(titleDepth, block.title), ...renderBlocks(block.children, nesting + 1)]
        case 'columns':
          return renderBlocks(block.children, nesting)
        case 'exercise':
          return question(block.exerciseId, titleDepth)
        case 'exercise_group':
          return [heading(titleDepth, block.title), ...readProse(block.id),
          ...block.exerciseIds.flatMap((id) => question(id, titleDepth + 1))]
        case 'summary':
          return [heading(titleDepth, '本课小结'), list(block.points)]
      }
    })
  }

  const children = [heading(depth, lesson.title), ...renderBlocks(lesson.blocks)]
  if (knowledge.size) children.push(heading(depth + 1, '词汇和语法说明'), list([...knowledge.values()]))
  if (answers.length) children.push(heading(depth + 1, '答案与解析'), list(answers, true))
  return children
}

// Explicit standalone export for readers who need rendered chapters outside the project.
export function portableChapterFiles({ compiled, records }) {
  const files = new Map()
  for (const chapter of compiled) {
    files.set('chapters/' + chapter.lesson.id + '.md', markdown.stringify({
      type: 'root', children: formatChapter(chapter, records, 1),
    }))
  }
  return files
}

export function readingGuide({ compiled, main }, outputDirectory) {
  const course = main.courses[0]
  const chapters = new Map(compiled.map((chapter) => [chapter.lesson.id, chapter]))
  const children = [heading(1, course.title), heading(2, '按篇章阅读')]

  function stepsList(steps) {
    const items = steps.map(({ lessonId, from, until }) => {
      const { file, lesson } = chapters.get(lessonId)
      // Leave non-ASCII characters legible, escape characters with URL meaning in filenames.
      const path = relative(outputDirectory, file).split(sep).map((part) =>
        part.replace(/[%?#\s<>]/gu, (char) => encodeURIComponent(char)),
      ).join('/')
      const section = (id) => lesson.blocks.find((block) => block.id === id).text
      const link = {
        type: 'link', url: from ? path + '#' + from : path,
        children: [text(lesson.title + (from ? ' · ' + section(from) : ''))],
      }
      const range = until ? '，读到〈' + section(until) + '〉之前' : from ? '，读至章末' : ''
      return { type: 'listItem', children: [{ type: 'paragraph', children: range ? [link, text(range)] : [link] }] }
    })
    return { type: 'list', ordered: true, start: 1, spread: false, children: items }
  }

  for (const unit of [...main.units].sort((a, b) => a.order - b.order)) {
    const steps = compiled.filter(({ lesson }) => lesson.unitId === unit.id)
      .map(({ lesson }) => ({ lessonId: lesson.id }))
    children.push(heading(3, unit.title), stepsList(steps))
  }
  if (course.readingCycles) {
    children.push(heading(2, '跨篇循环阅读'))
    for (const cycle of course.readingCycles) children.push(heading(3, cycle.title), stepsList(cycle.steps))
  }
  return markdown.stringify({ type: 'root', children })
}
