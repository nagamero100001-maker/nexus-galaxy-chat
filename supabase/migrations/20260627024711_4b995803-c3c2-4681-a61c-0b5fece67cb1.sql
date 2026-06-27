DROP POLICY IF EXISTS "nexus_media read" ON storage.objects;
DROP POLICY IF EXISTS "nexus_media select" ON storage.objects;
DROP POLICY IF EXISTS "nexus_media update" ON storage.objects;

CREATE POLICY "nexus_media owner read"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'nexus-media'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

CREATE POLICY "nexus_media admin read"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'nexus-media'
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "nexus_media owner update"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'nexus-media'
  AND (auth.uid())::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'nexus-media'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);