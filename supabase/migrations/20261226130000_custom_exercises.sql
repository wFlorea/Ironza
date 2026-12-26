-- Exercises people add themselves, next to the app's own list in src/lib/exercises-data.ts. Routines, sets, notes and
-- pinned exercises refer to both kinds by id.
CREATE TABLE public.custom_exercises (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 50),
  muscle_group TEXT NOT NULL CHECK (muscle_group IN ('chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
                                                     'core', 'glutes', 'quads', 'hamstrings', 'calves', 'cardio')),
  -- How it's done; empty when they left it out.
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  -- Set once they delete it. The row stays, because their past workouts still need its name and muscle group.
  deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX custom_exercises_user_id_idx ON public.custom_exercises (user_id);
CREATE UNIQUE INDEX custom_exercises_name_idx ON public.custom_exercises (user_id, lower(name)) WHERE deleted_at IS NULL;

ALTER TABLE public.custom_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own exercises" ON public.custom_exercises
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.custom_exercises FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.custom_exercises TO authenticated;

-- The same limits as the other tables have (see 20261225120000_storage_limits.sql), many times what the app needs.
CREATE TRIGGER limit_row_size BEFORE INSERT OR UPDATE ON public.custom_exercises
  FOR EACH ROW EXECUTE FUNCTION private.limit_row_size(2000);
CREATE TRIGGER limit_row_count AFTER INSERT ON public.custom_exercises
  FOR EACH STATEMENT EXECUTE FUNCTION private.limit_row_count(500, 0);
