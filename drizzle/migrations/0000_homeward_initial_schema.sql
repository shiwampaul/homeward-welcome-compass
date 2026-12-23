CREATE TABLE public.countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  demonym text NOT NULL,
  currency_code text NOT NULL,
  language_name text NOT NULL,
  language_code text NOT NULL,
  lat double precision,
  lng double precision
);
GRANT SELECT ON public.countries TO authenticated;
GRANT ALL ON public.countries TO service_role;
ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read countries" ON public.countries FOR SELECT TO authenticated USING (true);

CREATE TABLE public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE,
  full_name text NOT NULL,
  email text NOT NULL DEFAULT '',
  mobile_number text NOT NULL,
  mobile_verified boolean NOT NULL DEFAULT false,
  home_country_id uuid NOT NULL,
  destination_country_id uuid NOT NULL,
  current_city text NOT NULL,
  user_type text NOT NULL CHECK (user_type IN ('student','worker')),
  university_name text,
  company_name text,
  university_workplace_lat double precision,
  university_workplace_lng double precision,
  preferred_language text NOT NULL DEFAULT 'English',
  profile_picture text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_home_country_id_fkey FOREIGN KEY (home_country_id) REFERENCES public.countries(id),
  CONSTRAINT users_destination_country_id_fkey FOREIGN KEY (destination_country_id) REFERENCES public.countries(id)
);
CREATE INDEX users_home_country_id_idx ON public.users (home_country_id);
CREATE INDEX users_destination_country_id_idx ON public.users (destination_country_id);
CREATE INDEX users_email_lower_idx ON public.users (lower(email));
GRANT SELECT ON public.users TO authenticated;
GRANT INSERT (auth_user_id, full_name, email, mobile_number, home_country_id, destination_country_id, current_city, user_type, university_name, company_name, university_workplace_lat, university_workplace_lng, preferred_language, profile_picture) ON public.users TO authenticated;
GRANT UPDATE (full_name, mobile_number, home_country_id, destination_country_id, current_city, user_type, university_name, company_name, university_workplace_lat, university_workplace_lng, preferred_language, updated_at) ON public.users TO authenticated;
GRANT ALL ON public.users TO service_role;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own profile" ON public.users FOR SELECT TO authenticated USING (auth_user_id = (select auth.uid()));
CREATE POLICY "Users can create own profile" ON public.users FOR INSERT TO authenticated WITH CHECK (auth_user_id = (select auth.uid()));
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE TO authenticated USING (auth_user_id = (select auth.uid())) WITH CHECK (auth_user_id = (select auth.uid()));

CREATE TABLE public.user_languages (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  language text NOT NULL,
  PRIMARY KEY (user_id, language)
);
GRANT SELECT, INSERT, DELETE ON public.user_languages TO authenticated;
GRANT ALL ON public.user_languages TO service_role;
ALTER TABLE public.user_languages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own languages" ON public.user_languages FOR SELECT TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users can add own languages" ON public.user_languages FOR INSERT TO authenticated WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users can remove own languages" ON public.user_languages FOR DELETE TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));

CREATE TABLE public.provider_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid NOT NULL REFERENCES public.countries(id),
  service_type text NOT NULL CHECK (service_type IN ('club','restaurant','room')),
  service_name text NOT NULL,
  owner_name text,
  email text,
  mobile_number text,
  address text NOT NULL,
  city text NOT NULL,
  house_number text,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX provider_listings_country_type_idx ON public.provider_listings (country_id, service_type);
GRANT SELECT ON public.provider_listings TO authenticated;
GRANT ALL ON public.provider_listings TO service_role;
ALTER TABLE public.provider_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read listings" ON public.provider_listings FOR SELECT TO authenticated USING (true);

CREATE TABLE public.clubs (
  listing_id uuid PRIMARY KEY REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  entry_fee numeric,
  opening_time time,
  closing_time time,
  days_open text[] NOT NULL DEFAULT '{}',
  description text,
  photos text[] NOT NULL DEFAULT '{}',
  country_communities_served text[] NOT NULL DEFAULT '{}',
  visitor_demographics jsonb
);
GRANT SELECT ON public.clubs TO authenticated;
GRANT ALL ON public.clubs TO service_role;
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read clubs" ON public.clubs FOR SELECT TO authenticated USING (true);

