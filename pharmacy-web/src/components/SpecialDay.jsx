import { SPECIAL_DAYS, FORCE_SPECIAL } from './festiveConfig'

const DAY = 86400000

function eventDate(rule, year) {
  if (rule.day) return new Date(year, rule.month, rule.day)
  const first = new Date(year, rule.month, 1)
  const offset = (rule.weekday - first.getDay() + 7) % 7
  return new Date(year, rule.month, 1 + offset + (rule.nth - 1) * 7)
}

export function getActiveSpecial() {
  if (FORCE_SPECIAL) return SPECIAL_DAYS.find(s => s.key === FORCE_SPECIAL) || null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return SPECIAL_DAYS.find(s => {
    if (!s.enabled) return false
    const d = eventDate(s.rule, now.getFullYear()).getTime()
    return today >= d - (s.before || 0) * DAY && today <= d + (s.after || 0) * DAY
  }) || null
}

export default function SpecialDay({ special, width = 130 }) {
  if (!special) return null
  return (
    <>
       {special.topRight && (
        <img src={special.topRight} alt="" width={width} draggable={false}
          className="fixed top-0 right-0 z-[66] pointer-events-none select-none" />
      )}
      {special.bottomLeft && (
        <img src={special.bottomLeft} alt="" width={width} draggable={false}
          className="fixed bottom-0 left-0 z-[66] pointer-events-none select-none" />
      )}
      {special.bottomRight && (
        <img src={special.bottomRight} alt="" width={special.bottomRightWidth || width} draggable={false}
          className="fixed bottom-0 right-0 z-[66] pointer-events-none select-none" />
      )}
    </>
  )
}