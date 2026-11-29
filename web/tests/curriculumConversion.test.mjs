import { expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { portableChapterFiles, readingGuide } from '../scripts/curriculum/distribution.mjs'
import { compileSources, initializeSources } from '../scripts/curriculum/source.mjs'
import { exportVocabulary } from '../scripts/curriculum/vocabularyExport.mjs'

const conditions = fileURLToPath(new URL('../../content/curriculum.conditions.yaml', import.meta.url))
const header = [
  '---', 'id: lesson-fixture', 'type: grammar',
  'objectives: [测试教材]', 'knowledgeRefs: []', '---', '', '# 样例', '',
].join('\n')

async function fixture(body, run, { initialize = false, knowledge = '{}' } = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'lexfold-curriculum-'))
  const manifest = join(directory, 'curriculum.yaml')
  const chapter = join(directory, 'chapter.md')
  try {
    await Promise.all([
      writeFile(chapter, body),
      writeFile(join(directory, 'knowledge.yaml'), knowledge),
      writeFile(manifest, JSON.stringify({
        authoringVersion: 1,
        packageId: 'fixture',
        course: { ...(initialize ? {} : { id: 'course-fixture' }), title: '测试', description: '' },
        units: [{ ...(initialize ? {} : { id: 'unit-fixture' }), order: 1, title: '单元', description: '', chapters: ['chapter.md'] }],
        knowledgeFiles: ['knowledge.yaml'],
      })),
    ])
    await run({ manifest, chapter })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

test('条件与假设从同一份资料编成可导入 JSON 和纯 Markdown', async () => {
  const first = await compileSources(conditions)
  const second = await compileSources(conditions)
  expect(second.main).toEqual(first.main)
  const [lesson] = first.main.lessons
  expect(lesson.blocks.filter(({ type }) => type === 'example')).toHaveLength(2)
  expect(lesson.exerciseIds).toEqual([
    'exercise-book-before-travel', 'exercise-u19-arrival-request', 'exercise-u19-ba-transfer',
    'exercise-u19-no-reservation', 'exercise-u19-past-discovery',
  ])
  const exerciseBlock = lesson.blocks.find((block) =>
    block.type === 'exercise' && block.exerciseId === 'exercise-book-before-travel',
  )
  expect(exerciseBlock).toBeDefined()
  expect(lesson.entityRefs).toEqual(expect.arrayContaining([
    { kind: 'grammar', id: 'grammar-condition-to', role: 'teach' },
    { kind: 'example', id: 'example-kyoto-arrival', blockId: 'opening', role: 'teach' },
    { kind: 'grammar', id: 'grammar-nara', role: 'teach' },
    { kind: 'exercise', id: 'exercise-book-before-travel', blockId: exerciseBlock.id, role: 'teach' },
  ]))
  expect(first.main.exercises[0].grading.acceptedAnswers).toEqual(['plan'])

  const files = portableChapterFiles(first)
  expect(portableChapterFiles(second)).toEqual(files)
  const chapter = files.get('chapters/lesson-u19.md')
  expect(chapter).toContain('京都（きょうと）に着（つ）いたら')
  expect(chapter).toContain('B. 京都に行くなら')
  expect(chapter).toContain('## 答案与解析')
  expect(chapter).toContain('1. 答案　京都に行くなら')
  expect(chapter).not.toMatch(/:(?:term|ruby)\[|::exercise|<details>|\{#/)
  expect([...files.keys()]).toEqual(['chapters/lesson-u19.md'])
})

test('教材词表逐章保留助记、原表头和源稿链接', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lexfold-vocabulary-'))
  const first = [
    header, '## 正文 {#intro}', '', '此段正文无需导出。', '',
    '## 汉字读音与助记 {#word-mnemonics}', '',
    '| 汉字 | 记法 | 用这个字组成的词 |', '| --- | --- | --- |',
    '| 見 | 记住みる | :ruby[見]{reading=み}る |', '',
    '## 词汇表 {#word-list}', '',
    '| 词 | 读音 | 词性与义项 | 常用搭配 |', '| --- | --- | --- | --- |',
    '| 見る | みる | 看 | 地図を見る |',
  ].join('\n')
  const second = [
    '# V002　问候', '', '## 本章词表 {#word-list}', '',
    '| 词 | 读音 | 词性 | 本课义项 | 常用搭配 | 搭配的意思 |',
    '| --- | --- | --- | --- | --- | --- |',
    '| さん | さん | 接尾词 | 敬称 | 林さん | 林先生 |',
  ].join('\n')
  try {
    await Promise.all([
      writeFile(join(directory, 'V002-问候.md'), second),
      writeFile(join(directory, 'V001-样例.md'), first),
    ])
    const exported = await exportVocabulary(directory, join(directory, 'out'))
    expect(exported.indexOf('## [V001')).toBeLessThan(exported.indexOf('## [V002'))
    expect(exported).toContain('(../V001-%E6%A0%B7%E4%BE%8B.md)')
    expect(exported).toContain('| 汉字 | 记法 | 用这个字组成的词 |')
    expect(exported).toContain(':ruby[見]{reading=み}る')
    expect(exported).toContain('| 词 | 读音 | 词性与义项 | 常用搭配 |')
    expect(exported).toContain('| 词 | 读音 | 词性 | 本课义项 | 常用搭配 | 搭配的意思 |')
    expect(exported).not.toContain('此段正文无需导出。')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('词表编译复用已有词 ID 并校验汉字出处', async () => {
  const sourceChapter = header + '## 汉字助记 {#notes}\n\n助记正文。\n'
  await fixture(sourceChapter, async ({ manifest }) => {
    const directory = dirname(manifest)
    const source = JSON.parse(await readFile(manifest, 'utf8'))
    source.vocabularyChapters = '.'
    source.kanjiSources = [{ kanji: '見', lessonId: 'lesson-fixture', blockId: 'notes' }]
    const cells = [
      '# V003 注音与词表', '', '## V003 词表 {#v003-words}', '',
      '| 词 | 读音 | 词性 | 常用义 | 搭配 |', '| --- | --- | --- | --- | --- |',
      '| :ruby[見]{reading=み}る | みる | 一段他动词 | 看 | 地図を見る |',
      '| 見える | みえる | 一段自动词 | 看得见 | :ruby[山]{reading=やま}が:ruby[見]{reading=み}える |',
    ].join('\n')
    await Promise.all([
      writeFile(manifest, JSON.stringify(source)),
      writeFile(join(directory, 'V003-样例.md'), cells),
    ])
    const { main } = await compileSources(manifest)
    expect(main.words).toHaveLength(2)
    expect(main.words[0].id).toBe('word-miru')
    expect(main.words[1].usageExamples).toEqual([{ japanese: ':ruby[山]{reading=やま}が:ruby[見]{reading=み}える' }])
    expect(main.lessons[0].kanjiSources).toEqual([{ kanji: '見', blockId: 'notes' }])
    source.kanjiSources[0].blockId = 'missing'
    await writeFile(manifest, JSON.stringify(source))
    await expect(compileSources(manifest)).rejects.toThrow('章 lesson-fixture 找不到小节 missing')
  }, { knowledge: JSON.stringify({ words: [{ id: 'word-miru', surface: '見る', reading: 'みる', pos: '一段他动词', meanings: ['看'] }] }) })
})

test('初始化仅补缺失 ID，重跑和改标题后保持不变', async () => {
  const body = header.replace('id: lesson-fixture\n', '') + '\n## 小节 ##\n\n正文。'
  await fixture(body, async ({ manifest, chapter }) => {
    const before = await initializeSources(manifest)
    expect(before).toHaveLength(4)
    const original = await readFile(chapter, 'utf8')
    expect(original).toMatch(/## 小节 \{#section-[a-z0-9-]+\} ##/)
    expect(await initializeSources(manifest)).toEqual([])
    expect(await readFile(chapter, 'utf8')).toBe(original)

    const result = await compileSources(manifest)
    await writeFile(chapter, original.replace('小节', '新标题'))
    const renamed = await compileSources(manifest)
    expect(renamed.main.lessons[0].blocks[0].id).toBe(result.main.lessons[0].blocks[0].id)
    expect(renamed.main.lessons[0].blocks[0].text).toBe('新标题')
  }, { initialize: true })
})

test('保留跨块引用式链接并展开折叠、提示和多列', async () => {
  const body = [
    header, '[查看][source]与[小结](#summary)。', '',
    '::::columns', '', ':::callout[提示]{variant=tip}', '', ':mark[重点] 与 :ruby[帰]{reading=かえ}る。', '', ':::', '',
    ':::accordion[拓展]', '', '补充阅读。', '', ':::', '', '::::', '',
    '## 小结 {#summary}', '', ':::summary', '', '- 两个要点。', '', ':::', '',
    '[source]: https://example.com/source',
  ].join('\n')
  await fixture(body, async ({ manifest }) => {
    const result = await compileSources(manifest)
    const [prose, columns] = result.main.lessons[0].blocks
    expect(prose.markdown).toContain('[查看](https://example.com/source)')
    expect(columns.children.map(({ type }) => type)).toEqual(['callout', 'accordion'])
    const chapter = portableChapterFiles(result).get('chapters/lesson-fixture.md')
    expect(chapter).toContain('[查看](https://example.com/source)')
    expect(chapter).toContain('见〈小结〉')
    expect(chapter).toContain('**重点**')
    expect(chapter).toContain('帰（かえ）る')
    expect(chapter).toContain('补充阅读。')
    expect(chapter).not.toContain(':::')
  })
})

test('缺失引用、遗留 HTML 和未闭合容器有源文件行号', async () => {
  for (const [body, error] of [
    ['::exercise{ref=missing}', /chapter\.md:10: 找不到 exercises 引用 missing/],
    ['<details><summary>答案</summary>', /chapter\.md:10: 请用教学组件标记替换原始 HTML/],
    [':::callout[提示]\n\n正文。', /chapter\.md:10: 容器 :::callout 缺少结束标记/],
  ]) {
    await fixture(header + '\n' + body, async ({ manifest }) => {
      await expect(compileSources(manifest)).rejects.toThrow(error)
    })
  }
})

test('循环按章内锚点分段，同一章只收录一次', async () => {
  await fixture(header + '开篇说明。\n\n## 基本形式 {#base}\n\n初读材料。\n\n## 否定 {#negative}\n\n深入材料。', async ({ manifest }) => {
    const source = JSON.parse(await readFile(manifest, 'utf8'))
    const first = { lessonId: 'lesson-fixture', until: 'negative' }
    const second = { lessonId: 'lesson-fixture', from: 'negative' }
    source.readingCycles = [
      { id: 'first', title: '初读', steps: [first] },
      { id: 'second', title: '深入', steps: [second] },
    ]
    const save = () => writeFile(manifest, JSON.stringify(source))
    await save()
    const compiled = await compileSources(manifest)
    expect(compiled.main.lessons).toHaveLength(1)
    expect(compiled.main.courses[0].readingCycles).toEqual(source.readingCycles)
    const guide = readingGuide(compiled, join(dirname(manifest), 'build'))
    expect(guide.match(/\(\.\.\/chapter\.md\)/g)).toHaveLength(2)
    expect(guide).toContain('(../chapter.md#negative)')
    expect(guide).toContain('读到〈否定〉之前')
    expect(guide).not.toContain('初读材料。')
    expect(guide).not.toContain('深入材料。')
    source.readingCycles.reverse()
    await save()
    const reordered = readingGuide(await compileSources(manifest), join(dirname(manifest), 'build'))
    expect(reordered.indexOf('### 深入')).toBeLessThan(reordered.indexOf('### 初读'))
    source.readingCycles.reverse()
    for (const [step, error] of [
      [{ lessonId: 'other' }, '找不到本课程的章'],
      [{ ...second, from: 'typo' }, '找不到小节'],
      [{ ...second, until: 'base' }, '起止顺序颠倒'],
    ]) {
      source.readingCycles[1].steps = [step]
      await save()
      await expect(compileSources(manifest)).rejects.toThrow(error)
    }
  })
})