CREATE TABLE public.restaurants (
  listing_id uuid PRIMARY KEY REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  cuisine_country text,
  food_categories text[] NOT NULL DEFAULT '{}',
  menu jsonb,
  price_range_min numeric,
  price_range_max numeric,
  vegetarian_available boolean NOT NULL DEFAULT false,
  halal_available boolean NOT NULL DEFAULT false,
  other_dietary_options text[] NOT NULL DEFAULT '{}',
  opening_time time,
  closing_time time,
  photos text[] NOT NULL DEFAULT '{}',
  communities_served text[] NOT NULL DEFAULT '{}',
  description text
);
GRANT SELECT ON public.restaurants TO authenticated;
GRANT ALL ON public.restaurants TO service_role;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read restaurants" ON public.restaurants FOR SELECT TO authenticated USING (true);

CREATE TABLE public.rooms (
  listing_id uuid PRIMARY KEY REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  room_type text NOT NULL CHECK (room_type IN ('private','shared','pg','studio')),
  monthly_rent numeric NOT NULL,
  security_deposit numeric,
  currency_code text NOT NULL DEFAULT 'EUR',
  available_rooms integer NOT NULL DEFAULT 0,
  total_residents integer,
  country_communities_accepted text[] NOT NULL DEFAULT '{}',
  facilities text[] NOT NULL DEFAULT '{}',
  description text,
  photos text[] NOT NULL DEFAULT '{}',
  available_from date
);
GRANT SELECT ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read rooms" ON public.rooms FOR SELECT TO authenticated USING (true);

CREATE TABLE public.saved_listings (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);
CREATE INDEX saved_listings_listing_id_idx ON public.saved_listings (listing_id);
GRANT SELECT, INSERT, DELETE ON public.saved_listings TO authenticated;
GRANT ALL ON public.saved_listings TO service_role;
ALTER TABLE public.saved_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own saved listings" ON public.saved_listings FOR SELECT TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users can save listings" ON public.saved_listings FOR INSERT TO authenticated WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));
CREATE POLICY "Users can unsave listings" ON public.saved_listings FOR DELETE TO authenticated USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.provider_listings(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('incorrect_info','suspicious','closed','other')),
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_reporter_id_idx ON public.reports (reporter_id);
CREATE INDEX reports_listing_id_idx ON public.reports (listing_id);
GRANT INSERT ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can file reports as themselves" ON public.reports FOR INSERT TO authenticated WITH CHECK (reporter_id IN (SELECT id FROM public.users WHERE auth_user_id = (select auth.uid())));

