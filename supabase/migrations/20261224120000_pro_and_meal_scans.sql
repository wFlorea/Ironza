-- The Pro plan and photo scans of meals. Signed-in users can only read their own rows here: Pro is given on the admin
-- page and scans are counted by the server, both with the service role key.

-- Who has Pro. No row = no Pro.
CREATE TABLE public.pro_members (
  user_id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- When each photo scan was started, for the daily limit. The photos themselves are never stored.
CREATE TABLE public.meal_scans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX meal_scans_user_id_created_at_idx ON public.meal_scans (user_id, created_at);

ALTER TABLE public.pro_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can see whether they have Pro" ON public.pro_members
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read their own meal scans" ON public.meal_scans
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.pro_members, public.meal_scans FROM anon, authenticated;
GRANT SELECT ON public.pro_members, public.meal_scans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pro_members, public.meal_scans TO service_role;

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
