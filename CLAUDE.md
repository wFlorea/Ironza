# Ironza

Fitness PWA: a workout schedule, ready-made splits for the week, a routine per workout type (split), a set-by-set workout tracker
with a rest timer, streaks, gym history, a food log with barcode scanning and calorie and macro goals, and body stats (BMI, body fat, sex, activity level)
with a goal weight (and a date to reach it by, which sets the pace) and weekly weigh-ins; the body stats set the daily calorie and macro goals (Mifflin–St Jeor BMR × activity level), and a weigh-in updates them unless they were typed by hand (read `hasOwnGoals()` before changing the formula).
Settings: rest timer on/off and length, kg or lb (weights are always stored in kg), a Monday weigh-in push reminder, data export, removing body data, account deletion.
Pro plan (given out by hand, no payments): scanning a photo of a meal with Claude.

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (via @tailwindcss/postcss, no tailwind.config); theme tokens live in `@theme` in `src/app/globals.css`
- Supabase (auth + DB) via @supabase/ssr — clients in `src/utils/supabase/` (client.ts, server.ts, auth-user.ts;
  admin.ts = service-role client, server-only, for the crons and account deletion;
  fetch-for.ts = passes the visitor's IP address on to Supabase Auth, whose limits are per address)
- Push reminders via web-push; `public/sw.js` = service worker; `public/icon.svg` = source drawing of the app icon (the PNGs and `favicon.ico` are rendered from it); `public/muscles/` = the muscle pictures, one per workout type and per muscle group, rendered from a 3D figure (the scripts for it aren't in the repo; the Terms page credits its source); `public/videos/` = the exercise videos, made with the same figure: an .mp4 without sound and a picture (.webp) for each, named in `video` in `exercises-data.ts`; `public/profile-pictures/` = the ready-made profile pictures, our own 3D characters (their scripts aren't in the repo either); `src/app/api/cron/weight-reminder` runs on a Monday Vercel cron
- `src/app/api/cron/cleanup` runs on a daily Vercel cron and deletes old unused data (see `retention.ts`)
- Hosted on Vercel; `regions` in `vercel.json` keeps the server in Frankfurt, next to the Supabase database (Vercel's default, Washington, made every page switch slow)
- Tests: vitest (`*.test.ts` next to the code)
- Icons: lucide-react
- Package manager: **pnpm** (not npm/yarn)

## Structure
- `src/app/<route>/page.tsx` = server component; `*Client.tsx` = interactive UI; `actions.ts` = server actions
- Routes: dashboard, schedule, plan, plan/splits (menu of ready-made weeks), tracker, workouts/[date] (the workout of a day that's over), food, exercises, progress, profile, settings, password, login, welcome, busy (shown when a session can't be checked), privacy, terms, licences,
  auth/confirm (email links), admin/products, admin/exercises, admin/pro, api/account/export, api/food/scan, api/food/entries, api/tracker, api/cron/weight-reminder, api/cron/cleanup
- `src/lib/attempt.ts` = client components call server actions as `attempt(action())`, so a call that breaks off (no signal) comes back as an error to show; without it the error page replaces the page and what was typed.
  Forms with `useActionState` use `keepingForm(action)` from `src/app/login/keeping-form.ts` instead
- `src/app/tracker/outbox.ts` = queues set and note changes in localStorage so the tracker works offline or while the database is down; `hooks.ts` = set saving;
  `rest-timer.ts` = the rest countdown, which goes on outside the tracker (`src/components/RestTimerBar.tsx` shows it on every page);
  `server.ts` = the tracker's server calls: import these, not `actions.ts`, in tracker components; they switch to the `api/tracker` route when the page is older than the server
- `src/app/tracker/NoteBox.tsx` = journal notes; saved through the outbox, like sets
- `src/app/exercises/actions.ts` = the exercises people add themselves (`custom_exercises`), which only they see; `src/lib/custom-exercises.ts` = their limits and checks; `src/components/ExerciseForm.tsx` = the form.
  They can suggest one for everyone: `src/app/admin/exercises` = the review page, which moves an accepted one to `shared_exercises` with the same id, so routines and workouts keep it.
  Routines, sets, notes and pins hold ids of all three kinds: look one up with `getExercise(id, custom)`, where `custom` comes from `getCustomExercises()` (the user's own and the accepted ones), or with `findExercise(id)` in a server action.
  Deleting one only sets `deleted_at`, because past workouts still show it: leave those out of lists to pick from (`isOwn()`)
- `src/app/workouts/[date]/` = `WorkoutDayClient.tsx` shows a past workout or offers to add one; `WorkoutEditor.tsx` changes a draft with the tracker's
  `ExerciseCard`, and saves only what changed in one go (`src/lib/past-workouts.ts`), not through the outbox. A day written down after it was over (`addedLater`)
  never makes the days around it count as missed
- `src/app/food/BarcodeScan.tsx` = barcode screen; `scanner.ts` = camera + barcode-detector (the phone's own reader, or ZXing WebAssembly loaded from jsDelivr);
  `AddProductForm.tsx` + `photos.ts` = sends in a product whose barcode wasn't found (photos go straight from the browser to the private `product-photos` bucket; Open Food Facts data never goes into our own list, because its licence would then cover the list too)
- `src/app/food/MealScan.tsx` = meal photo screens (Pro): consent, photo and note, correcting the found foods; posts to `api/food/scan`
  (a route, so a slow scan doesn't hold up server actions) and saves through `api/food/entries` (also a route, so it still works on a page left open during an update); `src/lib/data/meal-scan.ts` = the call to Claude, with the models in `SCAN_MODEL` and `STRONG_MODEL` (meals with a typed total weight, `MAX_STRONG_SCANS_PER_MONTH` per person, counted by `use_strong_model()`);
  `src/lib/meal-scan.ts` = limits, prompt and checking the answer. Photos are never stored; `start_meal_scan()` in the database counts scans
- `scan-test/` = scores the photo scan on 41 weighed meals (see its README); costs real money, so it only runs from the `scan-test` label on a pull request
- `src/app/admin/pro` = gives or removes Pro (`pro_members`, which users can only read); `src/lib/data/pro.ts` = `hasPro()`
- `src/app/admin/products` = review page for sent-in products, only for the `ADMIN_EMAIL` account; approved ones land in `shared_products` and are found by every user's scan
- `src/lib/types.ts` = shared types; feature constants and helpers sit next to it:
  `splits.ts` (the workout types; a new one also needs a picture in `public/muscles/` and the checks on `split` in the database), `week-splits.ts` (the ready-made weeks under Plan, like PPLUL, with their texts and stars), `routines.ts`, `exercises-data.ts` (static exercise list), `date.ts`, `schedule.ts`, `streak.ts`, `sets.ts` (set limits and checks, rest timer options, 1RM), `past-workouts.ts` (which days can be corrected, what changed in a workout), `format.ts`, `site.ts` (the live URL), `navigation.ts` (which tab a page belongs to, which way it animates in),
  `units.ts` (kg/lb conversion), `notes.ts` (journal: note limit, picking the note from last time), `push.ts` (push endpoints, reminder timing),
  `nutrition.ts` (meals, macros, calorie maths, macro split from calories, weight plans and paces, the pace a goal date asks for), `body.ts` (BMI, body stat limits, sex, activity levels, BMR and daily calories), `foods-data.ts` (built-in common foods per 100 g, from USDA FoodData Central, plus `homemade()` ones worked out from a recipe), `food-pieces.ts` (what one piece of the countable foods weighs, egg sizes), `barcode.ts` (barcode validation), `products.ts` (sent-in product validation), `profile-pictures.ts` (the ready-made profile pictures and which one someone has; the pick is kept in the auth `user_metadata`), `legal.ts` (operator details, policy dates and version, the body-data consent key), `licences.ts` (the open-source software sent to the browser, with its licence texts; its test says when to update it), `retention.ts` (how long unused data is kept)
- `src/lib/data/` = server-only data access (session, plans, workouts, food, settings, weight, progress, notes, `open-food-facts.ts` product search and barcode lookup, `products.ts` products added through the app, `consent.ts` body-data consent, kept in the auth `user_metadata`, `all-rows.ts` queries that can pass Supabase's 1,000 rows per answer)
  and `ActionResult` helpers for server actions
- `src/components/ui/` = shared UI (Page, Card, Alert, Modal, SubmitButton, Switch, MenuLink, LineChart, Meter, Stars, button/input styles, Logo = the app icon shown next to the name, MusclePicture = the figure with the muscles trained most in gold and the ones that help in a darker gold, ProfilePicture = a profile picture in a circle, PlateMark = faint plate decoration);
  `WeightForm.tsx` = weigh-in form; `LegalPage.tsx` = layout of the Privacy, Terms and Licences pages and the links to them; `HealthConsent.tsx` = body-data consent box;
  `ExerciseBrowser.tsx` = searchable exercise list; `ExerciseVideo.tsx` = the picture that opens an exercise's video, in the library; `SplitGrid.tsx` = the workout types to pick from; `DayRow.tsx` = the days of a week, whose workouts can be dragged to other days (Schedule and the page of a split; while the week follows a ready-made split, its workouts can only be moved, unless someone asks to pick them); `BottomNav.tsx` = bottom navigation (mobile-first); `PageSwitch.tsx` = fades each page into the next (no `loading.tsx` on purpose: the old page stays until the new one is ready); `NewDay.tsx` = loads the open page again when a new day starts;
  `GoalsSheet.tsx` = goals sheet, which asks for missing body details first; `GoalsForm.tsx` = the goals in it, with `PlanSlider.tsx` (cut/maintain/bulk) and `PaceDial.tsx` (circle slider for the pace)
- `src/proxy.ts` = refreshes the Supabase session and protects routes (Next 16 replacement for middleware); keeps the session and answers "try again" while Supabase is busy or out of reach
- `supabase/templates/` = the emails Supabase Auth sends; `build.mjs` writes the HTML, which is pasted into Supabase by hand
- `supabase-schema.sql` = current DB schema; `supabase/migrations/` = changes to apply (update both when tables change). The limits at its end cap how much one person can store: a new table that users write to needs them too

## Commands
- `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm test`

## Working rules
- Don't read `node_modules/`, `.next/`, `pnpm-lock.yaml`, and never read `.env.local`.
- Read only the files relevant to the task; don't explore the whole project.
- Follow the existing page.tsx → *Client.tsx → actions.ts pattern when adding features.
- Reuse the types from `src/lib/types.ts` instead of redefining them.
- Server actions return `ActionResult` and validate their input; dates are `YYYY-MM-DD` strings, and "today" comes from `getToday()`.
- Mobile-first design; keep the existing visual style and use the theme tokens (`bg-surface`, `text-muted`, `text-primary`…) instead of hex colours. The colours are 60% dusty purple (the page), 30% charcoal (cards, bars, inputs) and 10% gold (buttons and highlights). Text on gold is `text-on-primary`, never white; `text-muted`, `text-primary`, `text-error` and `text-success` switch to lighter shades directly on the purple page (see `body` in `globals.css`); inputs get `border-control`, so the contrast stays readable.
- The UI is in English.
- Weights are kept in kg; show and read them in the user's unit with `formatWeight`/`weightText`/`toKg` (`settings.weightUnit`).
- After changes: run `pnpm lint` and `pnpm test` (and `pnpm build` for big changes).
- Versions: each release bumps `version` in `package.json` (features → `1.1.0`, fixes only → `1.1.1`) and gets an
  entry in `CHANGELOG.md`; the release commit is tagged `v1.1` / `v1.1.1`. The version shows on the Profile page (`src/lib/version.ts`).
- Keep answers short: show what changed, don't rewrite whole files without need.
