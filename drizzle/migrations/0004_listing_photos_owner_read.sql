DROP POLICY IF EXISTS "Signed-in users view listing photos" ON storage.objects;
CREATE POLICY "Users view own listing photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'listing-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);