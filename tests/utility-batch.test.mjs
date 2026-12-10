import assert from 'node:assert/strict'
import test from 'node:test'
import { convertDelimited } from '../src/tools/csv-tsv-converter/delimited.ts'
import { calculateWorkHours, formatWorkDuration } from '../src/tools/work-hours-calculator/workHours.ts'
import { tools } from '../src/tools/registry.ts'

test('CSV・TSV変換: 区切り・引用符・セル内改行・先頭ゼロを区別する', () => {
  const csv = '\uFEFF番号,説明,備考\r\n001,"りんご,梨",🍎\r\n002,"1行目\r\n2行目","""引用"""\r\n'
  const tsv = '番号\t説明\t備考\n001\tりんご,梨\t🍎\n002\t"1行目\n2行目"\t"""引用"""\n'
  assert.deepEqual(convertDelimited(csv, ',', '\t'), { text: tsv, rows: 3 })
  assert.deepEqual(convertDelimited(tsv, '\t', ','), { text: csv.slice(1).replaceAll('\r\n', '\n'), rows: 3 })
  assert.equal(convertDelimited('"タブ\t保持", =x', ',', '\t').text, '"タブ\t保持"\t =x')
  assert.equal(convertDelimited('"\uFEFF先頭"', ',', '\t').text, '"\uFEFF先頭"')
})

test('CSV・TSV変換: 空セルと空行・末尾改行を区別する', () => {
  const input = ',\n\n""\nA,\n'
  const tsv = '\t\n""\n""\nA\t\n'
  assert.deepEqual(convertDelimited(input, ',', '\t'), { text: tsv, rows: 4 })
  assert.deepEqual(convertDelimited('A,', ',', '\t'), { text: 'A\t', rows: 1 })
  assert.deepEqual(convertDelimited('A\nB', ',', '\t'), { text: 'A\nB', rows: 2 })
  assert.deepEqual(convertDelimited('""', ',', '\t'), { text: '""', rows: 1 })
})

test('CSV・TSV変換: 不正な引用符と入力・出力の超過を拒否する', () => {
  assert.throws(() => convertDelimited('', ',', '\t'), /入力/)
  assert.throws(() => convertDelimited('a,"open', ',', '\t'), /閉じていません/)
  assert.throws(() => convertDelimited('a,"quoted"tail', ',', '\t'), /後に/)
  assert.throws(() => convertDelimited('a,un"quoted', ',', '\t'), /セル全体/)
  assert.throws(() => convertDelimited('a'.repeat(50001), ',', '\t'), /50,000/)
  assert.throws(() => convertDelimited('\n'.repeat(50000), ',', '\t'), /100,000/)
  assert.equal(convertDelimited('0'.repeat(50000), ',', '\t').text.length, 50000)
})

test('勤務時間計算: 休憩・全角分・翌日・小数時間・24時間境界', () => {
  assert.deepEqual(calculateWorkHours('09:00','18:00','６０',false), { elapsed: 540, rest: 60, worked: 480, decimalHours: '8.00' })
  assert.deepEqual(calculateWorkHours('22:00','06:00','45',true), { elapsed: 480, rest: 45, worked: 435, decimalHours: '7.25' })
  assert.equal(calculateWorkHours('00:00','00:00','',false).worked, 0)
  assert.equal(calculateWorkHours('00:00','00:00','',true).worked, 1440)
  assert.equal(calculateWorkHours('12:00','12:01','',false).decimalHours, '0.02')
  assert.equal(calculateWorkHours('12:00','12:01','1',false).worked, 0)
  assert.equal(formatWorkDuration(435), '7時間15分')
})

test('勤務時間計算: 時刻・休憩・日またぎを検証する', () => {
  for (const bad of ['', '9:00', '24:00', '10:60', '09:00:21']) assert.throws(() => calculateWorkHours(bad,'12:00','',false), /開始時刻/)
  for (const bad of ['-1', '1.5', '1e2', '1,000', '99999']) assert.throws(() => calculateWorkHours('09:00','12:00',bad,false), /整数/)
  assert.throws(() => calculateWorkHours('22:00','06:00','',false), /翌日/)
  assert.throws(() => calculateWorkHours('06:00','07:00','',true), /24時間/)
  assert.throws(() => calculateWorkHours('06:00','07:00','61',false), /超えない/)
})

test('追加ツール: 日本語検索語とカテゴリを登録する', () => {
  const csv = tools.find(tool => tool.id === 'csv-tsv-converter')
  const work = tools.find(tool => tool.id === 'work-hours-calculator')
  assert.equal(csv.category, 'text')
  assert.ok(csv.keywords.includes('タブ区切り'))
  assert.equal(work.category, 'datetime')
  assert.ok(work.keywords.includes('夜勤'))
})
