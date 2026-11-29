import { toString } from 'mdast-util-to-string'
import remarkCjkFriendly from 'remark-cjk-friendly/bidi'
import remarkDirective from 'remark-directive'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

export const markdown = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkCjkFriendly)
  .use(remarkDirective)
  .use(remarkStringify, { bullet: '-', emphasis: '*' })

const anchorPattern = /\s+\{#([^}]*)\}\s*$/
export const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const chapterSources = new Set(['columns', 'accordion'])
const scalarRefs = {
  example: ['example', 'exampleId', 'examples'],
  word: ['word_card', 'wordId', 'words'],
  grammar: ['grammar_card', 'grammarId', 'grammarPoints'],
  exercise: ['exercise', 'exerciseId', 'exercises'],
}
const listRefs = {
  vocabulary: ['vocabulary_group', 'wordIds', 'words'],
  passage: ['passage', 'exampleIds', 'examples'],
  'exercise-group': ['exercise_group', 'exerciseIds', 'exercises'],
}
const inlineAttributes = {
  ruby: ['reading'], term: ['id'], quote: ['lang'], aside: [], mark: [], ja: [],
}

export function chapterError(chapter, node, message) {
  const line = chapter.bodyLine + (node?.position.start.line ?? 1) - 1
  throw new Error(chapter.file + ':' + line + ': ' + message)
}

export function headingParts(node) {
  const title = toString(node).trim()
  const anchor = title.match(anchorPattern)
  return { id: anchor?.[1], title: anchor ? title.slice(0, anchor.index) : title }
}

export function componentBody(node) {
  return node.children[0]?.data?.directiveLabel ? node.children.slice(1) : node.children
}

export function authoredBlocks(nodes) {
  return nodes.flatMap((node) =>
    node.type === 'containerDirective' && chapterSources.has(node.name)
      ? [node, ...authoredBlocks(componentBody(node))]
      : [node],
  )
}

export function compileChapter(chapter, knowledge) {
  const { children } = chapter.tree
  const [heading, ...body] = children
  if (heading?.type !== 'heading' || heading.depth !== 1) {
    chapterError(chapter, heading, '文件头后需要一个 # 章标题')
  }

  const reserved = new Map()
  const topLevel = new Set()
  const markdownNodes = new Map()
  const exercises = new Set()
  const definitions = new Map()
  const entityRefs = []
  const seenRefs = new Set()
  const kindNames = {
    examples: 'example',
    words: 'word',
    grammarPoints: 'grammar',
    exercises: 'exercise',
  }

  function addEntityRef(kind, id, blockId = '', role = 'teach') {
    const key = `${kind}:${id}:${blockId}`
    if (!seenRefs.has(key)) {
      seenRefs.add(key)
      entityRefs.push({ kind, id, ...(blockId ? { blockId } : {}), ...(role ? { role } : {}) })
    }
  }

  function includeExampleDetails(exampleId, blockId) {
    const example = knowledge.examples.get(exampleId)
    if (!example) return
    for (const gid of example.grammarIds ?? []) addEntityRef('grammar', gid, blockId, 'mention')
    for (const seg of example.segments ?? []) {
      if (seg.wordId) addEntityRef('word', seg.wordId, blockId, 'mention')
      for (const gid of seg.grammarIds ?? []) addEntityRef('grammar', gid, blockId, 'mention')
    }
  }

  function includeExerciseDetails(exerciseId, blockId) {
    const exercise = knowledge.exercises.get(exerciseId)
    if (!exercise) return
    for (const ref of exercise.knowledgeRefs ?? []) {
      addEntityRef(ref.kind, ref.id, blockId, ref.role ?? 'review')
    }
  }

  for (const ref of chapter.data.knowledgeRefs ?? []) {
    addEntityRef(ref.kind, ref.id, '', ref.role ?? 'teach')
  }

  visit(chapter.tree, 'definition', (node) => {
    if (!definitions.has(node.identifier)) definitions.set(node.identifier, node)
  })
  let nextBlock = 1
  for (const node of authoredBlocks(body)) {
    if (node.type === 'heading' && ![2, 3].includes(node.depth)) {
      chapterError(chapter, node, '小节请使用 ## 或 ###')
    }
    const id = blockId(node)
    if (node.type === 'heading' && !id) {
      chapterError(chapter, node, '小节缺少 {#id}，请先运行 init')
    }
    if (id === undefined) continue
    if (!idPattern.test(id)) chapterError(chapter, node, '无效的块 ID ' + id)
    if (reserved.has(id)) chapterError(chapter, node, '重复的块 ID ' + id)
    reserved.set(id, node)
  }
  for (const node of body) {
    const id = blockId(node)
    if (id !== undefined) topLevel.add(id)
  }

  function blockId(node) {
    if (node.type === 'heading') return headingParts(node).id
    return node.type === 'leafDirective' || node.type === 'containerDirective' ? node.attributes?.id : undefined
  }

  function allocateId(node) {
    const id = blockId(node)
    if (id !== undefined) return id
    while (reserved.has('block-' + nextBlock)) nextBlock++
    return 'block-' + nextBlock++
  }

  function validateProse(node, blockId) {
    if (node.type === 'html') chapterError(chapter, node, '请用教学组件标记替换原始 HTML')
    if (node.type === 'paragraph' && node.children[0]?.type === 'text' && /^:{2,}[a-z]/i.test(node.children[0].value)) {
      chapterError(chapter, node, '组件标记格式有误，请检查引号、括号和空行')
    }
    if (node.type === 'leafDirective' || node.type === 'containerDirective') {
      chapterError(chapter, node, '此处需要正文，组件请放在章节或可嵌套的容器中')
    }
    if (node.type === 'textDirective') {
      if (!Object.hasOwn(inlineAttributes, node.name)) chapterError(chapter, node, '未知行内标记 :' + node.name)
      checkAttributes(node, inlineAttributes[node.name])
      if (node.name === 'ruby') attribute(node, 'reading')
      if (node.name === 'term') {
        const id = attribute(node, 'id')
        if (knowledge.words.has(id)) {
          addEntityRef('word', id, blockId, 'teach')
        } else if (knowledge.grammarPoints.has(id)) {
          addEntityRef('grammar', id, blockId, 'teach')
        } else {
          chapterError(chapter, node, '找不到教材词汇或语法 ' + id)
        }
      }
      if (node.name === 'quote' && node.attributes?.lang && !['ja', 'zh-Hans'].includes(node.attributes.lang)) {
        chapterError(chapter, node, '引语语言应为 ja 或 zh-Hans')
      }
    }
    if (node.type === 'link' || node.type === 'definition') {
      if (node.url.startsWith('#') && !topLevel.has(node.url.slice(1))) {
        chapterError(chapter, node, '找不到本章锚点 ' + node.url)
      }
      if (!/^[a-z][a-z0-9+.-]*:/i.test(node.url) && /\.md(?:[?#]|$)/i.test(node.url)) {
        chapterError(chapter, node, '首版链接支持章内锚点和外部来源')
      }
    }
    node.children?.forEach((child) => validateProse(child, blockId))
  }

  function checkAttributes(node, names) {
    for (const field of Object.keys(node.attributes ?? {})) {
      if (!names.includes(field)) {
        chapterError(chapter, node, '未知属性 ' + field + '（' + node.name + '）')
      }
    }
  }

  function attribute(node, name) {
    const value = node.attributes?.[name]?.trim()
    if (!value) chapterError(chapter, node, node.name + ' 需要 ' + name)
    return value
  }

  function label(node) {
    const result = node.type === 'leafDirective'
      ? toString(node).trim()
      : node.children[0]?.data?.directiveLabel ? toString(node.children[0]).trim() : ''
    if (!result) chapterError(chapter, node, node.name + ' 需要方括号中的标题')
    return result
  }

  function resolve(node, kind, id) {
    if (!knowledge[kind].has(id)) chapterError(chapter, node, '找不到 ' + kind + ' 引用 ' + id)
    if (kind === 'exercises') exercises.add(id)
    return id
  }

  function prose(nodes, id) {
    nodes.forEach((node) => validateProse(node, id))
    let hasReferences = false
    function inlineLinks(node) {
      if (node.type === 'linkReference' || node.type === 'imageReference') {
        const { url, title } = definitions.get(node.identifier)
        hasReferences = true
        return node.type === 'linkReference'
          ? { type: 'link', url, title, children: node.children.map(inlineLinks) }
          : { type: 'image', url, title, alt: node.alt }
      }
      return node.children ? { ...node, children: node.children.map(inlineLinks) } : node
    }
    const portable = nodes.map(inlineLinks)
    markdownNodes.set(id, portable.filter((node) => node.type !== 'definition'))
    if (!nodes.length) return ''
    if (hasReferences) return markdown.stringify({ type: 'root', children: portable }).trimEnd()
    return chapter.body.slice(nodes[0].position.start.offset, nodes.at(-1).position.end.offset)
  }

  function table(node, nodes) {
    if (nodes.length !== 1 || nodes[0].type !== 'table') {
      chapterError(chapter, node, node.name + ' 内应当只有一张 Markdown 表格')
    }
    const [headers, ...rows] = nodes[0].children.map((row) => row.children.map((cell) => {
      if (cell.children.some((child) => child.type !== 'text')) {
        chapterError(chapter, cell, node.name + ' 的单元格使用纯文本；富文本表格直接写在正文')
      }
      return toString(cell)
    }))
    if (rows.some((row) => row.length !== headers.length)) {
      chapterError(chapter, node, '表格行列与表头不一致')
    }
    return { headers, rows }
  }

  function compileComponent(node, id) {
    if (node.type === 'containerDirective') {
      const source = chapter.body.slice(node.position.start.offset, node.position.end.offset).trimEnd()
      const opening = source.match(/^:+/)[0].length
      const closing = source.slice(source.lastIndexOf('\n') + 1).trim()
      if (!/^:+$/.test(closing) || closing.length < opening) {
        chapterError(chapter, node, '容器 :::' + node.name + ' 缺少结束标记')
      }
    }
    if (Object.hasOwn(scalarRefs, node.name) && node.type === 'leafDirective') {
      const [type, key, kind] = scalarRefs[node.name]
      checkAttributes(node, ['id', 'ref'])
      const refId = resolve(node, kind, attribute(node, 'ref'))
      const entityKind = kindNames[kind]
      addEntityRef(entityKind, refId, id, 'teach')
      if (kind === 'examples') includeExampleDetails(refId, id)
      if (kind === 'exercises') includeExerciseDetails(refId, id)
      return { id, type, [key]: refId }
    }

    if (Object.hasOwn(listRefs, node.name)) {
      const [type, key, kind] = listRefs[node.name]
      const group = node.name === 'exercise-group'
      if (group !== (node.type === 'containerDirective')) {
        chapterError(chapter, node, node.name + (group ? ' 需要 ::: 容器' : ' 需要 :: 单行引用'))
      }
      checkAttributes(node, ['id', 'refs'])
      const refs = attribute(node, 'refs').split(/\s+/)
      if (new Set(refs).size !== refs.length) chapterError(chapter, node, '组件内的 refs 有重复 ID')
      const resolved = refs.map((ref) => resolve(node, kind, ref))
      const entityKind = kindNames[kind]
      for (const refId of resolved) {
        addEntityRef(entityKind, refId, id, 'teach')
        if (kind === 'examples') includeExampleDetails(refId, id)
        if (kind === 'exercises') includeExerciseDetails(refId, id)
      }
      const block = { id, type, title: label(node), [key]: resolved }
      if (group) block.markdown = prose(componentBody(node), id)
      return block
    }

    if (node.type !== 'containerDirective') {
      chapterError(chapter, node, '未知单行块 ::' + node.name)
    }
    const children = componentBody(node)
    switch (node.name) {
      case 'callout': {
        checkAttributes(node, ['id', 'variant'])
        const variant = node.attributes?.variant
        if (variant && !['tip', 'warning'].includes(variant)) {
          chapterError(chapter, node, '提示类型应为 tip 或 warning')
        }
        return { id, type: 'callout', title: label(node), ...(variant ? { variant } : {}), markdown: prose(children, id) }
      }
      case 'accordion':
        checkAttributes(node, ['id'])
        return { id, type: 'accordion', title: label(node), children: compileBlocks(children) }
      case 'columns':
        checkAttributes(node, ['id'])
        return { id, type: 'columns', children: compileBlocks(children, true) }
      case 'comparison': {
        checkAttributes(node, ['id'])
        const { headers, rows } = table(node, children)
        if (headers.length !== 3) chapterError(chapter, node, '用法对照表需要三列')
        const items = rows.map(([title, text, meaning]) => ({ title, text, ...(meaning ? { meaning } : {}) }))
        return { id, type: 'comparison', title: label(node), items }
      }
      case 'table':
        checkAttributes(node, ['id'])
        return { id, type: 'table', ...table(node, children) }
      case 'summary': {
        checkAttributes(node, ['id'])
        const [list] = children
        if (children.length !== 1 || list.type !== 'list' || list.ordered || list.children.some(
          (item) => item.children.length !== 1 || item.children[0].type !== 'paragraph'
            || item.children[0].children.some((child) => child.type !== 'text'),
        )) {
          chapterError(chapter, node, '小结使用无序列表，每项写一段纯文本')
        }
        return { id, type: 'summary', points: list.children.map((item) => toString(item)) }
      }
      default:
        chapterError(chapter, node, '未知容器 :::' + node.name)
    }
  }

  function compileBlocks(nodes, separateProse = false) {
    const blocks = []
    let pending = []
    function flushProse() {
      if (!pending.length) return
      const id = allocateId(pending[0])
      blocks.push({ id, type: 'prose', markdown: prose(pending, id) })
      pending = []
    }
    for (const node of nodes) {
      if (node.type === 'heading') {
        flushProse()
        const { id, title } = headingParts(node)
        blocks.push({ id, type: 'heading', level: node.depth, text: title })
      } else if (node.type === 'leafDirective' || node.type === 'containerDirective') {
        flushProse()
        blocks.push(compileComponent(node, allocateId(node)))
      } else {
        pending.push(node)
        if (separateProse) flushProse()
      }
    }
    flushProse()
    return blocks
  }

  const blocks = compileBlocks(body)
  return { title: toString(heading).trim(), blocks, markdownNodes, exerciseIds: [...exercises], entityRefs }
}
