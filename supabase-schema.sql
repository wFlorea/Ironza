-- Ironza database schema (state after all migrations in supabase/migrations/).
-- Every table is private to its owner through RLS.

-- Repeating weekly plan: which split each weekday (0 = Monday … 6 = Sunday) defaults to.
CREATE TABLE weekly_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  split TEXT NOT NULL CHECK (split IN ('Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Arms', 'Chest',
                                       'Back', 'Shoulders', 'Cardio & Core', 'Full Body', 'Rest Day')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE (user_id, day_of_week)
);

-- Exercises the user wants for each split (ordered exercise ids from src/lib/exercises-data.ts)
-- and the sets planned for each ({"ex-001": 3, ...}; missing ids use the default of 3).
-- A split without a row uses the app's default routine.
CREATE TABLE routine_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  split TEXT NOT NULL CHECK (split IN ('Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Arms', 'Chest',
                                       'Back', 'Shoulders', 'Cardio & Core', 'Full Body')),
  exercise_ids TEXT[] NOT NULL DEFAULT '{}',
  exercise_sets JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(exercise_sets) = 'object'),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, split)
);

-- One row per user per day: the split planned for that date (overrides weekly_plans)
-- and, once training starts, the session its sets belong to.
CREATE TABLE workout_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  split TEXT NOT NULL CHECK (split IN ('Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Arms', 'Chest',
                                       'Back', 'Shoulders', 'Cardio & Core', 'Full Body', 'Rest Day')),
  finished_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE (user_id, date)
);

CREATE TABLE workout_sets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workout_log_id UUID REFERENCES workout_logs ON DELETE CASCADE NOT NULL,
  exercise_id TEXT NOT NULL,
  exercise_name TEXT NOT NULL, -- snapshot, in case the exercise leaves the library
  set_number INTEGER NOT NULL CHECK (set_number > 0),
  actual_reps INTEGER NOT NULL DEFAULT 0 CHECK (actual_reps BETWEEN 0 AND 1000),
  actual_weight DECIMAL NOT NULL DEFAULT 0 CHECK (actual_weight BETWEEN 0 AND 1000),
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

CREATE INDEX workout_sets_workout_log_id_idx ON workout_sets (workout_log_id);
CREATE INDEX workout_sets_exercise_id_idx ON workout_sets (exercise_id);

-- Journal: notes written in the tracker, one per exercise per workout, plus one for the workout as a whole.
CREATE TABLE workout_notes (
  workout_log_id UUID REFERENCES workout_logs ON DELETE CASCADE NOT NULL,
  -- An exercise id from src/lib/exercises-data.ts, or '' for the note about the whole workout.
  exercise_id TEXT NOT NULL CHECK (char_length(exercise_id) <= 40),
  note TEXT NOT NULL CHECK (char_length(note) BETWEEN 1 AND 500),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  PRIMARY KEY (workout_log_id, exercise_id)
);

-- Per-user preferences: the order of the routines in Plan, the exercises pinned on Progress,
-- the daily food goals, and body stats with a goal weight (NULL = not set).
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  split_order TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(split_order) <= 20),
  tracked_exercise_ids TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(tracked_exercise_ids) <= 30),
  calorie_goal INTEGER CHECK (calorie_goal BETWEEN 500 AND 10000),
  protein_goal INTEGER CHECK (protein_goal BETWEEN 0 AND 1000),
  carbs_goal INTEGER CHECK (carbs_goal BETWEEN 0 AND 1000),
  fat_goal INTEGER CHECK (fat_goal BETWEEN 0 AND 1000),
  weight_kg DECIMAL CHECK (weight_kg BETWEEN 20 AND 400),
  height_cm DECIMAL CHECK (height_cm BETWEEN 100 AND 250),
  age INTEGER CHECK (age BETWEEN 13 AND 120),
  sex TEXT CHECK (sex IN ('male', 'female')),
  goal_weight_kg DECIMAL CHECK (goal_weight_kg BETWEEN 20 AND 400),
  -- When the user wants to reach it by; the pace of their plan follows from it.
  goal_date DATE,
  weight_plan TEXT CHECK (weight_plan IN ('cut', 'maintain', 'bulk')),
  plan_pace INTEGER CHECK (plan_pace IN (5, 10, 15, 20)),
  body_fat DECIMAL CHECK (body_fat BETWEEN 5 AND 50),
  activity_level TEXT CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'very', 'extra')),
  -- The rest timer that starts when a set is ticked off, and how long it runs, in seconds.
  rest_timer_on BOOLEAN NOT NULL DEFAULT true,
  rest_timer_seconds INTEGER NOT NULL DEFAULT 90 CHECK (rest_timer_seconds IN (60, 90, 120, 180)),
  -- How weights are shown and typed; they're always stored in kg.
  weight_unit TEXT NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb')),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Food log: one row per food eaten. Macros are in grams.
