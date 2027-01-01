-- Track automatic surplus waterfall allocations across initiatives & main temple seva
CREATE TABLE IF NOT EXISTS public.initiative_surplus_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_donation_id uuid REFERENCES public.donations(id) ON DELETE SET NULL,
  primary_initiative_id uuid REFERENCES public.initiatives(id) ON DELETE SET NULL,
  target_type text NOT NULL CHECK (target_type IN ('INITIATIVE', 'MAIN_TEMPLE_SEVA')),
  target_initiative_id uuid REFERENCES public.initiatives(id) ON DELETE SET NULL,
  allocated_amount numeric NOT NULL CHECK (allocated_amount > 0),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.initiative_surplus_allocations TO authenticated;
ALTER TABLE public.initiative_surplus_allocations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "surplus_allocations_admin_select" ON public.initiative_surplus_allocations;
CREATE POLICY "surplus_allocations_admin_select"
  ON public.initiative_surplus_allocations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND upper(coalesce(p.role, '')) IN ('SUPER_ADMIN', 'FINANCE_ADMIN')
    )
  );

-- Auto-mark any already-fulfilled PUBLISHED initiatives as COMPLETED
UPDATE public.initiatives
SET status = 'COMPLETED', updated_at = now()
WHERE status = 'PUBLISHED'
  AND target_amount > 0
  AND current_raised >= target_amount;
