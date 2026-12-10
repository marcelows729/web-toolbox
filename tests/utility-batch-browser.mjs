import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { assertNoOverflow, click, evaluate, finish, input, navigate, requests, send, viewport, wait } from './browser-client.mjs'

const value = id => evaluate(`document.getElementById(${JSON.stringify(id)}).value`)
const select = async (id, selection) => {
  await evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.value=${JSON.stringify(selection)};el.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  await wait(120)
}
const marker = '001 PrivateFixture'
const csvRoute = '/tools/csv-tsv-converter'
const workRoute = '/tools/work-hours-calculator'

export async function checkUtilityBatch() {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await send('Browser.grantPermissions', {
    origin: process.env.TEST_BASE_URL || 'http://127.0.0.1:5173',
    permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
  })
  await viewport(1280)
  await navigate('/')
  await input('#tool-search', 'タブ区切り')
  await click('[data-tool-id="csv-tsv-converter"] a')
  assert.equal(await evaluate('location.pathname'), csvRoute)
  await input('#table-input', marker + ',"梨,りんご"\n2,"別\n行"')
  await click('#table-run')
  const tsv = marker + '\t梨,りんご\n2\t"別\n行"'
  assert.equal(await value('table-output'), tsv)
  assert.match(await evaluate('document.querySelector(".tool-panel [role=status]").textContent'), /2行/)
  await click('#table-copy')
  assert.equal(await evaluate('navigator.clipboard.readText()'), tsv)
  await select('table-direction', 'tsv')
  assert.equal(await value('table-output'), '')
  await input('#table-input', tsv)
  await click('#table-run')
  assert.equal(await value('table-output'), marker + ',"梨,りんご"\n2,"別\n行"')
  await input('#table-input', '"閉じていない')
  await click('#table-run')
  assert.match(await evaluate('document.querySelector("#table-error").textContent'), /閉じていません/)
  assert.equal(await value('table-output'), '')
  await input('#table-input', '残す')
  await input('#table-input', 'x'.repeat(50001))
  assert.equal(await value('table-input'), '残す')
  assert.match(await evaluate('document.querySelector("#table-error").textContent'), /保持/)
  await click('#table-clear')
  assert.equal(await value('table-input'), '')
  assert.equal(await value('table-direction'), 'csv')
  assert.equal(await evaluate('document.activeElement.id'), 'table-input')
  assert.equal(await evaluate(`JSON.stringify(localStorage).includes(${JSON.stringify(marker)}) || JSON.stringify(sessionStorage).includes(${JSON.stringify(marker)}) || location.search !== ''`), false)
  assert.equal(requests.some(item => decodeURI(item.url).includes(marker) || item.body.includes(marker)), false)

  await navigate('/')
  await input('#tool-search', '夜勤')
  await click('[data-tool-id="work-hours-calculator"] a')
  assert.equal(await evaluate('location.pathname'), workRoute)
  await click('#work-run')
  assert.match(await evaluate('document.querySelector("#calculation-error").textContent'), /開始時刻/)
  await input('#work-start', '09:00')
  await input('#work-end', '18:00')
  await input('#work-break', '６０')
  await click('#work-run')
  assert.equal(await evaluate('document.querySelector("#work-result").textContent'), '8時間0分')
  await input('#work-start', '22:00')
  assert.equal(await evaluate('document.querySelector("#work-result")'), null)
  await input('#work-end', '06:00')
  await input('#work-break', '45')
  await click('#work-run')
  assert.match(await evaluate('document.querySelector("#calculation-error").textContent'), /翌日/)
  await select('work-day', 'next')
  await click('#work-run')
  assert.equal(await evaluate('document.querySelector("#work-result").textContent'), '7時間15分')
  assert.match(await value('calculation-output'), /7\.25時間/)
  await click('#calculation-copy')
  assert.match(await evaluate('navigator.clipboard.readText()'), /7時間15分/)
  await click('#calculation-reset')
  assert.equal(await value('work-start'), '')
  assert.equal(await value('work-day'), 'same')
  assert.equal(await evaluate('document.activeElement.id'), 'work-start')

  await viewport(320)
  for (const theme of ['light', 'dark']) {
    await navigate(csvRoute)
    await click(theme === 'light' ? '.theme-option:first-child' : '.theme-option:last-child')
    await input('#table-input', '012,桜')
    await click('#table-run')
    assert.equal(await value('table-output'), '012\t桜')
    await assertNoOverflow()
    await navigate(workRoute)
    await input('#work-start', '09:00')
    await input('#work-end', '17:30')
    await input('#work-break', '45')
    await click('#work-run')
    assert.equal(await evaluate('document.querySelector("#work-result").textContent'), '7時間45分')
    await assertNoOverflow()
  }
  console.log('PASS: both utility routes; search, conversion, validation, clipboard, reset, privacy, 320px light/dark')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await checkUtilityBatch()
  finish()
}
