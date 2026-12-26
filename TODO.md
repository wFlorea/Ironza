# TODO

What's next for Ironza, most important first. Tick items off as they land; shipped work goes in `CHANGELOG.md`.

## When I get home

Everything left that only I can do or decide, written 2026-11-09. Some of these also appear in the older lists below.

**1. Launch the new version, in this order**

- [x] Remove the extra permissions on the two new tables, `shared_products` and `product_submissions` (done on the live
      database 2026-11-09)
- [x] Vercel → Settings → Environment Variables: add `ADMIN_EMAIL` with the email of my own account (needed to review
      products). Add it to `.env.local` too if I want to review while running it on my computer.
- [x] Release it as v1.6 (2026-11-11). `public/muscle-map.svg` stays out unless I say otherwise.
- [ ] Decide what to build next (I said "something different"; idea 2026-11-17: social profiles, friends and a feed,
      under Planned features)
- [ ] After it's live, test on the phone while signed in (Claude can't sign in, so these are untested):
  - [ ] Tracker: log a set
  - [ ] Food: add a food, scan a barcode
  - [x] Send in an unknown product, then approve it at `/admin/products` (2026-12-24)
  - [x] Save a workout note and a goal date (2026-12-24)
  - [ ] Settings: remove body data, and open the delete-account dialog
  - [x] Sign out (2026-12-26)
  - [ ] Do I like the new colours and icon (2026-12-12: dusty purple, charcoal, gold)?

**2. Before real people use it**

- [ ] Have a lawyer read the Privacy and Terms pages
- [x] Replace the Gemini-generated app icons (2026-11-12: the Ironza "Iron Bar" icon; gold on charcoal since 2026-12-12;
      source drawing in `public/icon.svg`)

**3. Supabase settings (Auth section of the dashboard)**

- [ ] URL Configuration: add `https://gym.florea.lol/**` and `http://localhost:3000/**` to the redirect URLs
- [ ] Email Templates → Reset Password: link to
      `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/password`
- [x] Sign In / Providers → Email: turn on **Secure password change** (it's on, checked 2026-12-26)
- [ ] Then try Settings → Change password, and the forgot-password link
- [x] Rate Limits: turn on **Enable IP address forwarding** (2026-12-26)
- [x] New API keys on Vercel, before Supabase stops the old ones in early 2027 (2026-12-26)
- [ ] The same keys in `.env.local`, to keep running it on my computer: the `sb_publishable_…` one in
      `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the `sb_secret_…` one in `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Optional, needs the Pro plan: leaked password protection
- [x] Remove the permissions logged-out visitors had on four older tables (`routine_templates`, `weekly_plans`,
      `workout_logs`, `workout_sets`) (done on the live database 2026-11-09)

**4. New name and domain: Ironza**

- [x] Pick a name: **Ironza** (2026-11-12). Screened: no app on either store, no close trademark in TMview.
- [ ] Buy `ironza.app` (`ironza.io` is free too, optional). Postponed 2026-12-24: the app stays on `gym.florea.lol`
      until `florea.lol` expires. The Android app needs the new domain, so the Play Store dates below move with it.
- [ ] Trademark (homework done 2026-11-12): file the word **IRONZA** at the EU office (EUIPO), which covers Romania
      too. Classes: 9 (the app), 42 (the web app as an online service), optionally 41 (fitness information).
      Online fees: €850 for one class, +€50 for the second, +€150 for each one after, so €900 for 9 + 42 and
      €1,050 with 41. Romania only (OSIM) would be 1,016 lei for one class + 254 lei per extra class.
  - Plan (2026-11-16): I'll set up an SRL anyway, for the Play Store and to earn money. An SRL counts for the grant:
    if it's registered in time to apply by 4 December, the SRL gets the grant first, then files the EU mark in its
    own name (about €225–350 instead of €900). If not, the SRL files later, maybe with the 2027 grant.
    (2026-12-23: the 4 December deadline has passed, so this now waits for the 2027 grant.)
    SRL basics (2026, to confirm with an accountant): 500 lei share capital + about 152 lei ONRC fee, about 3–5
    working days. The grant form also needs the company's tax number and a bank certificate.
  - Why an SRL helps with the Play Store: an app that earns money must show the developer's address, phone and
    email on its store page (EU "trader" rule), so the company's details go there instead of mine. A company
    account also skips the 12-testers-for-14-days test that new personal accounts need, but it needs a free
    D-U-N-S number, which can take up to 30 days.
  - EU grant (SME Fund 2026): pays back 75% of the fees, up to €700. Only for businesses; self-employed counts
    (a PFA with its certificate), a private person doesn't. It has run every year so far, so maybe again in 2027. Apply by **4 December 2026** (it closes earlier if the
    money runs out), wait for the yes, and only *then* file the trademark, within 1 month. With it: about €225 for
    two classes, €350 for three.
  - Close names: none for IRONZA. The old IRONZ fitness marks have all lapsed; IRONZON (EU, class 9) covers alarms
    and locks, not apps.
  - Optional: a trademark lawyer's check before filing
