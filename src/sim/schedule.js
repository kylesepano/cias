import { day, isLunch, routines } from '../data/employees.js'

function randomFor(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function createSchedule(index, seed, joinedAt) {
  const random = randomFor(seed + index * 113)
  const vary = amount => (random() * 2 - 1) * amount
  const timing = (block, ordinal = index) => block.at + ordinal * block.stagger + vary(block.variance)
  const normalArrival = Math.max(day.start, timing(routines.arrival))
  const arrival = joinedAt !== undefined && joinedAt <= day.end - 8
    ? isLunch(joinedAt) ? day.lunchEnd : joinedAt
    : normalArrival
  const schedule = [
    { kind: 'arrive', at: arrival, title: 'Arrive at the office' },
    { kind: 'work', at: isLunch(arrival + 2) ? day.lunchEnd : arrival + 2, title: 'Start desk work' },
    { kind: 'lunch', at: day.lunchStart, until: day.lunchEnd, title: 'Lunch break' },
    ...routines.coffee.map(block => ({ kind: 'coffee', at: timing(block), duration: 6 + random() * 4, slot: index % 3, title: 'Coffee break' })),
    ...routines.print.map(block => ({ kind: 'print', at: timing(block), duration: 3 + random() * 2, title: 'Use the printer' })),
    ...routines.chat.map(block => ({
      kind: 'chat', at: block.at + Math.floor(index / 2) * block.pairStagger + vary(block.variance),
      duration: 8 + random() * 3, slot: index % 2, title: 'Catch up with a colleague',
    })),
    { kind: 'leave', at: day.end, title: 'Leave the office' },
  ]
  return schedule.filter(event => event.at >= arrival && (!isLunch(event.at) || event.kind === 'lunch'))
    .sort((a, b) => a.at - b.at).map((event, id) => ({ ...event, id }))
}