-- Links an imported (not yet claimed) profile to a sign-in whose email was proven by the sign-in method.
CREATE FUNCTION public.claim_legacy_profile(_auth_user_id uuid, _email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _match_count integer;
  _profile_id uuid;
BEGIN
  IF _auth_user_id IS NULL OR _email IS NULL OR btrim(_email) = '' THEN
    RETURN NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM public.users WHERE auth_user_id = _auth_user_id) THEN
    RETURN NULL;
  END IF;
  SELECT count(*) INTO _match_count FROM public.users
    WHERE auth_user_id IS NULL AND lower(email) = lower(btrim(_email));
  IF _match_count <> 1 THEN
    RETURN NULL;
  END IF;
  UPDATE public.users SET auth_user_id = _auth_user_id, updated_at = now()
    WHERE auth_user_id IS NULL AND lower(email) = lower(btrim(_email))
    RETURNING id INTO _profile_id;
  RETURN _profile_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_legacy_profile(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_legacy_profile(uuid, text) TO service_role;

INSERT INTO public.countries (code, name, demonym, currency_code, language_name, language_code, lat, lng) VALUES
  ('DE','Germany','German','EUR','German','de',51.1657,10.4515),
  ('GB','United Kingdom','British','GBP','English','en',55.3781,-3.4360),
  ('US','United States','American','USD','English','en',39.8283,-98.5795),
  ('CA','Canada','Canadian','CAD','English','en',56.1304,-106.3468),
  ('AU','Australia','Australian','AUD','English','en',-25.2744,133.7751),
  ('FR','France','French','EUR','French','fr',46.2276,2.2137),
  ('NL','Netherlands','Dutch','EUR','Dutch','nl',52.1326,5.2913),
  ('IE','Ireland','Irish','EUR','English','en',53.1424,-7.6921),
  ('ES','Spain','Spanish','EUR','Spanish','es',40.4637,-3.7492),
  ('IT','Italy','Italian','EUR','Italian','it',41.8719,12.5674),
  ('PT','Portugal','Portuguese','EUR','Portuguese','pt',39.3999,-8.2245),
  ('SE','Sweden','Swedish','SEK','Swedish','sv',60.1282,18.6435),
  ('CH','Switzerland','Swiss','CHF','German','de',46.8182,8.2275),
  ('AT','Austria','Austrian','EUR','German','de',47.5162,14.5501),
  ('BE','Belgium','Belgian','EUR','Dutch','nl',50.5039,4.4699),
  ('PL','Poland','Polish','PLN','Polish','pl',51.9194,19.1451),
  ('NZ','New Zealand','New Zealander','NZD','English','en',-40.9006,174.8860),
  ('SG','Singapore','Singaporean','SGD','English','en',1.3521,103.8198),
  ('AE','United Arab Emirates','Emirati','AED','Arabic','ar',23.4241,53.8478),
  ('JP','Japan','Japanese','JPY','Japanese','ja',36.2048,138.2529),
  ('KR','South Korea','South Korean','KRW','Korean','ko',35.9078,127.7669),
  ('IN','India','Indian','INR','Hindi','hi',20.5937,78.9629),
  ('PK','Pakistan','Pakistani','PKR','Urdu','ur',30.3753,69.3451),
  ('BD','Bangladesh','Bangladeshi','BDT','Bengali','bn',23.6850,90.3563),
  ('NP','Nepal','Nepali','NPR','Nepali','ne',28.3949,84.1240),
  ('LK','Sri Lanka','Sri Lankan','LKR','Sinhala','si',7.8731,80.7718),
  ('CN','China','Chinese','CNY','Mandarin','zh',35.8617,104.1954),
  ('VN','Vietnam','Vietnamese','VND','Vietnamese','vi',14.0583,108.2772),
  ('PH','Philippines','Filipino','PHP','Filipino','fil',12.8797,121.7740),
  ('ID','Indonesia','Indonesian','IDR','Indonesian','id',-0.7893,113.9213),
  ('TR','Turkey','Turkish','TRY','Turkish','tr',38.9637,35.2433),
  ('NG','Nigeria','Nigerian','NGN','English','en',9.0820,8.6753),
  ('GH','Ghana','Ghanaian','GHS','English','en',7.9465,-1.0232),
  ('KE','Kenya','Kenyan','KES','Swahili','sw',-0.0236,37.9062),
  ('ZA','South Africa','South African','ZAR','English','en',-30.5595,22.9375),
  ('EG','Egypt','Egyptian','EGP','Arabic','ar',26.8206,30.8025),
  ('MA','Morocco','Moroccan','MAD','Arabic','ar',31.7917,-7.0926),
  ('BR','Brazil','Brazilian','BRL','Portuguese','pt',-14.2350,-51.9253),
  ('MX','Mexico','Mexican','MXN','Spanish','es',23.6345,-102.5528),
  ('CO','Colombia','Colombian','COP','Spanish','es',4.5709,-74.2973),
  ('AR','Argentina','Argentinian','ARS','Spanish','es',-38.4161,-63.6167),
  ('IR','Iran','Iranian','IRR','Persian','fa',32.4279,53.6880),
  ('UA','Ukraine','Ukrainian','UAH','Ukrainian','uk',48.3794,31.1656),
  ('SY','Syria','Syrian','SYP','Arabic','ar',34.8021,38.9968);