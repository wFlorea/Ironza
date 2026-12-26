// The ready-made splits in the menu under Plan. Picking one fills the repeating week with its workouts, and each workout
// uses its routine as always. (In the code, a "split" alone is one day's workout type, see splits.ts.)
import { REST_DAY, getSplitOption } from './splits'
import type { MuscleGroup, SplitType, WeekSplit, WeeklyPlan } from './types'

export const isEmptyWeek = (week: WeeklyPlan) => week.every((split) => split === REST_DAY)

export const trainingDays = (week: WeeklyPlan) => week.filter((split) => split !== REST_DAY).length

/** Best first; of those with as many stars, the one that takes the fewest days. */
export const WEEK_SPLITS: WeekSplit[] = (
  [
    {
      id: 'pplul',
      name: 'PPLUL',
      summary: 'Push, pull, legs, upper, lower',
      stars: 5,
      week: ['Push', 'Pull', 'Legs', REST_DAY, 'Upper', 'Lower', REST_DAY],
      about:
        'Push day trains the muscles that push weight away from you, pull day the ones that pull it in, and then come legs. After a day off, an upper body day and a lower body day train all of them again.',
      bestIf: 'you’ve been training for a while and can go 5 days a week',
      pros: ['Every muscle at least twice a week', 'Two days off', 'Five different workouts, so it doesn’t get boring'],
      cons: ['Five days a week is a lot when you’re just starting'],
    },
    {
      id: 'pplppl',
      name: 'PPLPPL',
      summary: 'Push, pull, legs, then all three again',
      stars: 4,
      week: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', REST_DAY],
      about:
        'Push day trains the muscles that push weight away from you, pull day the ones that pull it in, and then come legs. You go through all three twice a week.',
      bestIf: 'you like being in the gym almost every day and you recover well',
      pros: ['Every muscle at least twice a week, with time for lots of sets', 'The same three workouts, so it’s easy to remember'],
      cons: ['Only one day off', 'Miss a day and those muscles get one workout less that week'],
    },
    {
      id: 'upper-lower',
      name: 'Upper/Lower',
      summary: 'Upper body one day, lower body the next',
      stars: 4,
      week: ['Upper', 'Lower', REST_DAY, 'Upper', 'Lower', REST_DAY, REST_DAY],
      about: 'One day trains your chest, back, shoulders and arms, the next your legs and abs. After a day off you do both again.',
      bestIf: 'you can train 4 days a week, even if you haven’t been lifting for long',
      pros: ['Every muscle twice a week in only four workouts', 'Three days off'],
      cons: ['Upper body days can run long, because they cover a lot of muscles'],
    },
    {
      id: 'full-body',
      name: 'Full Body',
      summary: 'Your whole body in every workout',
      stars: 4,
      forBeginners: true,
      week: ['Full Body', REST_DAY, 'Full Body', REST_DAY, 'Full Body', REST_DAY, REST_DAY],
      about:
        'Every workout trains your whole body with a few big exercises, like squats, presses and rows. You always have a day off in between.',
      bestIf: 'you’re new to the gym, or can only go 3 days a week',
      pros: ['You do every exercise often, so you get good at it sooner', 'Miss a day and you’ve still trained everything that week'],
      cons: ['Only a few sets for each muscle in a workout'],
    },
    {
      id: 'arnold',
      name: 'Arnold Split',
      summary: 'Chest and back, shoulders and arms, legs, then all three again',
      stars: 3,
      week: ['Chest & Back', 'Shoulders & Arms', 'Legs', 'Chest & Back', 'Shoulders & Arms', 'Legs', REST_DAY],
      about:
        'An old-school bodybuilding split. Chest and back share a day, shoulders and arms get one of their own, and then come legs. You go through all three twice a week.',
      bestIf: 'you’ve trained for years and want bigger shoulders and arms',
      pros: ['Every muscle twice a week', 'Shoulders and arms get a day to themselves'],
      cons: ['Six long workouts and only one day off', 'Shoulders and arms are still tired from chest and back the day before'],
    },
    {
      id: 'bro',
      name: 'Bro Split',
      summary: 'One muscle group a day',
      stars: 2,
      week: ['Chest', 'Back', 'Shoulders', 'Legs', 'Arms', REST_DAY, REST_DAY],
      about:
        'Every workout is for one muscle group: chest, back, shoulders, legs, then arms. You train it with lots of sets, and then it has about a week to recover.',
      bestIf: 'you like to spend a whole workout on one muscle group',
      pros: ['Simple, with lots of exercises for each muscle group', 'Weekends off'],
      cons: ['Most muscles are trained only once a week, and twice usually works better', 'Miss a day and that muscle waits until next week'],
    },
  ] satisfies WeekSplit[] as WeekSplit[]
).sort((a, b) => b.stars - a.stars || trainingDays(a.week) - trainingDays(b.week))

export function getWeekSplit(id: string): WeekSplit | undefined {
  return WEEK_SPLITS.find((split) => split.id === id)
}

const workoutsOf = (week: SplitType[]) => [...week].sort().join()

/** The ready-made split a week follows: the one with the same workouts, on whichever days they've been moved to. */
export function findWeekSplit(week: WeeklyPlan): WeekSplit | undefined {
  return WEEK_SPLITS.find((split) => workoutsOf(split.week) === workoutsOf(week))
}

/**
 * The muscles a week is shown for, top to bottom. The leg muscles are always trained together, so they share a row, and
 * abs aren't in it because they fit on any day.
 */
const MUSCLE_ROWS: { label: string; groups: MuscleGroup[] }[] = [
  { label: 'Chest', groups: ['chest'] },
  { label: 'Back', groups: ['back'] },
  { label: 'Shoulders', groups: ['shoulders'] },
  { label: 'Biceps', groups: ['biceps'] },
  { label: 'Triceps', groups: ['triceps'] },
  { label: 'Legs', groups: ['quads', 'hamstrings', 'glutes', 'calves'] },
]

/** On which weekdays (Monday first) each muscle is trained, and how many times that makes. */
export function musclesInWeek(week: WeeklyPlan): { label: string; days: boolean[]; times: number }[] {
  return MUSCLE_ROWS.map(({ label, groups }) => {
    const days = week.map((split) => getSplitOption(split).targetMuscleGroups.some((group) => groups.includes(group)))
    return { label, days, times: days.filter(Boolean).length }
  })
}
