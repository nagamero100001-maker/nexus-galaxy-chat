
CREATE POLICY "nexus media authenticated read" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'nexus-media');
CREATE POLICY "nexus media authenticated insert" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'nexus-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "nexus media owner delete" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'nexus-media' AND auth.uid()::text = (storage.foldername(name))[1]);
