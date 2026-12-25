-- Limits how much one person can store. The app has limits of its own, but signed-in users can also write to their rows
-- directly, and everyone shares one database.

-- For functions the API doesn't offer.
CREATE SCHEMA private;

-- Refuses a row that is longer than TG_ARGV[0] bytes when written out, which covers names, lists and numbers alike.
CREATE FUNCTION private.limit_row_size() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF octet_length(NEW::text) > TG_ARGV[0]::integer THEN
    RAISE EXCEPTION 'This row is too long for %', TG_TABLE_NAME USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- Refuses new rows once the signed-in user has more than TG_ARGV[0], plus TG_ARGV[1] for every day since they signed up.
-- Runs as its owner, which can read the sign-up date and count without a security check on every row.
CREATE FUNCTION private.limit_row_count() RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  person UUID := auth.uid();
  allowed INTEGER;
  kept INTEGER;
BEGIN
  -- What the server adds with the service role key isn't limited.
  IF person IS NULL THEN
    RETURN NULL;
  END IF;

  -- Inserts by the same person wait for each other here, so they can't slip past the limit together.
  PERFORM pg_advisory_xact_lock(hashtextextended(TG_TABLE_NAME || person::text, 0));

  SELECT TG_ARGV[0]::integer + TG_ARGV[1]::integer * extract(day FROM now() - created_at)
  INTO allowed FROM auth.users WHERE id = person;

  IF TG_TABLE_NAME IN ('workout_sets', 'workout_notes') THEN
    -- These belong to a workout, and the workout to the user.
    EXECUTE format('SELECT count(*) FROM public.%I r JOIN public.workout_logs l ON l.id = r.workout_log_id WHERE l.user_id = $1', TG_TABLE_NAME)
    INTO kept USING person;
  ELSE
    EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id = $1', TG_TABLE_NAME) INTO kept USING person;
  END IF;

  IF kept > allowed THEN
    RAISE EXCEPTION 'Too many rows in %', TG_TABLE_NAME USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END;
$$;

-- The limits, many times what the app needs. Tables without a number of rows can't have more than a few a person already.
DO $$
DECLARE
  t RECORD;
BEGIN
  FOR t IN
    SELECT * FROM (VALUES
      -- table, longest row in bytes, rows from the start, more for each day since signing up
      ('user_settings', 2000, NULL, NULL),
      ('weekly_plans', 300, NULL, NULL),
      ('routine_templates', 4000, NULL, NULL),
      ('workout_logs', 300, 60, 2),
      ('workout_sets', 500, 1000, 60),
      ('workout_notes', 2500, 300, 10),
      ('food_entries', 1000, 1000, 40),
      ('saved_meals', 16000, 100, 0),
      ('water_logs', 300, 400, 2),
      ('weight_logs', 300, 60, 1),
      ('push_subscriptions', 3000, 20, 0),
      ('product_submissions', 1000, 20, 0)
    ) AS limits (name, longest, from_start, per_day)
  LOOP
    EXECUTE format(
      'CREATE TRIGGER limit_row_size BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION private.limit_row_size(%s)',
      t.name, t.longest
    );
    IF t.from_start IS NOT NULL THEN
      EXECUTE format(
        'CREATE TRIGGER limit_row_count AFTER INSERT ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION private.limit_row_count(%s, %s)',
        t.name, t.from_start, t.per_day
      );
    END IF;
  END LOOP;
END;
$$;

-- The account's own details (name, consents), which users can change too.
CREATE TRIGGER limit_row_size BEFORE INSERT OR UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.limit_row_size(20000);

-- A sent-in product only points to photos in its sender's folder, named as the app names them.
ALTER TABLE public.product_submissions
  ADD CONSTRAINT product_submissions_own_photos CHECK (
    front_photo ~ ('^' || user_id::text || '/[0-9a-f-]{36}\.jpg$')
    AND label_photo ~ ('^' || user_id::text || '/[0-9a-f-]{36}\.jpg$')
  );

-- Whether the signed-in user can upload one more product photo: 40 at most, for up to 10 waiting products and failed tries.
CREATE FUNCTION private.has_room_for_photo() RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT count(*) < 40 FROM storage.objects
  WHERE bucket_id = 'product-photos' AND name LIKE (SELECT auth.uid())::text || '/%'
$$;

ALTER POLICY "Users can upload product photos to their own folder" ON storage.objects
  WITH CHECK (
    bucket_id = 'product-photos'
    AND name ~ ('^' || (SELECT auth.uid())::text || '/[0-9a-f-]{36}\.jpg$')
    AND (SELECT private.has_room_for_photo())
  );

REVOKE ALL ON FUNCTION private.limit_row_size(), private.limit_row_count(), private.has_room_for_photo() FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_room_for_photo() TO authenticated;
