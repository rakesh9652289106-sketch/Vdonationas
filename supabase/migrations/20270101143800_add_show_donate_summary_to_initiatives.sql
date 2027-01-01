-- Allow Super Admin to hide/show the funding summary block on an initiative's donate page
ALTER TABLE public.initiatives
  ADD COLUMN IF NOT EXISTS show_donate_summary boolean NOT NULL DEFAULT true;
