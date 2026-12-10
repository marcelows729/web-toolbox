export type Delimiter = ',' | '\t'
export const MAX_TABLE_INPUT = 50_000
const MAX_TABLE_OUTPUT = 100_000

type ParseState = 'initial' | 'plain' | 'quoted' | 'closed'

export function convertDelimited(text: string, from: Delimiter, to: Delimiter) {
  if (text.length > MAX_TABLE_INPUT) throw new Error('入力は50,000文字相当までです。')
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (!source) throw new Error('変換するデータを入力してください。')
  const lines: string[] = []
  let row: string[] = []
  let field = ''
  let state: ParseState = 'initial'
  let outputLength = 0

  const finishField = () => {
    row.push(field)
    field = ''
    state = 'initial'
  }
  const finishRow = () => {
    finishField()
    const line = row.map(value => {
      const quote = (row.length === 1 && value === '') || value.startsWith('\uFEFF') ||
        value.includes(to) || value.includes('"') || value.includes('\n')
      return quote ? '"' + value.replace(/"/g, '""') + '"' : value
    }).join(to)
    outputLength += line.length + (lines.length ? 1 : 0)
    if (outputLength > MAX_TABLE_OUTPUT) throw new Error('出力が100,000文字相当を超えます。データを分けて変換してください。')
    lines.push(line)
    row = []
  }

  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (state === 'quoted') {
      if (char !== '"') field += char
      else if (source[i + 1] === '"') { field += '"'; i++ }
      else state = 'closed'
    } else if (char === from) {
      finishField()
    } else if (char === '\n') {
      finishRow()
    } else if (state === 'closed') {
      throw new Error(`${lines.length + 1}件目のレコード：閉じ引用符の後に区切り文字または改行が必要です。`)
    } else if (char === '"') {
      if (state !== 'initial') throw new Error(`${lines.length + 1}件目のレコード：セル内に引用符を書く場合は、セル全体を引用符で囲んでください。`)
      state = 'quoted'
    } else {
      state = 'plain'
      field += char
    }
  }
  if (state === 'quoted') throw new Error(`${lines.length + 1}件目のレコード：引用符が閉じていません。`)
  if (state !== 'initial' || row.length) finishRow()
  const ending = source.endsWith('\n') ? '\n' : ''
  if (outputLength + ending.length > MAX_TABLE_OUTPUT) throw new Error('出力が100,000文字相当を超えます。データを分けて変換してください。')
  return { text: lines.join('\n') + ending, rows: lines.length }
}
