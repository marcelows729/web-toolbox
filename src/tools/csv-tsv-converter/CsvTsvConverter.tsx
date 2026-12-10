import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToolResult } from '../../components/tools/useToolResult'
import { convertDelimited, MAX_TABLE_INPUT } from './delimited'

export default function CsvTsvConverter() {
  const [input, setInput] = useState('')
  const [csvToTsv, setCsvToTsv] = useState(true)
  const [inputError, setInputError] = useState('')
  const [rows, setRows] = useState(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const result = useToolResult()
  const currentFormat = csvToTsv ? 'CSV' : 'TSV'
  const outputFormat = csvToTsv ? 'TSV' : 'CSV'
  const error = inputError || result.error

  const handleInput = (value: string) => {
    result.reset()
    if (value.length > MAX_TABLE_INPUT) {
      setInputError('入力は50,000文字相当までです。直前の入力を保持しています。')
      return
    }
    setInputError('')
    setInput(value)
  }

  return <div className="container tool-page text-formatter">
    <header className="tool-header"><h1>CSV・TSV変換</h1><p>表データのカンマ区切りとタブ区切りを相互に変換します。</p></header>
    <section className="tool-panel" aria-label="CSV・TSV変換">
      <form onSubmit={event => {
        event.preventDefault()
        if (inputError) return
        void result.run(() => {
          const converted = csvToTsv ? convertDelimited(input, ',', '\t') : convertDelimited(input, '\t', ',')
          setRows(converted.rows)
          return converted.text
        })
      }}>
        <label className="field-label" htmlFor="table-direction">変換方向
          <select id="table-direction" value={csvToTsv ? 'csv' : 'tsv'} onChange={event => {
            setCsvToTsv(event.target.value === 'csv')
            result.reset()
          }}>
            <option value="csv">CSV（カンマ区切り）→ TSV（タブ区切り）</option>
            <option value="tsv">TSV（タブ区切り）→ CSV（カンマ区切り）</option>
          </select>
        </label>
        <label className="field-label" htmlFor="table-input">入力（{currentFormat}）</label>
        <textarea ref={inputRef} id="table-input" rows={7} value={input} spellCheck={false}
          placeholder={csvToTsv ? '品名,個数\nりんご,3' : '品名\t個数\nりんご\t3'}
          aria-describedby={`table-help${error ? ' table-error' : ''}`}
          onChange={event => handleInput(event.target.value)} />
        <p className="text-format-help" id="table-help">表のテキストを貼り付けてください。最大50,000文字相当です。</p>
        <div className="action-row">
          <button id="table-run" type="submit" className="primary-button" disabled={!input || !!inputError || result.busy}>変換する</button>
          <button id="table-copy" type="button" className="secondary-button" disabled={result.output === null || result.busy} onClick={() => void result.copy()}>結果をコピー</button>
          <button id="table-clear" type="button" className="secondary-button" onClick={() => {
            setInput('')
            setInputError('')
            setCsvToTsv(true)
            result.reset()
            inputRef.current?.focus()
          }}>クリア</button>
        </div>
      </form>
      {error && <p id="table-error" className="error-box" role="alert">{error}</p>}
      <p className="text-format-status" role="status" aria-live="polite">{result.output !== null ? `${rows.toLocaleString('ja-JP')}行を変換しました。${result.feedback}` : ''}</p>
      <label className="field-label" htmlFor="table-output">出力（{outputFormat}）</label>
      <textarea id="table-output" rows={7} readOnly spellCheck={false} value={result.output ?? ''} />
    </section>
    <section className="tool-info">
      <h2>使い方</h2>
      <p>変換方向を選び、元のデータを貼り付けて「変換する」を押します。セルの区切りと、引用符で囲んだセル内の改行や区切りを区別します。セル内の二重引用符は2つ重ねた形式（""）に対応し、出力の改行はLFに統一し、先頭にBOMがあれば取り除きます。</p>
      <p>数値や日付に自動変換せず、先頭の0も保持します。表計算ソフトへ不明なデータを取り込む場合は、列の形式を「文字列」に設定してください。このツールは数式の実行防止や無害化を行いません。</p>
    </section>
    <section className="tool-info"><h2>入力データについて</h2><p>入力と結果はブラウザ内だけで扱い、保存・送信しません。</p></section>
    <section className="tool-info"><h2>関連ツール</h2><div className="calculation-related"><Link to="/tools/text-formatter">テキスト整形</Link><Link to="/tools/sql-in-generator">SQL IN Generator</Link></div></section>
  </div>
}
