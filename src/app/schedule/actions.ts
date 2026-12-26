'use server'

import { revalidatePath } from 'next/cache'
import { dayOfWeek, isIsoDate } from '@/lib/date'
import { isSplitType } from '@/lib/splits'
import { PLANNING_WEEKS, pastDates, planningWindow } from '@/lib/schedule'
import { planStart } from '@/lib/streak'
import { dbFail, fail, ok } from '@/lib/data/action-result'
import { getSession, getToday } from '@/lib/data/session'
import { getWeeklyPlan } from '@/lib/data/plans'
import { getWorkoutHistory } from '@/lib/data/workouts'
import type { ActionResult, DatePlans, SplitType, WeeklyPlan } from '@/lib/types'

function revalidateSchedule() {
  revalidatePath('/schedule')
  revalidatePath('/dashboard')
  revalidatePath('/tracker')
}

/**
 * Plans dates from today on, within the planning window. Each of them keeps its plan when the repeating week changes, so
 * that a week put in another order never ends up with a workout twice. When they all get what the repeating week says,
 * they follow it again.
 */
export async function saveScheduleDays(plans: DatePlans): Promise<ActionResult> {
  if (typeof plans !== 'object' || plans === null) return fail('Invalid plan.')
  const days = Object.entries(plans)
  const { first, last } = planningWindow(await getToday())
  if (!days.every(([date]) => isIsoDate(date) && date >= first && date <= last)) {
    return fail(`You can only plan from today up to ${PLANNING_WEEKS} weeks ahead.`)
  }
  if (days.length === 0 || !days.every(([, split]) => isSplitType(split))) return fail('Unknown workout type.')

  const [{ user, supabase }, week] = await Promise.all([getSession(), getWeeklyPlan()])
  const { data: logs, error } = await supabase
    .from('workout_logs')
    .upsert(
      days.map(([date, split]) => ({ user_id: user.id, date, split })),
      { onConflict: 'user_id,date' }
    )
    .select('id, workout_sets(count), workout_notes(count)')
  if (error) return dbFail('saveScheduleDays', error, 'Could not save the schedule. Please try again.')

  if (days.every(([date, split]) => split === week[dayOfWeek(date)])) {
    // A day with sets or notes keeps its row, because they belong to it.
    const unused = logs.filter((log) => !log.workout_sets[0]?.count && !log.workout_notes[0]?.count).map((log) => log.id)
    const { error: resetError } = await supabase.from('workout_logs').delete().in('id', unused)
    if (resetError) return dbFail('saveScheduleDays', resetError, 'Could not save the schedule. Please try again.')
  }

  revalidateSchedule()
  return ok()
}

/**
 * Writes down what the weekdays in `days` were on the dates already behind us, before `week` changes: the streak and the
 * missed workouts look at the plan of each date, so a new week would otherwise rewrite them. Answers with any error.
 */
async function keepPastDays(week: WeeklyPlan, days: number[]) {
  const [{ user, supabase }, today, history] = await Promise.all([getSession(), getToday(), getWorkoutHistory()])
  const first = planStart(history)
  if (!first) return null
  const past = days.flatMap((day) =>
    pastDates(day, first, today).map((date) => ({ user_id: user.id, date, split: week[day] }))
  )
  if (past.length === 0) return null

  // Dates that have a plan of their own keep it.
  const { error } = await supabase
    .from('workout_logs')
    .upsert(past, { onConflict: 'user_id,date', ignoreDuplicates: true })
  return error
}

/** Sets the splits weekdays use from today on, whenever a date has no plan of its own. */
async function changeWeek(changes: { day: number; split: SplitType }[]): Promise<ActionResult> {
  const [{ user, supabase }, week] = await Promise.all([getSession(), getWeeklyPlan()])
  const changedDays = changes.filter(({ day, split }) => split !== week[day]).map(({ day }) => day)
  const pastError = changedDays.length === 0 ? null : await keepPastDays(week, changedDays)
  if (pastError) return dbFail('changeWeek', pastError, 'Could not save the weekly plan. Please try again.')
  const { error } = await supabase.from('weekly_plans').upsert(
    changes.map(({ day, split }) => ({ user_id: user.id, day_of_week: day, split })),
    { onConflict: 'user_id,day_of_week' }
  )
  if (error) return dbFail('changeWeek', error, 'Could not save the weekly plan. Please try again.')

  revalidateSchedule()
  // The menu of splits marks the one the week follows.
  revalidatePath('/plan', 'layout')
  return ok()
}

/** Sets the split a weekday uses from today on. */
export async function saveWeeklyDefault(day: number, split: SplitType): Promise<ActionResult> {
  if (!Number.isInteger(day) || day < 0 || day > 6) return fail('Invalid weekday.')
  if (!isSplitType(split)) return fail('Unknown workout type.')
  return changeWeek([{ day, split }])
}

/** Replaces the whole repeating week from today on: with a ready-made split, or with its workouts moved to other days. */
export async function saveWeek(week: WeeklyPlan): Promise<ActionResult> {
  if (!Array.isArray(week) || week.length !== 7 || !week.every(isSplitType)) return fail('Invalid week.')
  return changeWeek(week.map((split, day) => ({ day, split })))
}
