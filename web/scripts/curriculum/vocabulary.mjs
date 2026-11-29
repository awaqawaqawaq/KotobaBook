import { createHash } from 'node:crypto'
import { basename } from 'node:path'
import { toString } from 'mdast-util-to-string'
import { headingParts, markdown } from './markdown.mjs'

const chapterFiles = new Bun.Glob('**/V[0-9][0-9][0-9]-*.md')

export function vocabularyChapterPaths(directory) {
  return [...chapterFiles.scanSync({ cwd: directory, absolute: true })]
    .sort((a, b) => basename(a).localeCompare(basename(b)))
}

const wordKey = (surface, reading) => JSON.stringify([surface, reading].map((value) => value.trim().normalize('NFC')))
const combinedMeaningHeaders = ['词性与义项', '词性与本课义项']

export async function addChapterVocabulary(directory, words, origins) {
  const files = vocabularyChapterPaths(directory)
  if (!files.length) throw new Error(directory + ': 找不到 V001 这类词汇章文件')

  const byKey = Map.groupBy(words.values(), ({ surface, reading }) => wordKey(surface, reading))
  for (const file of files) {
    const source = await Bun.file(file).text()
    const { children } = markdown.parse(source)
    const section = children.findIndex((node) => {
      if (node.type !== 'heading' || node.depth !== 2) return false
      const { id } = headingParts(node)
      return id === 'word-list' || /^v\d{3}-words$/u.test(id ?? '')
    })
    const end = children.findIndex((node, index) => index > section && node.type === 'heading' && node.depth <= 2)
    const table = section < 0 ? undefined : children.slice(section + 1, end < 0 ? undefined : end)
      .find((node) => node.type === 'table')
    if (!table) throw new Error(file + ': 找不到章末词表')

    const [header, ...rows] = table.children
    const columns = header.children.map((cell) => toString(cell).trim())
    const surfaceIndex = columns.indexOf('词')
    const readingIndex = columns.indexOf('读音')
    const meaningIndex = columns.findIndex((column) => ['本课义项', '常用义', ...combinedMeaningHeaders].includes(column))
    const posIndex = columns.indexOf('词性')
    const phraseIndex = columns.findIndex((column) => ['常用搭配', '日语搭配', '搭配'].includes(column))
    const translationIndex = columns.findIndex((column) => ['搭配的意思', '中文'].includes(column))
    if ([surfaceIndex, readingIndex, meaningIndex, phraseIndex].includes(-1)) {
      throw new Error(file + ':' + header.position.start.line + ': 词表需要词、读音、义项和搭配表头')
    }

    for (const row of rows) {
      const location = file + ':' + row.position.start.line
      if (row.children.length !== columns.length) throw new Error(location + ': 词表行列与表头不一致')
      const cellText = (index) => toString(row.children[index]).trim()
      const cellMarkdown = (index) => {
        const children = row.children[index].children
        if (!children.length) return ''
        return source.slice(children[0].position.start.offset, children.at(-1).position.end.offset)
      }
      const surface = cellText(surfaceIndex)
      const reading = cellText(readingIndex)
      const meaning = cellText(meaningIndex)
      if (!surface || !reading || !meaning) throw new Error(location + ': 词、读音和义项不能为空')

      const key = wordKey(surface, reading)
      const matches = byKey.get(key) ?? []
      if (matches.length > 1) throw new Error(location + ': 同一写法和读音对应多个词条 ID ' + matches.map(({ id }) => id).join('、'))
      if (matches.length) continue

      let japanese = cellMarkdown(phraseIndex)
      let translation = translationIndex < 0 ? '' : cellText(translationIndex)
      if (combinedMeaningHeaders.includes(columns[meaningIndex])) {
        const translatedPhrase = japanese.match(/^(.+)（([^（）]+)）$/u)
        if (translatedPhrase) [, japanese, translation] = translatedPhrase
      }
      const id = 'word-chapter-' + createHash('sha256').update(key).digest('hex')
      const word = {
        id, surface, reading,
        pos: posIndex < 0 ? '' : cellText(posIndex),
        meanings: [meaning],
        ...(japanese ? { usageExamples: [{ japanese, ...(translation ? { translation } : {}) }] } : {}),
      }
      if (words.has(id)) throw new Error(location + ': 词条 ID 已被使用 ' + id)
      words.set(id, word)
      byKey.set(key, [word])
      origins.push(location)
    }
  }
}
