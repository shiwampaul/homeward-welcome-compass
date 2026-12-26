ALTER TABLE public.provider_listings ALTER COLUMN verification_status SET DEFAULT 'approved';

CREATE OR REPLACE FUNCTION public.provider_listings_before_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN
    -- A rejected listing that is materially changed goes back for a fresh look.
    IF OLD.verification_status = 'rejected' AND NEW.verification_status = OLD.verification_status
       AND (NEW.service_name, NEW.address, NEW.latitude, NEW.longitude) IS DISTINCT FROM (OLD.service_name, OLD.address, OLD.latitude, OLD.longitude) THEN
      NEW.verification_status := 'pending';
    END IF;
  END IF;
  NEW.possible_duplicate := EXISTS (
    SELECT 1 FROM public.provider_listings o
    WHERE o.id <> NEW.id AND o.service_type = NEW.service_type
      AND lower(btrim(o.service_name)) = lower(btrim(NEW.service_name))
      AND abs(o.latitude - NEW.latitude) < 0.002 AND abs(o.longitude - NEW.longitude) < 0.003
  );
  RETURN NEW;
END $$;

UPDATE public.provider_listings SET verification_status = 'approved' WHERE verification_status = 'pending';

DROP POLICY "Owners can remove own unreviewed listings" ON public.provider_listings;
CREATE POLICY "Owners can remove own listings" ON public.provider_listings FOR DELETE TO authenticated
  USING (owner_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));