- [x] App name changed to Ironza everywhere in the code, with the new icon on the welcome, sign-in and Profile
      pages (v1.7, 2026-11-17). The web address is still `gym.florea.lol`.
- [ ] Mine, outside the code: rename the GitHub repo to `Ironza` (GitHub → the repo's Settings → Repository name;
      the old link keeps redirecting), the Vercel project name, the Supabase project name, and the sender name and
      text of the Supabase Auth emails (Authentication → Emails)
- [ ] Then Claude does the domain move in one go: `site.ts`, the legal pages, `OPERATOR.email`, Supabase redirect
      URLs and email sender, and a redirect from `gym.florea.lol`
- [ ] After the move, on the new domain: DMARC record, and Google Search Console (verify, submit `sitemap.xml`,
      request indexing for `/welcome`). The old `florea.lol` steps are on hold until then.

**5. Reminder test**

- [ ] Try the Monday reminder on Android Chrome, and on an iPhone with the app on the Home Screen

**6. Company (SRL), for the Play Store and earning money**

Looked up 2026-11-16 from accounting guides, not official texts: confirm with an accountant.

- Plan: one general company for all my apps, with a neutral name that isn't tied to one app; each app is its own
  brand. Start it about 2 months before going on the Play Store with paid features (the D-U-N-S number can take up
  to 30 days); the costs start the day it exists.
- Trademarks: one application per app name, all owned by the SRL (EU: €900 each for classes 9 + 42). Register only
  the names that matter or earn money. The grant pays back at most €700 per company per year, across all of them.
- Timeline (2026-11-16: aim for the Play Store in about February–March 2027):
  - [ ] November: buy `ironza.app`, then Claude does the move. Find an accountant and pick the company name.
  - [ ] Late November / December: set up the SRL and its bank account, then ask for the D-U-N-S number right away.
        If the SRL is ready before **4 December** (and the 2026 grant still has money), apply for the grant at once.
  - [ ] December–January: with the grant's yes, file IRONZA at EUIPO in the SRL's name within the month. Without
        it, wait for the 2027 round (the 2026 one opened on 2 February). Switch the legal pages to the company.
  - [ ] January: when the D-U-N-S number arrives, open a Play Console account as an organization ($25 once).
        Claude builds the Android app: a wrapper around the web app (Trusted Web Activity), which needs `ironza.app`.
  - [ ] February–March: store page, the Data safety and Health apps forms, then launch. Paid features inside the
        app go through Google Play's billing (Google keeps 15%).

- [ ] Find an accountant first: about 150–500 lei a month for a small SRL with few documents, about 100–170 lei
      with no activity. Ask for a written offer and what it includes (yearly accounts are often extra).
- [ ] Set up: check the name (e.g. "Ironza SRL") at ONRC, a registered office (home works with the owner's
      consent), 500 lei share capital, about 152 lei ONRC fee, 3–5 working days. Online with an electronic
      signature, or through a firm. Then a business bank account.
- Taxes:
  - Micro tax is 1% of revenue (up to €100,000 a year), but only with an employee or a paid administrator at the
    minimum wage, hired within 90 days. Without one it's 16% of profit, so nothing while there's no profit.
    Start without the employee.
  - Below the VAT threshold the SRL doesn't charge VAT, but it needs a special VAT code (art. 317) to work with
    Google, and pays 21% Romanian VAT on services bought abroad (Vercel, Supabase, the Play Store fee).
  - Taking money out: dividends, 16% tax in 2026, plus 10% health contribution (CASS) above 6 minimum wages a year.
- With no income: no tax, but the accountant still files the (zero) declarations and the yearly accounts (by the end
  of May). Missing them means fines and being marked "inactive". A pause of up to 3 years is possible (suspension at
  ONRC), but the yearly accounts are still due.
- No ANAF visits: everything goes online through ANAF's SPV, and the accountant files it.
- After it exists: the app's legal pages name the company as the operator (`OPERATOR` in `src/lib/legal.ts`).

