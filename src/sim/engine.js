import { day, isLunch, statuses } from '../data/employees.js'
import { baseLayout } from '../data/officeDesign.js'
import { defaultNavigation } from './navigation.js'
import { createSchedule } from './schedule.js'

export const activities = {
  away: { label: 'Off-site', tone: 'slate', icon: 'away' },
  idle: { label: 'At desk', tone: 'green', icon: 'work' },
  walking: { label: 'Walking', tone: 'blue', icon: 'walk' },
  standing: { label: 'Standing', tone: 'blue', icon: 'walk' },
  sitting: { label: 'Sitting down', tone: 'green', icon: 'work' },
  typing: { label: 'Working', tone: 'green', icon: 'work' },
  coffee: { label: 'Coffee break', tone: 'amber', icon: 'coffee' },
  print: { label: 'Printing', tone: 'blue', icon: 'print' },
  chat: { label: 'Chatting', tone: 'pink', icon: 'chat' },
  onBreak: { label: statuses.onBreak, tone: 'amber', icon: 'coffee' },
  field: { label: statuses.field, tone: 'blue', icon: 'field' },
  onLeave: { label: 'On leave', tone: 'pink', icon: 'leave' },
  lunch: { label: 'Lunch break', tone: 'amber', icon: 'lunch' },
}

const outside = { field: 'left for office matters', onLeave: 'is on leave' }
const locations = {
  coffee: 'coffeeSpots', print: 'printSpot', chat: 'chatSpots', onBreak: 'breakSpots',
}
const clamp = value => Math.max(0, Math.min(1, value))
const mix = (from, to, weight) => from + (to - from) * weight
const ease = value => value * value * (3 - 2 * value)
export function turn(from, to, weight) {
  const radians = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + radians * weight
}

export class OfficeSimulation {
  constructor(staff, { seed = 430, layout = baseLayout, navigation = defaultNavigation } = {}) {
    this.staff = staff
    this.seed = seed
    this.layout = layout
    this.navigation = navigation
    this.restart()
  }

  restart() {
    this.minute = day.start
    this.elapsed = 0
    this.log = []
    this.logId = 0
    this.accumulator = 0
    this.printer = null
    this.routeFailures = []
    this.people = this.staff.map((person, index) => this.createPerson(person, index))
  }

  get finished() {
    return this.minute === day.end && this.people.every(person => person.phase === 'finished')
  }

  duty(person) {
    const { onLeave, status } = this.staff[person.index]
    if (onLeave) return 'onLeave'
    if (status === 'field') return 'field'
    if (isLunch(this.minute)) return 'lunch'
    return status ?? 'automatic'
  }

  displayActivity(person) {
    const duty = this.duty(person)
    if (duty === 'onLeave' || duty === 'field') return duty
    if (duty === 'lunch') return person.visible ? 'lunch' : 'away'
    if (this.minute === day.end || person.phase === 'finished') return person.activity
    if (duty === 'working') return 'typing'
    if (duty === 'onBreak') return 'onBreak'
    return person.activity
  }

  createPerson(person, index, joinedAt) {
    const schedule = createSchedule(index, this.seed, joinedAt)
    const departure = schedule.find(event => event.kind === 'leave').at
    const { entry } = this.layout
    return {
      id: person.id, index, x: entry[0], z: entry[1], angle: 0, phase: joinedAt > departure - 8 ? 'finished' : 'away',
      activity: 'away', target: null, seated: null, seatMix: 0, visible: false,
      schedule, done: new Set(), skipped: new Set(), stride: 0, progress: 0, lunchSince: null,
    }
  }

  deskAvailable(desk, employeeId) {
    return this.layout.workstations.some(item => item.id === desk) &&
      !this.staff.some(item => item.id !== employeeId && item.desk === desk) &&
      !this.people.some(person => person.id !== employeeId && person.visible &&
        (person.seated?.deskId === desk || person.target?.deskId === desk))
  }

  saveEmployee(config) {
    const index = this.staff.findIndex(item => item.id === config.id)
    if (!this.deskAvailable(config.desk, config.id)) return false
    if (index < 0) {
      this.people.push(this.createPerson(config, this.staff.length, this.minute))
      this.staff = [...this.staff, config]
    } else {
      this.staff = this.staff.map((employee, i) => i === index ? config : employee)
    }
    return true
  }

  report(person, activity, verb) {
    this.log.unshift({ id: this.logId++, person: person.id, activity, verb, minute: this.minute })
    if (this.log.length > 60) this.log.pop()
  }

