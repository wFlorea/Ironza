-- Journal: notes written in the tracker, one per exercise per workout, plus one for the workout as a whole.
CREATE TABLE public.workout_notes (
  workout_log_id UUID REFERENCES public.workout_logs ON DELETE CASCADE NOT NULL,
  -- An exercise id from src/lib/exercises-data.ts, or '' for the note about the whole workout.
  exercise_id TEXT NOT NULL CHECK (char_length(exercise_id) <= 40),
  note TEXT NOT NULL CHECK (char_length(note) BETWEEN 1 AND 500),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  PRIMARY KEY (workout_log_id, exercise_id)
);

ALTER TABLE public.workout_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own workout notes" ON public.workout_notes
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workout_logs l
                 WHERE l.id = workout_notes.workout_log_id AND l.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.workout_logs l
                      WHERE l.id = workout_notes.workout_log_id AND l.user_id = (SELECT auth.uid())));

REVOKE ALL ON public.workout_notes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_notes TO authenticated;
