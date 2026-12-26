-- Two more workout types, for the Arnold split: Chest & Back, and Shoulders & Arms. Only widens what the split columns take.

ALTER TABLE public.weekly_plans
  DROP CONSTRAINT weekly_plans_split_check,
  ADD CONSTRAINT weekly_plans_split_check
    CHECK (split IN ('Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Arms', 'Chest', 'Back', 'Shoulders', 'Chest & Back',
                     'Shoulders & Arms', 'Cardio & Core', 'Full Body', 'Rest Day'));

ALTER TABLE public.workout_logs
  DROP CONSTRAINT workout_logs_split_check,
  ADD CONSTRAINT workout_logs_split_check
    CHECK (split IN ('Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Arms', 'Chest', 'Back', 'Shoulders', 'Chest & Back',
                     'Shoulders & Arms', 'Cardio & Core', 'Full Body', 'Rest Day'));

ALTER TABLE public.routine_templates
  DROP CONSTRAINT routine_templates_split_check,
  ADD CONSTRAINT routine_templates_split_check
    CHECK (split IN ('Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Arms', 'Chest', 'Back', 'Shoulders', 'Chest & Back',
                     'Shoulders & Arms', 'Cardio & Core', 'Full Body'));
