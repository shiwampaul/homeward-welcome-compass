-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;


-- Profiles: people may delete their own
GRANT DELETE ON public.users TO authenticated;
CREATE POLICY "Users can delete own profile" ON public.users FOR DELETE TO authenticated USING (auth_user_id = (select auth.uid()));

-- Listings: ownership and verification
ALTER TABLE public.provider_listings
  ADD COLUMN owner_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  ADD COLUMN verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','approved','rejected','suspended')),
  ADD COLUMN is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN google_place_id text,
  ADD COLUMN rejection_reason text,
  ADD COLUMN possible_duplicate boolean NOT NULL DEFAULT false,
  ADD COLUMN reviewed_at timestamptz,
  ADD COLUMN reviewed_by uuid,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.provider_listings DROP CONSTRAINT provider_listings_service_type_check;
ALTER TABLE public.provider_listings ADD CONSTRAINT provider_listings_service_type_check CHECK (service_type IN ('club','restaurant','room','currency_exchange'));
CREATE INDEX provider_listings_owner_id_idx ON public.provider_listings (owner_id);
CREATE INDEX provider_listings_status_idx ON public.provider_listings (verification_status, created_at DESC);

GRANT INSERT (owner_id, country_id, service_type, service_name, owner_name, email, mobile_number, address, city, house_number, latitude, longitude) ON public.provider_listings TO authenticated;
GRANT UPDATE (country_id, service_name, owner_name, email, mobile_number, address, city, house_number, latitude, longitude, is_active) ON public.provider_listings TO authenticated;
GRANT DELETE ON public.provider_listings TO authenticated;

DROP POLICY "Signed-in users can read listings" ON public.provider_listings;
CREATE POLICY "Read approved, own or as admin" ON public.provider_listings FOR SELECT TO authenticated USING (
  (verification_status = 'approved' AND is_active)
  OR owner_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid()))
  OR (select public.has_role((select auth.uid()), 'admin'))
);
CREATE POLICY "Owners can add listings" ON public.provider_listings FOR INSERT TO authenticated WITH CHECK (owner_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Owners can edit own listings" ON public.provider_listings FOR UPDATE TO authenticated
  USING (owner_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())))
  WITH CHECK (owner_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Owners can remove own unreviewed listings" ON public.provider_listings FOR DELETE TO authenticated
  USING (verification_status = 'pending' AND owner_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));

CREATE FUNCTION public.provider_listings_before_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN
    -- A material change to an approved or rejected listing needs a fresh review.
    IF OLD.verification_status IN ('approved','rejected') AND NEW.verification_status = OLD.verification_status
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
CREATE TRIGGER provider_listings_before_write BEFORE INSERT OR UPDATE ON public.provider_listings
  FOR EACH ROW EXECUTE FUNCTION public.provider_listings_before_write();

