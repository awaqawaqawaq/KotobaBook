type Gloss = {
  text: string
  language: string
}

type DictionarySummary = {
  entryId: number
  surfaces: string[]
  readings: string[]
  gloss?: Gloss
}

type DictionaryPage = {
  items: DictionarySummary[]
  hasMore: boolean
}

type DictionarySense = {
  surfaces?: string[]
  readings?: string[]
  pos?: string[]
  fields?: string[]
  misc?: string[]
  dialects?: string[]
  info?: string[]
  glosses?: Gloss[]
  antonyms?: string[]
  refs?: string[]
}

type DictionaryForm = { text: string; info?: string[]; priority?: string[] }

type DictionaryDetail = {
  entry: {
    surfaces?: DictionaryForm[]
    readings: (DictionaryForm & { surfaces?: string[]; noKanji?: boolean })[]
    senses: DictionarySense[]
  }
  source: { name: string; releaseId: number; filename: string }
  labels: Record<string, string>
  chineseExportedAt?: string
}

const entriesPath = '/api/v1/dictionary/entries'

async function fetchDictionary<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Dictionary API returned ${response.status}`)
  return response.json()
}

export function searchDictionary(q: string, limit: number, offset: number, signal: AbortSignal) {
  const params = new URLSearchParams({ q, limit: String(limit), offset: String(offset) })
  return fetchDictionary<DictionaryPage>(`${entriesPath}?${params}`, signal)
}

export function fetchDictionaryEntry(id: number, signal: AbortSignal) {
  return fetchDictionary<DictionaryDetail>(`${entriesPath}/${id}`, signal)
}
