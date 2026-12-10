const minutesPerDay = 24 * 60

function parseClock(value: string, label: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
    throw new Error(label + 'を入力してください。')
  }
  return Number(match[1]) * 60 + Number(match[2])
}

export function calculateWorkHours(start: string, end: string, breakText: string, nextDay: boolean) {
  const startMinutes = parseClock(start, '開始時刻')
  const endMinutes = parseClock(end, '終了時刻')
  const normalizedBreak = breakText.trim().replace(/[０-９]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xfee0))
  if (normalizedBreak !== '' && !/^\d{1,4}$/.test(normalizedBreak)) {
    throw new Error('休憩時間は分単位の整数で入力してください。')
  }

  const elapsed = endMinutes - startMinutes + (nextDay ? minutesPerDay : 0)
  if (elapsed < 0) throw new Error('終了時刻が開始より前です。翌日終了なら終了日を「翌日」にしてください。')
  if (elapsed > minutesPerDay) throw new Error('開始から終了までの時間は24時間以内にしてください。')
  const rest = Number(normalizedBreak)
  if (rest > elapsed) throw new Error('休憩時間は開始から終了までの時間を超えないようにしてください。')

  const worked = elapsed - rest
  return { elapsed, rest, worked, decimalHours: (worked / 60).toFixed(2) }
}

export const formatWorkDuration = (minutes: number) => `${Math.floor(minutes / 60)}時間${minutes % 60}分`
