// Shared types. Constants and helpers live next to their feature:
// splits.ts, exercises-data.ts, routines.ts, date.ts, streak.ts.

/** A calendar date in `YYYY-MM-DD` form. */
export type IsoDate = string

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'cardio'

export interface Exercise {
  id: string
  name: string
  muscle_group: MuscleGroup
  /** How it's done; empty when someone left it out of their own exercise. */
  description: string
  /** The name of its files in `public/videos` (an .mp4 and a .webp); only some of the app's own exercises have a video. */
  video?: string
}

/** An exercise that someone added: one of the user's own, or one that was accepted for everyone (see custom-exercises.ts). */
export interface CustomExercise extends Exercise {
  /** In everyone's list, after someone suggested it. Nobody can change it. */
  shared: boolean
  /** One of the user's own that they suggested for everyone: not checked yet, or turned down. */
  suggestion: 'waiting' | 'declined' | null
  /** Out of the user's list; past workouts still show it. */
  deleted: boolean
}

/** What the user fills in for an exercise of their own. */
export type ExerciseDetails = Pick<Exercise, 'name' | 'muscle_group' | 'description'>

/** An exercise someone suggested for everyone, waiting to be checked. */
export interface ExerciseSuggestion extends Exercise {
  suggestedAt: string
}

/** Split ids, as stored in the database. */
export type SplitType =
  | 'Push'
  | 'Pull'
  | 'Legs'
  | 'Upper'
  | 'Lower'
  | 'Arms'
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Chest & Back'
  | 'Shoulders & Arms'
  | 'Cardio & Core'
  | 'Full Body'
  | 'Rest Day'

export type WorkoutSplit = Exclude<SplitType, 'Rest Day'>

export interface SplitOption {
  id: SplitType
  name: string
  /** Its picture in `public/muscles/`, with the muscles it trains most in gold and the ones that help in a darker gold.
   *  A rest day has none. */
  picture: string | null
  description: string
  /** Most relevant first; the exercise pickers recommend exercises in this order. */
  targetMuscleGroups: MuscleGroup[]
}

/** One exercise of a routine and how many sets to do. */
export interface RoutineItem {
  exerciseId: string
  sets: number
}

/** An exercise as planned in a routine. */
export interface PlannedExercise extends Exercise {
  sets: number
}

/** The user's routine per split; splits without an entry use the default routine. */
export type RoutineTemplates = Partial<Record<WorkoutSplit, RoutineItem[]>>

export interface UserSettings {
  /** Order of the routines in Plan; splits missing from it follow in the default order. */
  splitOrder: WorkoutSplit[]
  /** Exercises pinned on the Progress page. */
  trackedExerciseIds: string[]
  nutritionGoals: NutritionGoals
  body: BodyStats
  /** The weight the user is aiming for, in kg. */
  goalWeight: number | null
  /** When the user wants to reach it by; may have passed. */
  goalDate: IsoDate | null
  weightPlan: WeightPlan
  planPace: PlanPace
  restTimer: RestTimerSettings
  weightUnit: WeightUnit
  /** Whether the user has agreed that we keep their body details. */
  healthConsent: boolean
}

/** A ready-made profile picture; its file in `public/profile-pictures/` is named after the id. */
export interface ProfilePicture {
  id: string
  name: string
}

/** How weights are shown and typed; they're always kept in kg. */
export type WeightUnit = 'kg' | 'lb'

/** How long the rest timer runs, in seconds. */
export type RestSeconds = 60 | 90 | 120 | 180

/** The countdown that starts when a set is ticked off. */
export interface RestTimerSettings {
  on: boolean
  seconds: RestSeconds
}

/** What the user's weight should do: cut (eat under maintenance), maintain, or bulk (eat over it). */
export type WeightPlan = 'cut' | 'maintain' | 'bulk'

/** How far a cut or bulk moves the daily calories from maintenance, in %. */
export type PlanPace = 5 | 10 | 15 | 20

/** What the user entered about their body; null = not entered. */
export interface BodyStats {
  /** kg */
  weight: number | null
  /** cm */
  height: number | null
  age: number | null
  sex: Sex | null
  /** % */
  bodyFat: number | null
  activity: ActivityLevel | null
}

/** A weekly weigh-in. */
export interface WeightEntry {
  /** The Monday of the week. */
  week: IsoDate
  /** kg */
  weight: number
}

export type Sex = 'male' | 'female'

/** How much the user moves in a week, from least to most. */
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very' | 'extra'

/** Splits planned for specific dates (overrides of the weekly plan). */
export type DatePlans = Record<IsoDate, SplitType>

/** Split for each weekday, index 0 = Monday … 6 = Sunday. */
export type WeeklyPlan = SplitType[]

/** A ready-made week from the menu under Plan, like PPLUL. */
export interface WeekSplit {
  /** Used in the address of its page. */
  id: string
  name: string
  /** The workouts it's made of, in a few words. */
  summary: string
  /** How much we'd recommend it to people who already train, out of 5: our own opinion, not votes. */
  stars: 1 | 2 | 3 | 4 | 5
  /** The one to start with for people who are new to the gym. */
  forBeginners?: true
  week: WeeklyPlan
  about: string
  /** Who it suits: the rest of a sentence that starts with "Best if". */
  bestIf: string
  pros: string[]
  cons: string[]
}

export interface WorkoutSet {
  id: string
  exercise_id: string
  exercise_name: string
  set_number: number
  actual_reps: number
  actual_weight: number
  is_completed: boolean
}

export type SetValues = Pick<WorkoutSet, 'actual_reps' | 'actual_weight'>