## Next release: weekly weigh-in (v1.4)

The weigh-in, the Monday reminder and the bigger exercise library are built but not released. The live database
already has `weight_logs` and `push_subscriptions`.

- [x] Apply the new migrations to the live database, in order, before deploying (the app's code needs them):
      `20261030120000_push_time_zone.sql`, `20261030130000_rest_timer.sql`,
      `20261030140000_saved_meals_water.sql`, `20261030150000_weight_unit.sql`
- [x] Set the env vars on Vercel: `CRON_SECRET`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
      `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Supabase Auth → URL Configuration: add `https://gym.florea.lol/**` and `http://localhost:3000/**` to the
      redirect URLs (password reset links)
- [ ] Supabase Auth → Email Templates → Reset Password: link to
      `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/password`, so the link also works
      when the email opens in another browser than the app
- [ ] Try the reminder on a phone: Android Chrome, and an iPhone with the app added to the Home Screen
- [x] Bump `version` in `package.json` to `1.4.0` and add a `CHANGELOG.md` entry
- [x] README: add the weigh-in, the reminder and the new env vars; say 130+ exercises; drop the shipped items
      (BMR calculator, calorie recommendations) from Planned
- [x] CLAUDE.md: add `src/lib/data/weight.ts`, `src/lib/push.ts`, `src/utils/supabase/admin.ts`, `src/app/api/cron/`
      and `public/sw.js`; move barcode scanning to v1.5 and photo scanning to v1.6
- [x] Commit and tag `v1.4` (local; push once the env vars and Auth settings above are done)

## Email confirmation and password links

Released in v1.4.1: sign-up waits for the email confirmation (with a "send it again" link), and Settings → Change
password emails a link; the new-password page only takes a password within 30 minutes of opening one.

- [x] Custom SMTP: Resend with a verified `florea.lol` domain, in Supabase Auth → Emails → SMTP Settings
- [x] Supabase Auth → Sign In / Providers → Email: turn on **Confirm email**
- [x] Same place: turn on **Secure password change**
- [x] Confirm signup template → `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
- [ ] Reset password template → `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/password`
      (so the link also works when the email opens in another browser)
- [x] Try signing up with a new email
- [ ] Try Settings → Change password and the forgot-password link
- [ ] Add a DMARC record (`_dmarc` TXT `v=DMARC1; p=none;`) on `florea.lol`, so the emails stay out of spam

## Fixes

- [x] **Forgot password:** add a reset link on the login page (Supabase `resetPasswordForEmail`) and a page to set a
      new password
- [x] **Theme tokens:** replace the `zinc-*` colours with tokens in `PushReminder`, `BodyForm`, `PlanClient`,
      `loading.tsx`, `GymHistoryCalendar`, `WeightHistory` and the dashboard page
- [x] **Migration history:** check that `20261026170000_drop_legacy_columns.sql` is applied on the live database;
      it's missing from its migration list (done: the columns are gone, it just wasn't recorded)
- [ ] **Leaked passwords:** turn on leaked password protection in Supabase (Auth settings); needs the Pro plan (on Free now)
- [x] **Reminder time:** the reminder goes out at 07:00 UTC for everyone; send it in the morning of each user's own
      time zone (done for Hobby: each device's time zone is saved, and the Monday run skips devices where it's night
      or not Monday yet; a second Monday cron, around 15:00 UTC, would also reach the Americas)
- [ ] **Reminder after signing out:** a phone still gets the weekly reminder after you sign out there. Stop it then, and
      turn it back on at the next sign-in.

## Planned features

- [x] **Barcode scanning** (v1.5): scan a packaged food and look it up on Open Food Facts
- [x] **Shared products** (v1.6): when a barcode isn't found, people send the product with photos; approved ones work for
      everyone. Reviewing them needs `ADMIN_EMAIL` on Vercel (see the top list).
- [x] **Legal pages and consents** (v1.6): Privacy and Terms pages, sign-up consent with a minimum age of 16, consent for body
      details and "Remove my body data" in Settings. A lawyer should still read the pages (see the top list).
- [x] **Launch fixes** (v1.6): a weekly cleanup of old unused data (`api/cron/cleanup`, which needs the shared-products
      migration above), a lower limit on the calories a cut suggests, readable colours, keyboard use in dialogs, credits
      in the Terms.
- [x] **App icons:** replace the Gemini-generated ones (new icon, Android round icons and a notification badge;
      v1.7)
- [ ] **Social: profiles, friends and a feed** (idea 2026-11-17, not started): make Ironza a bit of a social
      platform, which the popular gym apps barely do.
  - **Find people:** search for someone in the app and send a friend request; they accept or decline.
  - **Privacy:** choose who sees each part of your profile: friends, everyone or no one. The parts: what and how much
    you eat, how much you train, how much you lift, your progress, and your body stats and weigh-ins.
  - **Friends' profiles:** see everything a friend allows: their meals, workouts, lifts and progress. Only exercises that
    everyone has show there, in the feed and in comparisons: Ironza's own and the suggested ones I accepted (v1.17).
    The others people add stay private, so a made-up "Mayonnaise" never shows up.
  - **Feed:** posts from your friends, including photos of yourself (progress pictures), and maybe automatic posts
    for a finished workout or a new personal best, if you turn them on.
  - To decide before building:
    - A username for everyone (today there's only a name), and whether you can turn off being found in search
    - What a new account shows by default (safest: "no one" until you change it)
    - Blocking and reporting people and posts, and who looks at reported photos
    - Photo storage on Supabase: size limits and what it costs as people post more
    - Privacy and Terms pages: food, body and photos count as health data, so sharing them needs its own clear
      consent; the lawyer should read this part too
  - Probably in two steps: profiles, friends and privacy first; the feed and photos after.
- [x] **Profile pictures** (v1.18): 16 ready-made ones instead of the first letter of the name.
  - [ ] Maybe later: upload your own photo. It needs photo storage and, once friends can see it, a way to report one. It fits
        best with the friends feature above.
- [x] **Journal** (v1.8): write down thoughts and reminders, e.g. what
      went wrong when you fail a PR.
  - A note on an exercise, written in the tracker, shows again the next time you do that exercise, until you write a
    newer one; plus a note for the whole workout, which shows again on the next workout of the same split.
  - Notes are in the data export, account deletion and the privacy page.
    Without signal they wait on the phone, like sets.
- [ ] **Smartwatch** (idea 2026-12-12, not started): a web app can't read Apple Health or Android's Health Connect, so
      heart rate, steps and calories from a watch need a real phone app around Ironza first. To decide: what the watch
      should do (send in heart rate and calories, or show and tick off sets), and which watches come first.
- [x] **Easier logging** (v1.8): changing a routine in Plan updates today's started workout; a set's weight
      and reps copy down to the sets after it; foods people count can be logged by the piece, with S, M, L and XL eggs.
- [x] **Photo scanning of meals** (v1.9): recognise the food in a photo, with grams you can correct. Only for Pro, which I
      give out at `/admin/pro` (no payments yet), and at most 10 scans a day each.
  - [ ] Add `ANTHROPIC_API_KEY` on Vercel (key and credit from the Claude Console), or scanning says it isn't set up
  - [ ] Try 5 to 10 meals whose weight I know. If it's wrong too often, change the model in `src/lib/data/meal-scan.ts`.
  - [ ] Have the lawyer look at the new parts of the Privacy and Terms pages too
- [x] **Weight goals with a deadline** (v1.8): reach the goal weight by a
      date, and the pace follows from it, also after every weigh-in. It never goes past the quickest pace or the lower
      calorie limit.

## Upgrades

- [x] **Rest timer:** turn it off, or pick how long it runs, on a new Settings page (gear on Profile), which also
      holds the weekly reminder and a Change password link
- [x] **Offline tracker:** keep logging sets without signal and sync them when back online (done: set changes wait
      on the phone and go out in order; adding a new exercise, syncing with the plan and finishing still need signal,
      and the tracker page itself still needs signal to open)
- [x] **Account:** delete your account and export your data (Settings; deleting needs `SUPABASE_SERVICE_ROLE_KEY`)
- [x] **Weight trend:** a chart of the weigh-ins and how far you are from the goal weight, on the dashboard (after 4 check-ins, like Profile; the goal is a dashed line)
- [x] **Progress:** estimated 1RM, volume per muscle group, and a celebration for a new PR (1RM on each exercise page; sets per muscle group over 7 days on Progress; a note in the tracker when a set beats the heaviest weight so far)
- [x] **Food:** copy yesterday's meals, saved meals, water tracking
- [x] **Units:** a kg/lbs toggle (in Settings; weights are still stored in kg)
- [x] **Tests:** start with the maths in `nutrition.ts`, `body.ts`, `streak.ts` and `date.ts` (vitest, `pnpm test`; also `units.ts`, `sets.ts`, `push.ts` and the tracker outbox)