-- Currency exchanges
CREATE TABLE public.currency_exchanges (
  listing_id uuid PRIMARY KEY REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  currencies_supported text[] NOT NULL DEFAULT '{}',
  exchange_rates jsonb,
  opening_time time,
  closing_time time,
  service_fee numeric,
  description text,
  photos text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT, INSERT, UPDATE ON public.currency_exchanges TO authenticated;
GRANT ALL ON public.currency_exchanges TO service_role;
ALTER TABLE public.currency_exchanges ENABLE ROW LEVEL SECURITY;

-- Detail tables follow the listing's visibility; owners write their own.
DROP POLICY "Signed-in users can read clubs" ON public.clubs;
DROP POLICY "Signed-in users can read restaurants" ON public.restaurants;
DROP POLICY "Signed-in users can read rooms" ON public.rooms;
GRANT INSERT (listing_id, entry_fee, opening_time, closing_time, days_open, description, photos, country_communities_served) ON public.clubs TO authenticated;
GRANT UPDATE (entry_fee, opening_time, closing_time, days_open, description, photos, country_communities_served) ON public.clubs TO authenticated;
GRANT INSERT, UPDATE ON public.restaurants, public.rooms TO authenticated;

CREATE POLICY "Read with listing" ON public.clubs FOR SELECT TO authenticated USING (listing_id IN (SELECT id FROM public.provider_listings));
CREATE POLICY "Read with listing" ON public.restaurants FOR SELECT TO authenticated USING (listing_id IN (SELECT id FROM public.provider_listings));
CREATE POLICY "Read with listing" ON public.rooms FOR SELECT TO authenticated USING (listing_id IN (SELECT id FROM public.provider_listings));
CREATE POLICY "Read with listing" ON public.currency_exchanges FOR SELECT TO authenticated USING (listing_id IN (SELECT id FROM public.provider_listings));

CREATE FUNCTION public.my_listing_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT l.id FROM public.provider_listings l JOIN public.users u ON u.id = l.owner_id WHERE u.auth_user_id = auth.uid() $$;
REVOKE EXECUTE ON FUNCTION public.my_listing_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_listing_ids() TO authenticated, service_role;

CREATE POLICY "Owners add details" ON public.clubs FOR INSERT TO authenticated WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners edit details" ON public.clubs FOR UPDATE TO authenticated USING (listing_id IN (SELECT public.my_listing_ids())) WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners add details" ON public.restaurants FOR INSERT TO authenticated WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners edit details" ON public.restaurants FOR UPDATE TO authenticated USING (listing_id IN (SELECT public.my_listing_ids())) WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners add details" ON public.rooms FOR INSERT TO authenticated WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners edit details" ON public.rooms FOR UPDATE TO authenticated USING (listing_id IN (SELECT public.my_listing_ids())) WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners add details" ON public.currency_exchanges FOR INSERT TO authenticated WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));
CREATE POLICY "Owners edit details" ON public.currency_exchanges FOR UPDATE TO authenticated USING (listing_id IN (SELECT public.my_listing_ids())) WITH CHECK (listing_id IN (SELECT public.my_listing_ids()));

-- Verification history
CREATE TABLE public.verification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  verification_method text NOT NULL,
  verification_result text NOT NULL,
  reviewer_id uuid,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX verification_logs_listing_id_idx ON public.verification_logs (listing_id, created_at DESC);
GRANT SELECT ON public.verification_logs TO authenticated;
GRANT ALL ON public.verification_logs TO service_role;
ALTER TABLE public.verification_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read verification history" ON public.verification_logs FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- Reports: status + admin read
ALTER TABLE public.reports ADD COLUMN status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved'));
GRANT SELECT ON public.reports TO authenticated;
CREATE POLICY "Admins read reports" ON public.reports FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- Country information
CREATE TABLE public.country_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  eligibility text,
  application_process text,
  official_source_url text,
  applicable_user_type text NOT NULL DEFAULT 'all' CHECK (applicable_user_type IN ('all','student','worker')),
  last_verified_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX country_benefits_country_id_idx ON public.country_benefits (country_id);
CREATE TABLE public.country_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  mandatory_or_prohibited text NOT NULL CHECK (mandatory_or_prohibited IN ('mandatory','prohibited','guidance')),
  possible_consequences text,
  official_source_url text,
  is_official boolean NOT NULL DEFAULT true,
  applicable_user_type text NOT NULL DEFAULT 'all' CHECK (applicable_user_type IN ('all','student','worker')),
  last_verified_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX country_rules_country_id_idx ON public.country_rules (country_id);
CREATE TABLE public.country_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
  home_country_id uuid REFERENCES public.countries(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('emergency','embassy','community')),
  title text NOT NULL,
  details text,
  phone text,
  url text,
  last_verified_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX country_contacts_country_id_idx ON public.country_contacts (country_id);
CREATE INDEX country_contacts_home_country_id_idx ON public.country_contacts (home_country_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.country_benefits, public.country_rules, public.country_contacts TO authenticated;
GRANT ALL ON public.country_benefits, public.country_rules, public.country_contacts TO service_role;
ALTER TABLE public.country_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.country_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.country_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read benefits" ON public.country_benefits FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins add benefits" ON public.country_benefits FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit benefits" ON public.country_benefits FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete benefits" ON public.country_benefits FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Signed-in users read rules" ON public.country_rules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins add rules" ON public.country_rules FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit rules" ON public.country_rules FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete rules" ON public.country_rules FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Signed-in users read contacts" ON public.country_contacts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins add contacts" ON public.country_contacts FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit contacts" ON public.country_contacts FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete contacts" ON public.country_contacts FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- Language learning
CREATE TABLE public.learning_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_language text NOT NULL,
  source_language text NOT NULL,
  lesson_day integer NOT NULL CHECK (lesson_day BETWEEN 1 AND 30),
  lesson_title text NOT NULL,
  lesson_category text NOT NULL,
  phrases jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (destination_language, source_language, lesson_day)
);
GRANT SELECT ON public.learning_lessons TO authenticated;
GRANT ALL ON public.learning_lessons TO service_role;
ALTER TABLE public.learning_lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read lessons" ON public.learning_lessons FOR SELECT TO authenticated USING (true);

