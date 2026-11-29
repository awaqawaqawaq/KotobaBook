import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { LineCounter, parseDocument } from 'yaml'
import { authoredBlocks, chapterError, compileChapter, headingParts, idPattern, markdown } from './markdown.mjs'
import { addChapterVocabulary } from './vocabulary.mjs'

const knowledgeKinds = ['words', 'grammarPoints', 'examples', 'exercises']
const validatePackage = new Ajv2020({ strict: false }).compile(
  await Bun.file(new URL('../../../contracts/curriculum.schema.json', import.meta.url)).json(),
)
const frontMatter = /^(---[ \t]*\r?\n)([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m

function fail(location, message) {
  throw new Error(location + ': ' + message)
}

function yamlSource(file, input, offset = 0) {
  const lineCounter = new LineCounter()
  const doc = parseDocument(input, { lineCounter })
  const error = doc.errors[0]
  if (error) fail(file + ':' + (offset + (error.linePos?.[0].line ?? 1)), error.message.split('\n')[0])
  return {
    file,
    doc,
    data: doc.toJS(),
    changed: false,
    at(path) {
      const position = doc.getIn(path, true)?.range?.[0]
      return file + ':' + (offset + (position === undefined ? 1 : lineCounter.linePos(position).line))
    },
  }
}

function object(value, location, field) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail(location, field + ' 需要对象')
  }
  return value
}

function array(value, location, field) {
  if (!Array.isArray(value)) fail(location, field + ' 需要列表')
  return value
}

function inputPath(directory, path, location) {
  if (typeof path !== 'string' || !path.trim()) fail(location, '需要填写源文件路径')
  return resolve(directory, path)
}

async function readChapter(file) {
  const original = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '')
  const header = original.match(frontMatter)
  if (header?.index !== 0) fail(file + ':1', '章文件开头需要 --- 包裹的 YAML 文件头')
  const source = yamlSource(file, header[2], 1)
  const body = original.slice(header[0].length)
  return {
    ...source,
    header: header[0],
    body,
    bodyLine: (header[0].match(/\n/g) ?? []).length + 1,
    tree: markdown.parse(body),
    data: object(source.data, source.at([]), '文件头'),
  }
}

async function load(manifestFile) {
  const manifest = yamlSource(manifestFile, await readFile(manifestFile, 'utf8'))
  const { data, at } = manifest
  object(data, at([]), '清单')
  if (data.authoringVersion !== 1) fail(at(['authoringVersion']), 'authoringVersion 应为 1')
  object(data.course, at(['course']), 'course')
  const workspace = dirname(manifestFile)
  const units = array(data.units, at(['units']), 'units')
  if (!units.length) fail(at(['units']), '至少需要一个学习单元')
  const paths = new Set()
  const chapters = []
  for (const [index, entry] of units.entries()) {
    const location = ['units', index]
    const unit = object(entry, at(location), '学习单元')
    const chapterPaths = array(unit.chapters, at([...location, 'chapters']), 'chapters')
    if (!chapterPaths.length) {
      fail(at([...location, 'chapters']), '学习单元缺少章文件')
    }
    for (const [order, name] of chapterPaths.entries()) {
      const origin = at([...location, 'chapters', order])
      const file = inputPath(workspace, name, origin)
      if (paths.has(file)) fail(origin, '重复列出章文件 ' + name)
      paths.add(file)
      const chapter = await readChapter(file)
      chapters.push({ ...chapter, unit, order: order + 1 })
    }
  }

  const knowledge = new Map()
  const knowledgeFiles = array(data.knowledgeFiles ?? [], at(['knowledgeFiles']), 'knowledgeFiles')
  for (const [index, name] of knowledgeFiles.entries()) {
    const location = at(['knowledgeFiles', index])
    const file = inputPath(workspace, name, location)
    if (knowledge.has(file)) fail(location, '重复列出知识资料 ' + name)
    const source = yamlSource(file, await readFile(file, 'utf8'))
    object(source.data, source.at([]), '知识资料')
    for (const kind of Object.keys(source.data)) {
      if (!knowledgeKinds.includes(kind)) fail(source.at([kind]), '未知知识资料字段 ' + kind)
      array(source.data[kind], source.at([kind]), kind)
    }
    knowledge.set(file, source)
  }

  return { manifest, chapters, knowledge }
}

function identify(source, record, path, prefix, initialize, registered, changes) {
  const location = source.at(path)
  object(record, location, prefix)
  if (record.id === undefined && initialize) {
    record.id = prefix + '-' + randomUUID()
    source.doc.setIn([...path, 'id'], record.id)
    source.changed = true
    changes.push(location + '  ' + record.id)
  }
  if (typeof record.id !== 'string' || !idPattern.test(record.id)) {
    fail(location, prefix + ' 需要有效 ID；缺少 ID 时请先运行 init')
  }
  if (registered.has(record.id)) {
    fail(location, '重复 ID ' + record.id + '，首次定义在 ' + registered.get(record.id))
  }
  registered.set(record.id, location)
}

