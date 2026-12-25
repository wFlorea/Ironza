-- Weighed meal scans use a stronger, dearer AI model, a limited number of times a month per person.

ALTER TABLE public.meal_scans ADD COLUMN strong_model BOOLEAN NOT NULL DEFAULT false;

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
