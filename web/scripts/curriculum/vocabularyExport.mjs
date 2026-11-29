import { basename, relative, sep } from 'node:path'
import { toString } from 'mdast-util-to-string'
import { headingParts, markdown } from './markdown.mjs'
import { vocabularyChapterPaths } from './vocabulary.mjs'

const vocabularySections = new Set([
  'word-list', 'word-mnemonics', 'other-word-characters', 'families', 'kanji', 'kana-words',
])

function isVocabularyTable(node) {
  if (node.type !== 'table') return false
  const headers = node.children[0].children.map((cell) => toString(cell).trim())
  return /^(?:字|汉字)(?:$|与读音$|\s*[·・])/u.test(headers[0])
    || headers.some((name, index) =>
      ['词', '单词'].includes(name) && ['读音', '记法', '助记'].includes(headers[index + 1]),
    )
}

function chapterSections(nodes) {
  const root = { sections: [], body: [] }
  const stack = [root]
  for (const node of nodes) {
    if (node.type === 'heading') {
      while (stack.length > 1 && stack.at(-1).heading.depth >= node.depth) stack.pop()
      const section = { heading: node, sections: [], body: [] }
      stack.at(-1).sections.push(section)
      stack.push(section)
    } else {
      stack.at(-1).body.push(node)
    }
  }
  return root.sections
}

function renderSection({ heading, sections, body }, source) {
  const { id, title } = headingParts(heading)
  const includeBody = vocabularySections.has(id) || body.some(isVocabularyTable)
  const descendants = sections.flatMap((section) => renderSection(section, source))
  if (!includeBody && !descendants.length) return []

  const mark = '#'.repeat(Math.min(heading.depth + 1, 6))
  const parts = [mark + ' ' + title]
  if (includeBody && body.length) {
    // Keep the authored tables, inline notation and paragraph spacing intact.
    parts.push(source.slice(body[0].position.start.offset, body.at(-1).position.end.offset))
  }
  return [...parts, ...descendants]
}

export async function exportVocabulary(sourceDirectory, outputDirectory) {
  const files = vocabularyChapterPaths(sourceDirectory)
  if (!files.length) throw new Error(sourceDirectory + ': 找不到 V001 这类词汇章文件')

  const chapters = ['# 教材词表']
  for (const file of files) {
    const source = await Bun.file(file).text()
    const { children } = markdown.parse(source)
    const titleIndex = children.findIndex((node) => node.type === 'heading' && node.depth === 1)
    if (titleIndex < 0) throw new Error(file + ': 找不到章标题')
    const sections = chapterSections(children.slice(titleIndex + 1)).flatMap((section) => renderSection(section, source))
    if (!sections.length) throw new Error(file + ': 找不到词表或汉字助记')

    const code = basename(file).slice(0, 4)
    const title = headingParts(children[titleIndex]).title
    chapters.push(markdown.stringify({
      type: 'root',
      children: [{
        type: 'heading',
        depth: 2,
        children: [{
          type: 'link',
          url: relative(outputDirectory, file).split(sep).map(encodeURIComponent).join('/'),
          children: [{ type: 'text', value: title.startsWith(code) ? title : code + '　' + title }],
        }],
      }],
    }).trimEnd(), ...sections)
  }
  return chapters.join('\n\n') + '\n'
}
