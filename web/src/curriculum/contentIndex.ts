import type { ContentBlock, ContentIndex, LessonKnowledge } from './protocol'

function byId<Entry extends { id: string }>(entries: Entry[]) {
  return new Map(entries.map((entry) => [entry.id, entry]))
}

export function indexContent(data: LessonKnowledge): ContentIndex {
  return {
    words: byId(data.words),
    grammars: byId(data.grammarPoints),
    examples: byId(data.examples),
    exercises: byId(data.exercises),
  }
}

export function flattenBlocks(blocks: readonly ContentBlock[]): ContentBlock[] {
  return blocks.flatMap((block) =>
    block.type === 'columns' || block.type === 'accordion'
      ? [block, ...flattenBlocks(block.children)]
      : [block],
  )
}