  update(dt, speed) {
    this.accumulator += Math.min(dt, .2) * speed
    while (this.accumulator >= 1 / 30) {
      this.step(1 / 30)
      this.accumulator -= 1 / 30
    }
  }

  step(dt) {
    if (this.finished) return
    this.minute = Math.min(day.end, this.minute + dt * day.minutesPerSecond)
    this.elapsed += dt
    for (const person of this.people) this.advance(person, dt)
  }

  workstation(person) {
    return this.layout.workstations.find(desk => desk.id === this.staff[person.index].desk)
  }

  assign(person, event) {
    if (event?.kind === 'print' && this.printer && this.printer !== person.id) return false
    const desk = event ? null : this.workstation(person)
    const spot = event && this.layout[locations[event.kind]]
    const destination = desk ? { ...desk.seat, deskId: desk.id } :
      Array.isArray(spot) ? spot[event.slot] : spot ?? { position: this.layout.entry }
    const origin = person.seated?.approach ?? [person.x, person.z]
    const route = this.navigation.findPath(origin, destination.approach ?? destination.position)
    if (!route) {
      this.routeFailures.push({ person: person.id, event: event?.kind ?? 'work', origin, destination })
      if (event?.id !== undefined) person.skipped.add(event.id)
      return false
    }
    if (event?.kind === 'print') this.printer = person.id
    else if (this.printer === person.id) this.printer = null
    person.target = { ...destination, event }
    person.route = route
    person.waypoint = 0
    if (person.seated) this.transition(person, 'rising', 'standing', .86)
    else this.transition(person, 'walk', 'walking')
    return true
  }

  transition(person, phase, activity, length = 0) {
    person.phase = phase
    person.activity = activity
    person.progress = 0
    person.length = length
  }

  takeOffsite(person, kind) {
    if (person.phase === 'offsite' && person.activity === kind) return
    person.visible = false
    person.target = null
    this.transition(person, 'offsite', kind)
    this.report(person, kind, outside[kind])
  }

  closeEmployee(person) {
    const leave = person.schedule.find(event => event.kind === 'leave')
    if (person.visible) {
      person.done.add(leave.id)
      this.report(person, 'away', 'left the office')
    }
    for (const event of person.schedule) {
      if (!person.done.has(event.id)) person.skipped.add(event.id)
    }
    person.visible = false
    person.target = null
    this.transition(person, 'finished', 'away')
  }

  applyDuty(person, duty) {
    const kind = person.target?.event?.kind
    if (this.minute === day.end) {
      if (!person.visible) {
        this.closeEmployee(person)
        return true
      }
      return kind !== 'leave' && this.assign(person, person.schedule.find(event => event.kind === 'leave'))
    }
    if (Object.hasOwn(outside, duty)) {
      if (!person.visible) {
        this.takeOffsite(person, duty)
        return true
      }
      return kind !== duty && this.assign(person, { kind: duty })
    }

    const breakEvent = { kind: 'onBreak', slot: person.index }
    if (!person.visible) {
      const arrival = person.schedule.find(event => event.kind === 'arrive')
      if (duty === 'automatic' && this.minute < arrival.at) return true
      if (!this.assign(person, duty === 'onBreak' ? breakEvent : null)) return true
      this.report(person, 'walking', person.done.has(arrival.id) ? 'returned to the office' : 'arrived at the office')
      person.visible = true
      person.done.add(arrival.id)
      return true
    }
    if (duty === 'onBreak') return kind === 'onBreak' ? person.phase === 'held' : this.assign(person, breakEvent)
    if (duty === 'working') {
      if (person.phase === 'work' && person.target.deskId === this.workstation(person).id) {
        person.activity = 'typing'
        return true
      }
      return (kind || person.target?.deskId !== this.workstation(person).id) && this.assign(person, null)
    }
    if (kind === 'onBreak' || Object.hasOwn(outside, kind)) return this.assign(person, null)
    return false
  }