CREATE TABLE food_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  meal TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'dinner', 'snack')),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  calories INTEGER NOT NULL CHECK (calories BETWEEN 0 AND 10000),
  protein DECIMAL NOT NULL DEFAULT 0 CHECK (protein BETWEEN 0 AND 1000),
  carbs DECIMAL NOT NULL DEFAULT 0 CHECK (carbs BETWEEN 0 AND 1000),
  fat DECIMAL NOT NULL DEFAULT 0 CHECK (fat BETWEEN 0 AND 1000),
  -- How much was eaten, for foods picked from the food database; NULL for foods typed in by hand.
  grams DECIMAL CHECK (grams > 0 AND grams <= 5000),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX food_entries_user_id_date_idx ON food_entries (user_id, date);

-- Weekly weigh-ins: one weight per user per week (Monday to Sunday). Checking in again the same week replaces it.
CREATE TABLE weight_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  -- The Monday of the week.
  week_start DATE NOT NULL CHECK (EXTRACT(ISODOW FROM week_start) = 1),
  weight_kg DECIMAL NOT NULL CHECK (weight_kg BETWEEN 20 AND 400),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start)
);

-- Saved meals: foods saved together under a name, to log again in one tap.
CREATE TABLE saved_meals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  -- The foods as they go into food_entries: [{ name, calories, protein, carbs, fat, grams }].
  foods JSONB NOT NULL CHECK (
    CASE WHEN jsonb_typeof(foods) = 'array' THEN jsonb_array_length(foods) BETWEEN 1 AND 30 ELSE false END
  ),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX saved_meals_user_id_idx ON saved_meals (user_id);

-- Water drunk each day, in ml.
CREATE TABLE water_logs (
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  ml INTEGER NOT NULL CHECK (ml BETWEEN 0 AND 10000),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, date)
);

-- Web push subscriptions for the weekly check-in reminder: one row per device a user turned reminders on for.
-- The reminder itself is sent by /api/cron/weight-reminder with the service role key.
CREATE TABLE push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  -- Only the browsers' push services (as in src/lib/push.ts): users can write rows directly, and the cron posts to these.
  endpoint TEXT NOT NULL CHECK (
    length(endpoint) <= 2048
    AND endpoint ~ '^https://[A-Za-z0-9.-]+\.(googleapis\.com|mozilla\.com|push\.apple\.com|notify\.windows\.com)/'
  ),
  p256dh TEXT NOT NULL CHECK (length(p256dh) <= 256),
  auth TEXT NOT NULL CHECK (length(auth) <= 256),
  -- The device's IANA time zone: the reminder only goes out on Monday daytime there. Without one, UTC.
  time_zone TEXT CHECK (length(time_zone) <= 64),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, endpoint)
);

-- Approved packaged foods (per 100 g), used by everyone. They hold no personal data, so they outlive the account that
-- sent them. Only the review page writes here, with the service role key.
CREATE TABLE shared_products (
  barcode TEXT PRIMARY KEY CHECK (barcode ~ '^([0-9]{8}|[0-9]{13})$'),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  calories NUMERIC NOT NULL CHECK (calories BETWEEN 0 AND 900),
  protein NUMERIC NOT NULL CHECK (protein BETWEEN 0 AND 100),
  carbs NUMERIC NOT NULL CHECK (carbs BETWEEN 0 AND 100),
  fat NUMERIC NOT NULL CHECK (fat BETWEEN 0 AND 100),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Products waiting for review. Reviewing removes the row and its photos, so everything here is still waiting.
CREATE TABLE product_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  barcode TEXT NOT NULL CHECK (barcode ~ '^([0-9]{8}|[0-9]{13})$'),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  calories NUMERIC NOT NULL CHECK (calories BETWEEN 0 AND 900),
  protein NUMERIC NOT NULL CHECK (protein BETWEEN 0 AND 100),
  carbs NUMERIC NOT NULL CHECK (carbs BETWEEN 0 AND 100),
  fat NUMERIC NOT NULL CHECK (fat BETWEEN 0 AND 100),
  -- Paths in the product-photos bucket.
  front_photo TEXT NOT NULL,
  label_photo TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, barcode)
);

ALTER TABLE weekly_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE routine_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE water_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own weekly plans" ON weekly_plans
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own routine templates" ON routine_templates
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own workout logs" ON workout_logs
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own workout sets" ON workout_sets
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM workout_logs l
                 WHERE l.id = workout_sets.workout_log_id AND l.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM workout_logs l
                      WHERE l.id = workout_sets.workout_log_id AND l.user_id = (SELECT auth.uid())));

CREATE POLICY "Users can manage their own workout notes" ON workout_notes
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM workout_logs l
                 WHERE l.id = workout_notes.workout_log_id AND l.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM workout_logs l
                      WHERE l.id = workout_notes.workout_log_id AND l.user_id = (SELECT auth.uid())));

