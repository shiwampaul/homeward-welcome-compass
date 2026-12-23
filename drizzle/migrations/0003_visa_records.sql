CREATE TABLE public.visa_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  visa_type text NOT NULL CHECK (visa_type IN ('student','work')),
  expiry_date date NOT NULL,
  renew_by date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visa_records TO authenticated;
GRANT ALL ON public.visa_records TO service_role;
ALTER TABLE public.visa_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own visa" ON public.visa_records FOR SELECT TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users add own visa" ON public.visa_records FOR INSERT TO authenticated WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users update own visa" ON public.visa_records FOR UPDATE TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid()))) WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users delete own visa" ON public.visa_records FOR DELETE TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));