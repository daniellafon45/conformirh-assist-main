-- Exports PDF/DOCX dans user-references/exports/{user_id}/...
-- Nécessite le bucket "user-references" (créé dans le dashboard si absent).

DROP POLICY IF EXISTS "exports_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "exports_select_own" ON storage.objects;
DROP POLICY IF EXISTS "exports_update_own" ON storage.objects;
DROP POLICY IF EXISTS "exports_delete_own" ON storage.objects;

CREATE POLICY "exports_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'user-references'
  AND (storage.foldername(name))[1] = 'exports'
  AND (storage.foldername(name))[2] = (auth.uid())::text
);

CREATE POLICY "exports_select_own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'user-references'
  AND (storage.foldername(name))[1] = 'exports'
  AND (storage.foldername(name))[2] = (auth.uid())::text
);

CREATE POLICY "exports_update_own"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'user-references'
  AND (storage.foldername(name))[1] = 'exports'
  AND (storage.foldername(name))[2] = (auth.uid())::text
);

CREATE POLICY "exports_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'user-references'
  AND (storage.foldername(name))[1] = 'exports'
  AND (storage.foldername(name))[2] = (auth.uid())::text
);
