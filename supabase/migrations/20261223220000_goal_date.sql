-- The date the user wants to reach their goal weight by; the pace of their plan follows from it (NULL = no date).
ALTER TABLE public.user_settings ADD COLUMN goal_date DATE;