  beginActivity(person) {
    const event = person.target.event
    if (!event) {
      this.transition(person, 'work', 'typing')
      const work = person.schedule.find(item => item.kind === 'work')
      if (!person.done.has(work.id)) {
        person.done.add(work.id)
        this.report(person, 'typing', 'settled in at their desk')
      }
      return
    }

    if (event.kind === 'leave') {
      this.closeEmployee(person)
      return
    }
    if (Object.hasOwn(outside, event.kind)) {
      this.takeOffsite(person, event.kind)
      return
    }
    if (event.kind === 'onBreak') {
      this.transition(person, 'held', 'onBreak')
      this.report(person, 'onBreak', 'took a break')
      return
    }

    person.done.add(event.id)
    const verbs = { coffee: 'is taking a coffee break', print: 'is using the printer', chat: 'is catching up with a colleague' }
    person.until = this.minute + event.duration
    this.transition(person, 'task', event.kind)
    this.report(person, event.kind, verbs[event.kind])
  }

  advance(person, dt) {
    if (person.phase === 'finished') return
    const duty = this.duty(person)
    if (duty === 'lunch') {
      if (person.visible && person.lunchSince === null) {
        person.lunchSince = this.minute
        const lunch = person.schedule.find(event => event.kind === 'lunch')
        if (lunch && !person.done.has(lunch.id)) {
          person.done.add(lunch.id)
          this.report(person, 'lunch', 'started their lunch break')
        }
      }
      return
    }
    if (person.lunchSince !== null) {
      if (person.phase === 'task') person.until += this.minute - person.lunchSince
      person.lunchSince = null
    }
    person.progress += dt
    if (duty !== 'automatic' || this.minute === day.end) {
      for (const event of person.schedule) {
        if (event.at > this.minute || person.done.has(event.id) || ['arrive', 'work', 'leave'].includes(event.kind)) continue
        person.skipped.add(event.id)
      }
    }
    if (person.phase === 'rising' || person.phase === 'lowering') {
      const rising = person.phase === 'rising'
      const seat = rising ? person.seated : person.target
      const fraction = clamp(person.progress / person.length)
      const slide = rising ? ease(clamp((fraction - .52) / .48)) : 1 - ease(clamp(fraction / .48))
      person.seatMix = rising ? 1 - ease(clamp(fraction / .58)) : ease(clamp((fraction - .4) / .6))
      person.x = mix(seat.position[0], seat.approach[0], slide)
      person.z = mix(seat.position[1], seat.approach[1], slide)
      if (fraction === 1) {
        if (rising) {
          person.seated = null
          this.transition(person, 'walk', 'walking')
        } else {
          person.seated = seat
          this.beginActivity(person)
        }
      }
      return
    }
    if (this.applyDuty(person, duty)) return
    if (person.target?.deskId && person.target.deskId !== this.staff[person.index].desk &&
        ['work', 'walk', 'orient'].includes(person.phase) && this.assign(person, null)) return
    if (person.phase === 'walk') {
      const [x, z] = person.route[person.waypoint]
      const dx = x - person.x
      const dz = z - person.z
      const distance = Math.hypot(dx, dz)
      const stride = Math.min(distance, dt * (2.48 + person.index * .033))
      if (distance > .00001) {
        person.x += dx * stride / distance
        person.z += dz * stride / distance
        person.angle = turn(person.angle, Math.atan2(dx, dz), 1 - Math.exp(-18 * dt))
        person.stride += stride
      }
      if (distance - stride < .00001) {
        person.x = x
        person.z = z
        person.waypoint++
        if (person.waypoint === person.route.length) {
          if (person.target.rotation !== undefined) this.transition(person, 'orient', 'standing', .28)
          else this.beginActivity(person)
        }
      }
      return
    }
    if (person.phase === 'orient') {
      person.angle = turn(person.angle, person.target.rotation, 1 - Math.exp(-19 * dt))
      if (person.progress >= person.length) {
        person.angle = person.target.rotation
        if (person.target.approach) this.transition(person, 'lowering', 'sitting', .78)
        else this.beginActivity(person)
      }
      return
    }
    if (person.phase === 'task' && this.minute < person.until) return
    if (person.phase === 'task' && person.activity === 'print') this.printer = null

    const eligible = person.schedule.filter(event => event.at <= this.minute && !person.done.has(event.id) &&
      !person.skipped.has(event.id) && !['work', 'arrive', 'lunch', 'leave'].includes(event.kind))
    const event = eligible.find(item => item.kind !== 'print' || !this.printer)
    if (event && this.assign(person, event)) return
    if (person.phase === 'task') this.assign(person, null)
    else person.activity = (this.elapsed + person.index * 3.2) % 19 > 16 ? 'idle' : 'typing'
  }
}

export function formatTime(minute) {
  const hours = Math.floor(minute / 60)
  return `${hours % 12 || 12}:${String(Math.floor(minute % 60)).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`
}

