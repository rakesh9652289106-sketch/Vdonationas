-- ============================================================================
-- Migration: 20261231223000_platform_settings_and_leaderboard.sql
-- Purpose:
--   1. Add country & state columns to public.profiles (with indexes).
--   2. Create public.platform_settings (singleton global feature flags table)
--      with strict RLS policies so only SUPER_ADMIN can update toggles.
--   3. Add public.get_monthly_leaderboard(...) RPC returning aggregated
--      non-PII donor totals (username, region, country, state, total_amount,
--      seva_count) for India / States / Other Countries.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. PROFILES: Add country & state columns
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS state text;

CREATE INDEX IF NOT EXISTS idx_profiles_country_state
  ON public.profiles (country, state)
  WHERE country IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 2. PLATFORM SETTINGS: Global Feature Toggles (Singleton row id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  show_gopuram_explorer boolean NOT NULL DEFAULT true,
  show_leaderboard boolean NOT NULL DEFAULT true,
  show_aarti_thali boolean NOT NULL DEFAULT true,
  show_darshan_portal boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Seed singleton row idempotently
INSERT INTO public.platform_settings (
  id,
  show_gopuram_explorer,
  show_leaderboard,
  show_aarti_thali,
  show_darshan_portal
)
VALUES (1, true, true, true, true)
ON CONFLICT (id) DO NOTHING;

-- Explicit grants for Data API exposure + mandatory RLS
GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.platform_settings TO authenticated;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Anyone (anon or authenticated) can read global feature flags
DROP POLICY IF EXISTS "platform_settings_select_public" ON public.platform_settings;
CREATE POLICY "platform_settings_select_public"
  ON public.platform_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only SUPER_ADMIN (verified via public.profiles.role — never user_metadata!)
-- can update platform_settings. Both USING and WITH CHECK are enforced.
DROP POLICY IF EXISTS "platform_settings_update_super_admin" ON public.platform_settings;
CREATE POLICY "platform_settings_update_super_admin"
  ON public.platform_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND upper(coalesce(p.role, '')) = 'SUPER_ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND upper(coalesce(p.role, '')) = 'SUPER_ADMIN'
    )
  );

-- Keep updated_at current on updates
CREATE OR REPLACE FUNCTION public.set_platform_settings_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := (SELECT auth.uid());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_platform_settings_updated_at();

-- ----------------------------------------------------------------------------
-- 3. DONATIONS INDEX: Fast monthly leaderboard aggregations
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_donations_status_created_at
  ON public.donations (status, created_at DESC)
  WHERE status = 'SUCCESS';

-- ----------------------------------------------------------------------------
-- 4. MONTHLY LEADERBOARD RPC (Aggregated, Non-PII)
--    Uses SECURITY DEFINER strictly to aggregate across anonymous donors
--    without exposing raw email, phone, PAN, or individual transaction rows.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_monthly_leaderboard(
  p_month text,                 -- format: 'YYYY-MM', e.g. '2026-12'
  p_region text DEFAULT 'INDIA',-- 'INDIA' | 'OTHER'
  p_state text DEFAULT NULL,    -- optional state filter when p_region = 'INDIA'
  p_country text DEFAULT NULL,  -- optional country filter when p_region = 'OTHER'
  p_limit integer DEFAULT 50
)
RETURNS TABLE (
  username text,
  region text,
  country text,
  state text,
  total_amount numeric,
  seva_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_start timestamptz;
  v_end timestamptz;
  v_region text := upper(coalesce(p_region, 'INDIA'));
  v_limit integer := LEAST(GREATEST(coalesce(p_limit, 50), 1), 100);
BEGIN
  -- Validate YYYY-MM input strictly
  IF p_month IS NULL OR p_month !~ '^\d{4}-\d{2}$' THEN
    RAISE EXCEPTION 'Invalid month format. Expected YYYY-MM, got: %', p_month;
  END IF;

  v_start := to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') AT TIME ZONE 'Asia/Kolkata';
  v_end := (v_start + interval '1 month');

  RETURN QUERY
  SELECT
    -- Derive safe public username without exposing email/phone/PAN
    coalesce(
      NULLIF(regexp_replace(lower(trim(p.full_name)), '[^a-z0-9]+', '_', 'g'), ''),
      NULLIF(regexp_replace(lower(trim(d.donor_name)), '[^a-z0-9]+', '_', 'g'), ''),
      'sacred_devotee'
    ) AS username,
    CASE
      WHEN coalesce(p.country, 'India') = 'India' THEN 'INDIA'
      ELSE 'OTHER'
    END AS region,
    coalesce(p.country, 'India') AS country,
    CASE
      WHEN coalesce(p.country, 'India') = 'India' THEN coalesce(p.state, 'Andhra Pradesh')
      ELSE NULL
    END AS state,
    sum(d.amount)::numeric AS total_amount,
    count(*)::bigint AS seva_count
  FROM public.donations d
  LEFT JOIN public.profiles p ON p.id = d.user_id
  WHERE d.status = 'SUCCESS'
    AND coalesce(d.is_anonymous, false) = false
    AND d.created_at >= v_start
    AND d.created_at < v_end
    AND (
      (v_region = 'INDIA' AND coalesce(p.country, 'India') = 'India'
        AND (p_state IS NULL OR p_state = 'ALL' OR coalesce(p.state, 'Andhra Pradesh') = p_state))
      OR
      (v_region = 'OTHER' AND coalesce(p.country, 'India') <> 'India'
        AND (p_country IS NULL OR p_country = 'ALL' OR p.country = p_country))
    )
  GROUP BY
    coalesce(
      NULLIF(regexp_replace(lower(trim(p.full_name)), '[^a-z0-9]+', '_', 'g'), ''),
      NULLIF(regexp_replace(lower(trim(d.donor_name)), '[^a-z0-9]+', '_', 'g'), ''),
      'sacred_devotee'
    ),
    coalesce(p.country, 'India'),
    CASE
      WHEN coalesce(p.country, 'India') = 'India' THEN coalesce(p.state, 'Andhra Pradesh')
      ELSE NULL
    END
  ORDER BY total_amount DESC, seva_count DESC
  LIMIT v_limit;
END;
$$;

-- Restrict default PUBLIC execute, then explicitly grant only what is needed
REVOKE ALL ON FUNCTION public.get_monthly_leaderboard(text, text, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_monthly_leaderboard(text, text, text, text, integer) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. OPTIONAL: Enable Supabase Realtime for instant feature flag updates
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.platform_settings;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END;
$$;

COMMIT;