CREATE POLICY "Users can manage their own settings" ON user_settings
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own food entries" ON food_entries
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own weight logs" ON weight_logs
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own push subscriptions" ON push_subscriptions
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own saved meals" ON saved_meals
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can manage their own water logs" ON water_logs
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON user_settings, food_entries, weight_logs, push_subscriptions, saved_meals, water_logs FROM anon;
REVOKE ALL ON routine_templates, weekly_plans, workout_logs, workout_sets FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON user_settings, food_entries, weight_logs, push_subscriptions, saved_meals, water_logs TO authenticated;

REVOKE ALL ON workout_notes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON workout_notes TO authenticated;

CREATE POLICY "Signed-in users can read shared products" ON shared_products
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can read their own product submissions" ON product_submissions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can add their own product submissions" ON product_submissions
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON shared_products, product_submissions FROM anon, authenticated;
GRANT SELECT ON shared_products TO authenticated;
GRANT SELECT, INSERT ON product_submissions TO authenticated;

-- Product photos: private, and only read through short-lived links on the review page.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-photos', 'product-photos', false, 1048576, ARRAY['image/jpeg']);

CREATE POLICY "Users can upload product photos to their own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

-- The Pro plan and photo scans of meals. Signed-in users can only read their own rows here: Pro is given on the admin
-- page and scans are counted by the server, both with the service role key.

-- Who has Pro. No row = no Pro.
CREATE TABLE pro_members (
  user_id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- When each photo scan was started, for the daily limit. The photos themselves are never stored.
CREATE TABLE meal_scans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  -- A weighed scan, done with the stronger AI model (limited per month)
  strong_model BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX meal_scans_user_id_created_at_idx ON meal_scans (user_id, created_at);

ALTER TABLE pro_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can see whether they have Pro" ON pro_members
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read their own meal scans" ON meal_scans
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON pro_members, meal_scans FROM anon, authenticated;
GRANT SELECT ON pro_members, meal_scans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON pro_members, meal_scans TO service_role;

-- Counts a scan and returns its id, or NULL when the user has no Pro or has used up `p_limit` scans in 24 hours.
-- Locking the Pro row makes simultaneous scans wait for each other, so they can't slip past the limit together.
CREATE FUNCTION public.start_meal_scan(p_user_id UUID, p_limit INTEGER) RETURNS UUID
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  scan_id UUID;
BEGIN
  PERFORM 1 FROM public.pro_members WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF (SELECT count(*) FROM public.meal_scans
      WHERE user_id = p_user_id AND created_at > now() - INTERVAL '24 hours') >= p_limit THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.meal_scans (user_id) VALUES (p_user_id) RETURNING id INTO scan_id;
  RETURN scan_id;
END;
$$;

REVOKE ALL ON FUNCTION public.start_meal_scan(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_meal_scan(UUID, INTEGER) TO service_role;

-- Marks a scan that was just started as using the stronger model. False when the user has used up `p_limit` of those in
-- 30 days. Locks the Pro row for the same reason as start_meal_scan. Deleting a scan that failed gives it back.
CREATE FUNCTION public.use_strong_model(p_scan_id UUID, p_limit INTEGER) RETURNS BOOLEAN
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  scan_user UUID;
BEGIN
  SELECT user_id INTO scan_user FROM public.meal_scans WHERE id = p_scan_id;
  PERFORM 1 FROM public.pro_members WHERE user_id = scan_user FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF (SELECT count(*) FROM public.meal_scans
      WHERE user_id = scan_user AND strong_model AND created_at > now() - INTERVAL '30 days') >= p_limit THEN
    RETURN false;
  END IF;

  UPDATE public.meal_scans SET strong_model = true WHERE id = p_scan_id;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.use_strong_model(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_strong_model(UUID, INTEGER) TO service_role;

-- Progress page. security_invoker keeps the RLS of the underlying tables.
-- Heaviest completed set of each exercise per month.
CREATE VIEW exercise_monthly_bests WITH (security_invoker = true) AS
SELECT l.user_id,
       s.exercise_id,
       to_char(l.date, 'YYYY-MM') AS month,
       max(s.actual_weight) AS max_weight
FROM workout_sets s
JOIN workout_logs l ON l.id = s.workout_log_id
WHERE s.is_completed
GROUP BY l.user_id, s.exercise_id, to_char(l.date, 'YYYY-MM');

-- Every exercise with a completed set: its latest name, best weight and last date.
CREATE VIEW exercise_history WITH (security_invoker = true) AS
SELECT l.user_id,
       s.exercise_id,
       (array_agg(s.exercise_name ORDER BY l.date DESC))[1] AS exercise_name,
       max(s.actual_weight) AS best_weight,
       max(l.date) AS last_date
FROM workout_sets s
JOIN workout_logs l ON l.id = s.workout_log_id
WHERE s.is_completed
GROUP BY l.user_id, s.exercise_id;

REVOKE ALL ON exercise_monthly_bests, exercise_history FROM anon;
GRANT SELECT ON exercise_monthly_bests, exercise_history TO authenticated;