/** A change to a set. */
export type SetPatch = Partial<Pick<WorkoutSet, 'actual_reps' | 'actual_weight' | 'is_completed'>>

export interface WorkoutDay {
  id: string
  date: IsoDate
  split: SplitType
  finished_at: string | null
  sets: WorkoutSet[]
}

/** A note from an earlier workout. */
export interface PreviousNote {
  note: string
  date: IsoDate
}

/** Journal notes by exercise id; the one about the whole workout is under `WHOLE_WORKOUT` (see notes.ts). */
export interface WorkoutNotes {
  /** Written in this workout. */
  current: Record<string, string>
  /** The latest one from before it. */
  previous: Record<string, PreviousNote>
}

/** A workout as it's typed in or corrected after its day. */
export interface WorkoutDraft {
  split: SplitType
  sets: WorkoutSet[]
  /** By exercise id, like the ones in `WorkoutNotes`. */
  notes: Record<string, string>
}

/** A workout from a day that's over. */
export type PastWorkout = WorkoutDraft & Pick<WorkoutDay, 'id' | 'date'>

/** What changed in a workout from a day that's over. */
export interface WorkoutEdits {
  split: SplitType
  /** The new sets and the changed ones. */
  sets: WorkoutSet[]
  deletedSetIds: string[]
  /** The notes that changed, by exercise id; an empty one is removed. */
  notes: Record<string, string>
}

/** One day of history, as needed by streaks and stats. */
export interface DaySummary {
  date: IsoDate
  split: SplitType
  totalSets: number
  completedSets: number
  totalExercises: number
  /** Exercises whose sets are all ticked off. */
  completedExercises: number
  finished: boolean
  /** Whether it was only written down after the day was over (see `isAddedLater`). */
  addedLater: boolean
}

/** An exercise the user has completed at least one set of. */
export interface ExerciseHistory {
  exerciseId: string
  name: string
  bestWeight: number
  lastDate: IsoDate
}

/** How many sets a muscle group got over a stretch of days. */
export interface MuscleGroupSets {
  group: MuscleGroup
  sets: number
}

/** Heaviest completed set of an exercise in one workout. */
export interface WorkoutBest {
  date: IsoDate
  maxWeight: number
  /** The highest estimated one-rep max of the workout's sets; null when no set had one (see `estimateOneRepMax`). */
  oneRepMax: number | null
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack'

/** Calories (kcal) and macros (grams) of a food, a meal or a whole day. */
export interface Nutrition {
  calories: number
  protein: number
  carbs: number
  fat: number
}

/** A food and what's in it, as it goes into the log. */
export interface FoodItem extends Nutrition {
  name: string
  /** How much was eaten, for foods picked from the food database; null for foods typed in by hand. */
  grams: number | null
}

/** A food from the food database (the built-in common foods or Open Food Facts), with its nutrition per 100 g. */
export interface CatalogFood {
  id: string
  name: string
  brand?: string
  per100g: Nutrition
  /** For foods people count, like eggs: what one weighs. */
  pieces?: FoodPieces
}

/** A size of a countable food; the label is empty when there is only one. */
export interface PieceSize {
  label: string
  grams: number
}

/** How a food is counted, and what one weighs in each of its sizes, smallest first. */
export interface FoodPieces {
  unit: 'piece' | 'slice' | 'egg' | 'stalk' | 'clove'
  sizes: PieceSize[]
}

/** A packaged food someone sends in when its barcode isn't found: nutrition per 100 g and the paths of its two photos. */
export interface NewProduct {
  barcode: string
  name: string
  per100g: Nutrition
  frontPhoto: string
  labelPhoto: string
}

/** A sent-in product on the review page, with short-lived links to its photos. */
export interface ProductSubmission {
  id: string
  barcode: string
  name: string
  per100g: Nutrition
  frontPhotoUrl: string | null
  labelPhotoUrl: string | null
  submittedAt: string
}

/** What a barcode turned up: a food to log, a product without full nutrition details, or nothing. */
export type BarcodeLookup =
  | { status: 'found'; food: CatalogFood }
  | { status: 'incomplete'; name: string }
  | { status: 'unknown' }

/** What the photo scan thinks a food is, with its nutrition per 100 g. */
export interface FoodGuess {
  name: string
  per100g: Nutrition
  /** Whether the nutrition is the AI's guess too, because the food isn't one of the built-in common foods. */
  estimated: boolean
}

/** A food the photo scan found: its best guess and how much of it there is. */
export interface ScannedFood extends FoodGuess {
  grams: number
  /** What else it could be, when a photo can't tell them apart, like two creamy sauces. */
  alternatives: FoodGuess[]
}

/** Whether the user can scan meal photos (Pro only), and whether they've agreed that those go to an AI service. */
export interface PhotoScanAccess {
  available: boolean
  consent: boolean
}

/** Someone with the Pro plan, on the admin page. */
export interface ProMember {
  userId: string
  email: string
  /** When they got it. */
  since: string
}

/** One food in the food log. */
export interface FoodEntry extends FoodItem {
  id: string
  date: IsoDate
  meal: Meal
}

/** Foods saved together under a name, to log again in one tap. */
export interface SavedMeal {
  id: string
  name: string
  foods: FoodItem[]
}

/** Daily targets; null where the user hasn't set one. */
export type NutritionGoals = Record<keyof Nutrition, number | null>

/**
 * Result of a server action called from a client component. `temporary`: the database couldn't be reached or was too
 * busy, so the same call can work later.
 */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; temporary?: true }