CREATE TABLE public.user_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id) ON DELETE CASCADE,
  completion_status text NOT NULL DEFAULT 'completed' CHECK (completion_status IN ('started','completed')),
  score integer,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);
CREATE INDEX user_progress_lesson_id_idx ON public.user_progress (lesson_id);
GRANT SELECT, INSERT, UPDATE ON public.user_progress TO authenticated;
GRANT ALL ON public.user_progress TO service_role;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own progress" ON public.user_progress FOR SELECT TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users add own progress" ON public.user_progress FOR INSERT TO authenticated WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users update own progress" ON public.user_progress FOR UPDATE TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid()))) WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));

-- Starter country information for Germany, from the prototype slides (not yet verified).
INSERT INTO public.country_benefits (country_id, title, description, applicable_user_type, official_source_url)
SELECT c.id, v.title, v.description, v.t, v.url FROM public.countries c,
(VALUES
  ('Part-time work allowed','Up to 140 full days or 280 half days a year on a student visa.','student','https://www.make-it-in-germany.com/en/'),
  ('Cheaper public transport','Many universities include a transport ticket in the semester fee.','student','https://www.daad.de/en/'),
  ('Student health insurance','Student plans cost less than regular plans.','student','https://www.daad.de/en/'),
  ('18 months to find a job','After your degree you can stay and look for work in your field.','student','https://www.make-it-in-germany.com/en/'),
  ('Student discounts','Museums, theatres, cinemas and university canteens.','student','https://www.daad.de/en/')
) AS v(title, description, t, url) WHERE c.code = 'DE';

INSERT INTO public.country_rules (country_id, title, category, description, mandatory_or_prohibited, possible_consequences, is_official, applicable_user_type, official_source_url)
SELECT c.id, v.title, v.category, v.description, v.kind, v.cons, v.official, v.t, 'https://www.make-it-in-germany.com/en/' FROM public.countries c,
(VALUES
  ('Register your address','Residential registration','Within 2 weeks of moving in (called Anmeldung).','mandatory','You can be fined for registering late.',true,'all'),
  ('Validate your transport ticket','Transport','Before boarding. Without one you pay a fine on the spot.','mandatory','A fine on the spot.',true,'all'),
  ('Working more than your visa allows','Immigration and visa','Student limit is 140 full days a year.','prohibited','It can affect your visa.',true,'student'),
  ('Loud noise at night and on Sundays','Noise','Quiet hours: 10 pm to 6 am, and all day Sunday.','prohibited','Complaints from neighbours and possible fines.',false,'all'),
  ('Nazi symbols or Holocaust denial','Public behaviour','A criminal offence, even as a joke.','prohibited','Criminal prosecution.',true,'all'),
  ('Smoking on trains and in stations','Smoking','Also in most indoor public buildings.','prohibited','A fine.',true,'all'),
  ('Cycling on pedestrian paths','Transport','Use the marked bike lane instead.','prohibited','A fine.',true,'all')
) AS v(title, category, description, kind, cons, official, t) WHERE c.code = 'DE';

INSERT INTO public.country_contacts (country_id, kind, title, details, phone)
SELECT c.id, 'emergency', 'Emergency: fire and ambulance', 'Free from any phone, across the EU.', '112' FROM public.countries c WHERE c.code = 'DE';
INSERT INTO public.country_contacts (country_id, kind, title, details, phone)
SELECT c.id, 'emergency', 'Police', 'Free from any phone.', '110' FROM public.countries c WHERE c.code = 'DE';
INSERT INTO public.country_contacts (country_id, home_country_id, kind, title, details, url)
SELECT c.id, h.id, 'embassy', 'Embassy of India, Berlin', 'Help desk for Indian nationals in Germany.', 'https://indianembassyberlin.gov.in' FROM public.countries c, public.countries h WHERE c.code = 'DE' AND h.code = 'IN';