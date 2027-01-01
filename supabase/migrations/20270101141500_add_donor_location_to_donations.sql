-- Track donor geographic location on initiative/temple donations
ALTER TABLE public.donations
  ADD COLUMN IF NOT EXISTS donor_city text,
  ADD COLUMN IF NOT EXISTS donor_state text,
  ADD COLUMN IF NOT EXISTS donor_country text;

CREATE INDEX IF NOT EXISTS idx_donations_initiative_id
  ON public.donations (initiative_id, created_at DESC)
  WHERE initiative_id IS NOT NULL;