function indexSource(workspace, initialize, changes) {
  const { manifest, chapters, knowledge } = workspace
  const registered = new Map()
  identify(manifest, manifest.data.course, ['course'], 'course', initialize, registered, changes)
  manifest.data.units.forEach((unit, index) =>
    identify(manifest, unit, ['units', index], 'unit', initialize, registered, changes),
  )
  for (const chapter of chapters) {
    identify(chapter, chapter.data, [], 'lesson', initialize, registered, changes)
  }
  const records = Object.fromEntries(knowledgeKinds.map((kind) => [kind, new Map()]))
  const origins = Object.fromEntries(knowledgeKinds.map((kind) => [kind, []]))
  const prefixes = { words: 'word', grammarPoints: 'grammar', examples: 'example', exercises: 'exercise' }
  for (const source of knowledge.values()) {
    for (const kind of knowledgeKinds) {
      for (const [index, record] of (source.data[kind] ?? []).entries()) {
        const path = [kind, index]
        identify(source, record, path, prefixes[kind], initialize, registered, changes)
        records[kind].set(record.id, record)
        origins[kind].push(source.at(path))
      }
    }
  }
  return { records, origins }
}

export async function initializeSources(manifestFile) {
  const workspace = await load(manifestFile)
  const changes = []
  indexSource(workspace, true, changes)
  const { manifest, chapters, knowledge } = workspace
  const writes = new Map()
  for (const source of [manifest, ...knowledge.values()]) {
    if (source.changed) writes.set(source.file, source.doc.toString())
  }
  for (const chapter of chapters) {
    const [heading, ...nodes] = chapter.tree.children
    if (heading?.type !== 'heading' || heading.depth !== 1) {
      chapterError(chapter, heading, '文件头后需要一个 # 章标题')
    }
    const inserts = []
    for (const node of authoredBlocks(nodes)) {
      if (node.type !== 'heading' || ![2, 3].includes(node.depth) || headingParts(node).id !== undefined) continue
      const id = 'section-' + randomUUID()
      const { start, end } = node.position
      const raw = chapter.body.slice(start.offset, end.offset)
      const closing = raw.match(/[ \t]+#+[ \t]*$/)
      const offset = closing && start.line === end.line ? start.offset + closing.index : end.offset
      inserts.push([offset, ' {#' + id + '}'])
      changes.push(chapter.file + ':' + (chapter.bodyLine + start.line - 1) + '  ' + id)
    }
    let body = chapter.body
    for (const [offset, insert] of inserts.reverse()) {
      body = body.slice(0, offset) + insert + body.slice(offset)
    }
    if (chapter.changed || inserts.length) {
      const header = chapter.changed ? '---\n' + chapter.doc.toString() + '---\n' : chapter.header
      writes.set(chapter.file, header + body)
    }
  }
  for (const [file, content] of writes) await writeFile(file, content, 'utf8')
  return changes
}

function validateKnowledge(records, origins) {
  const kinds = { word: 'words', grammar: 'grammarPoints' }
  function ref(kind, id, location) {
    if (!records[kind].has(id)) fail(location, '找不到 ' + kind + ' 引用 ' + id)
  }
  function refs(values, location) {
    for (const { kind, id } of values) ref(kinds[kind], id, location)
  }
  for (const [index, grammar] of [...records.grammarPoints.values()].entries()) {
    const location = origins.grammarPoints[index]
    for (const id of [...(grammar.prerequisiteIds ?? []), ...(grammar.relatedIds ?? [])]) {
      ref('grammarPoints', id, location)
    }
  }
  for (const [index, example] of [...records.examples.values()].entries()) {
    const location = origins.examples[index]
    for (const id of example.grammarIds ?? []) ref('grammarPoints', id, location)
    for (const segment of example.segments) {
      if (segment.wordId) ref('words', segment.wordId, location)
      for (const id of segment.grammarIds ?? []) ref('grammarPoints', id, location)
    }
  }
  for (const [index, exercise] of [...records.exercises.values()].entries()) {
    const location = origins.exercises[index]
    refs(exercise.knowledgeRefs, location)
    validateExercise(exercise, location)
  }
  return refs
}

function optionIds(options, location) {
  const ids = new Set()
  for (const { id } of options) {
    if (!idPattern.test(id) || ids.has(id)) fail(location, '无效或重复的选项 ID ' + id)
    ids.add(id)
  }
  return ids
}

function validateExercise(exercise, location) {
  const { type, options, prompts, grading } = exercise
  const answers = grading.acceptedAnswers
  if (grading.mode !== 'exact' || !answers?.length) fail(location, '客观题需要 exact 和至少一套有效答案')
  const ids = optionIds(options ?? [], location)
  if (type === 'multiple_choice' && ids.size < 2) fail(location, '单选至少需要两个选项')
  if (type === 'matching') optionIds(prompts, location)
  for (const answer of answers) {
    if (Array.isArray(answer)) {
      if (answer.some((id) => !ids.has(id))) fail(location, '答案引用了未知选项')
      if (type === 'matching' && answer.length !== prompts.length) fail(location, '配对答案必须覆盖全部待配项')
      if (type === 'reordering' && answer.length !== ids.size) fail(location, '排序答案必须包含全部片段')
    } else if (!answer.trim() || (options && !ids.has(answer))) {
      fail(location, '答案为空或引用了未知选项')
    }
  }
}

export async function compileSources(manifestFile) {
  const workspace = await load(manifestFile)
  const { records, origins } = indexSource(workspace, false)
  const { manifest, chapters } = workspace
  const { course, units, packageId, readingCycles, vocabularyChapters, kanjiSources } = manifest.data
  if (vocabularyChapters !== undefined) {
    const directory = inputPath(dirname(manifestFile), vocabularyChapters, manifest.at(['vocabularyChapters']))
    await addChapterVocabulary(directory, records.words, origins.words)
  }
  const main = {
    schemaVersion: 1,
    packageId,
    courses: [readingCycles === undefined ? course : { ...course, readingCycles }],
    units: units.map(({ id, order, title, description }) => ({ id, order, title, description, courseId: course.id })),
    lessons: [],
    ...Object.fromEntries(knowledgeKinds.map((kind) => [kind, [...records[kind].values()]])),
  }
  const compiled = []
  for (const chapter of chapters) {
    const { markdownNodes, ...body } = compileChapter(chapter, records)
    const { id, type, objectives, knowledgeRefs } = chapter.data
    const lesson = { id, unitId: chapter.unit.id, order: chapter.order, type, objectives, knowledgeRefs, ...body }
    main.lessons.push(lesson)
    compiled.push({ lesson, markdownNodes, file: chapter.file })
  }
  if (kanjiSources !== undefined) {
    const byId = new Map(main.lessons.map((lesson) => [lesson.id, lesson]))
    for (const lesson of main.lessons) lesson.kanjiSources = []
    for (const [index, entry] of array(kanjiSources, manifest.at(['kanjiSources']), 'kanjiSources').entries()) {
      const location = manifest.at(['kanjiSources', index])
      const { kanji, lessonId, blockId } = object(entry, location, '汉字出处')
      if (typeof kanji !== 'string' || !/^\p{Script=Han}$/u.test(kanji)) fail(location, 'kanji 需要是一个汉字')
      const lesson = byId.get(lessonId)
      if (!lesson) fail(location, '找不到本课程的章 ' + lessonId)
      if (lesson.kanjiSources.some((source) => source.kanji === kanji)) fail(location, '同一章重复登记汉字 ' + kanji)
      if (blockId !== undefined && !lesson.blocks.some((block) => block.type === 'heading' && block.id === blockId)) {
        fail(location, '章 ' + lessonId + ' 找不到小节 ' + blockId)
      }
      lesson.kanjiSources.push({ kanji, ...(blockId === undefined ? {} : { blockId }) })
    }
  }
  if (!validatePackage(main)) {
    const error = validatePackage.errors[0]
    const [, kind, index] = error.instancePath.split('/')
    const source = kind === 'lessons' ? chapters[index]?.at([])
      : kind === 'units' ? manifest.at(['units', Number(index)]) : undefined
    const location = source ?? origins[kind]?.[index] ?? manifest.at([kind])
    fail(location, (error.instancePath || '#') + ' ' + error.message)
  }

  const verifyRefs = validateKnowledge(records, origins)
  const orders = new Set()
  for (const [index, { order }] of main.units.entries()) {
    if (orders.has(order)) fail(manifest.at(['units', index, 'order']), '学习单元顺序重复 ' + order)
    orders.add(order)
  }
  main.lessons.forEach((lesson, index) => verifyRefs(lesson.knowledgeRefs, chapters[index].at(['knowledgeRefs'])))
  if (readingCycles !== undefined) {
    const byId = new Map(main.lessons.map((lesson) => [lesson.id, lesson]))
    const cycleIds = new Set()
    for (const [index, cycle] of readingCycles.entries()) {
      const path = ['readingCycles', index]
      if (cycleIds.has(cycle.id)) fail(manifest.at([...path, 'id']), '循环 ID 重复 ' + cycle.id)
      cycleIds.add(cycle.id)
      for (const [i, step] of cycle.steps.entries()) {
        const location = manifest.at([...path, 'steps', i])
        const lesson = byId.get(step.lessonId)
        if (!lesson) fail(location, '找不到本课程的章 ' + step.lessonId)
        const headingIndex = (id) => {
          const n = lesson.blocks.findIndex((block) => block.type === 'heading' && block.id === id)
          if (n < 0) fail(location, '章 ' + lesson.id + ' 找不到小节 ' + id)
          return n
        }
        const start = step.from ? headingIndex(step.from) : 0
        const end = step.until ? headingIndex(step.until) : lesson.blocks.length
        if (start >= end) fail(location, '循环阅读范围为空或起止顺序颠倒：' + lesson.id)
      }
    }
  }
  return { main, compiled, records }
}
