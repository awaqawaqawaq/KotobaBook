import { randomUUID } from 'node:crypto'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { portableChapterFiles, readingGuide } from './distribution.mjs'
import { compileSources, initializeSources } from './source.mjs'
import { exportVocabulary } from './vocabularyExport.mjs'

const usage = [
  'bun web/scripts/curriculum/cli.mjs init --manifest <curriculum.yaml>',
  'bun web/scripts/curriculum/cli.mjs export-chapters --manifest <curriculum.yaml> --out <output-directory>',
  'bun web/scripts/curriculum/cli.mjs export-vocabulary --source <content-directory> --out <output-directory>',
  'bun web/scripts/curriculum/cli.mjs build --manifest <curriculum.yaml> --out <output-directory>',
].join('\n')

async function writeOutput(file, content) {
  await mkdir(dirname(file), { recursive: true })
  const temporary = file + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temporary, content, 'utf8')
    await rename(temporary, file)
  } finally {
    await rm(temporary, { force: true })
  }
}

async function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { manifest: { type: 'string' }, source: { type: 'string' }, out: { type: 'string' }, help: { type: 'boolean' } },
  })

  if (values.help) {
    console.log(usage)
    return
  }
  const [mode] = positionals
  if (positionals.length !== 1) throw new Error(usage)

  if (mode === 'export-vocabulary') {
    if (!values.source || !values.out || values.manifest) throw new Error(usage)
    const outputDirectory = resolve(values.out)
    const target = resolve(outputDirectory, '教材词表.md')
    const content = await exportVocabulary(resolve(values.source), outputDirectory)
    await writeOutput(target, content)
    console.log(target)
    return
  }

  if (values.source || !values.manifest ||
    (mode === 'init' ? values.out !== undefined : !['build', 'export-chapters'].includes(mode) || !values.out)) {
    throw new Error(usage)
  }

  const manifest = resolve(values.manifest)
  if (mode === 'init') {
    const changes = await initializeSources(manifest)
    console.log(changes.length ? changes.join('\n') : '已有 ID，无需更新。')
    return
  }

  const result = await compileSources(manifest)
  const files = mode === 'export-chapters' ? portableChapterFiles(result) : new Map([
    ['阅读顺序.md', readingGuide(result, resolve(values.out))],
    ['curriculum.json', JSON.stringify(result.main, null, 2) + '\n'],
  ])
  for (const [relative, content] of files) {
    const target = resolve(values.out, relative)
    await writeOutput(target, content)
    console.log(target)
  }
}

try {
  await run()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
