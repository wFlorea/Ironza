import { addDays, dayOfWeek, hourIn, mondayOf } from './date'
import type { DatePlans, IsoDate, SplitType, WeeklyPlan } from './types'

/** How many weeks can be planned, counting the current one. */
export const PLANNING_WEEKS = 4

/** Dates that can be planned: today through the last day of the planning window. */
export function planningWindow(today: IsoDate) {
  const weekStart = mondayOf(today)
  return { weekStart, first: today, last: addDays(weekStart, PLANNING_WEEKS * 7 - 1) }
}

const HOUR_MS = 60 * 60 * 1000
/** A workout that runs past midnight is still going this long after a set was last added to it. */
const STILL_GOING_MS = 4 * HOUR_MS
/** Once it's finished it stays this long, so its summary can be read. */
const JUST_FINISHED_MS = HOUR_MS
/** By this hour it's over: a set added to it after that was typed in the next day, or had to wait on the phone for signal. */
const NIGHT_ENDS_HOUR = 6

/** Whether yesterday's workout is still the one on screen after midnight in `timeZone`. */
export function isStillGoing(finishedAt: string | null, lastSetAt: string | undefined, now: Date, timeZone: string): boolean {
  // Without sets it never started.
  if (!lastSetAt || hourIn(timeZone, now) >= NIGHT_ENDS_HOUR) return false
  const since = now.getTime() - Date.parse(finishedAt ?? lastSetAt)
  return since < (finishedAt === null ? STILL_GOING_MS : JUST_FINISHED_MS)
}

/** A day has ended everywhere on earth this long after it began in UTC. */
const DAY_OVER_MS = 36 * HOUR_MS

/** Whether a day was only written down after it was over, like a workout someone forgot to log. */
export function isAddedLater(date: IsoDate, createdAt: string): boolean {
  return Date.parse(createdAt) - Date.parse(date) >= DAY_OVER_MS
}

/** The dates from `first` up to yesterday that fall on weekday `day` (0 = Monday). */
export function pastDates(day: number, first: IsoDate, today: IsoDate): IsoDate[] {
  const dates: IsoDate[] = []
  for (let date = addDays(first, (day - dayOfWeek(first) + 7) % 7); date < today; date = addDays(date, 7)) dates.push(date)
  return dates
}

/** A date's split: its own plan if it has one, otherwise the repeating week. */
export function splitForDate(date: IsoDate, datePlans: DatePlans, weeklyPlan: WeeklyPlan): SplitType {
  return datePlans[date] ?? weeklyPlan[dayOfWeek(date)]
}

/** An id for each workout of a week that can have the same one twice, so they can be told apart while they're dragged. */
export function workoutIds(splits: SplitType[]): string[] {
  return splits.map((split, i) => `${split} ${splits.slice(0, i).filter((other) => other === split).length + 1}`)
}
