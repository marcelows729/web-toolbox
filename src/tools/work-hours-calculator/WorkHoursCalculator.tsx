import { useRef, useState } from 'react'
import { useToolResult } from '../../components/tools/useToolResult'
import CalculationPage from '../everyday-calculations/CalculationPage'
import { calculateWorkHours, formatWorkDuration } from './workHours'

const initial = () => ({ start: '', end: '', breakText: '', nextDay: false })

export default function WorkHoursCalculator() {
  const [values, setValues] = useState(initial)
  const [calculated, setCalculated] = useState<ReturnType<typeof calculateWorkHours> | null>(null)
  const startRef = useRef<HTMLInputElement>(null)
  const result = useToolResult()
  const clearResult = () => { setCalculated(null); result.reset() }
  const update = (patch: Partial<ReturnType<typeof initial>>) => {
    setValues(current => ({ ...current, ...patch }))
    clearResult()
  }

  return <CalculationPage title="勤務時間計算" description="開始・終了時刻から休憩分を引き、実働時間を計算します。日付をまたぐ勤務にも対応します。"
    result={result} related={['duration-calculator', 'unit-converter']} onReset={() => {
      setValues(initial())
      clearResult()
      startRef.current?.focus()
    }} usage={<>
      <p>開始時刻、終了時刻、休憩時間（分）を入力して「実働時間を計算」を押します。終了が翌日の場合は、終了日に「翌日」を選択してください。休憩時間は空欄なら0分です。</p>
      <p>例：9:00〜18:00で休憩60分の場合は、実働8時間0分です。小数時間は小数第2位まで四捨五入して表示します。24時間以内の時刻の差を計算し、給与や残業、日付による時差は計算しません。</p>
    </>}>
    <form onSubmit={event => {
      event.preventDefault()
      clearResult()
      void result.run(() => {
        const next = calculateWorkHours(values.start, values.end, values.breakText, values.nextDay)
        setCalculated(next)
        return `開始：${values.start}\n終了：${values.end}（${values.nextDay ? '翌日' : '当日'}）\n経過：${formatWorkDuration(next.elapsed)}\n休憩：${formatWorkDuration(next.rest)}\n実働：${formatWorkDuration(next.worked)}（${next.decimalHours}時間）`
      })
    }}>
      <fieldset className="calculation-row">
        <legend>時刻と休憩</legend>
        <label className="field-label" htmlFor="work-start">開始時刻
          <input ref={startRef} id="work-start" type="time" value={values.start} onChange={event => update({ start: event.target.value })} />
        </label>
        <label className="field-label" htmlFor="work-end">終了時刻
          <input id="work-end" type="time" value={values.end} onChange={event => update({ end: event.target.value })} />
        </label>
        <label className="field-label" htmlFor="work-day">終了日
          <select id="work-day" value={values.nextDay ? 'next' : 'same'} onChange={event => update({ nextDay: event.target.value === 'next' })}>
            <option value="same">当日</option><option value="next">翌日</option>
          </select>
        </label>
        <label className="field-label" htmlFor="work-break">休憩時間（分）
          <input id="work-break" type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={values.breakText} onChange={event => update({ breakText: event.target.value })} />
        </label>
      </fieldset>
      <div className="action-row"><button id="work-run" type="submit" className="primary-button" disabled={result.busy}>実働時間を計算</button></div>
    </form>
    {calculated !== null && <section className="calculation-result" aria-labelledby="work-result-title">
      <h2 id="work-result-title">実働時間</h2>
      <p id="work-result" className="duration-total">{formatWorkDuration(calculated.worked)}</p>
      <dl className="recipe-results">
        <div><dt>小数時間（概算）</dt><dd>{calculated.decimalHours}時間</dd></div>
        <div><dt>経過時間</dt><dd>{formatWorkDuration(calculated.elapsed)}</dd></div>
        <div><dt>休憩時間</dt><dd>{formatWorkDuration(calculated.rest)}</dd></div>
      </dl>
    </section>}
  </CalculationPage>
}
