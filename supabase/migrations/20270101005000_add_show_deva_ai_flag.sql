-- Add global Ask DevaAI assistant visibility toggle to platform_settings
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS show_deva_ai boolean NOT NULL DEFAULT true;
