-- Dossier entreprise « Documents modèles chargés » sous parent virtuel comp-{company_id}
-- (remplace l’ancien sous-dossier par job sous job-{id}).

-- 1. Libellé unifié (ancien nom + éventuelles variantes)
UPDATE public.folders
SET name = 'Documents modèles chargés'
WHERE name IN ('Références & modèles', 'Références & Modèles');

-- 2. Un dossier canonique par entreprise (parent = comp-{id})
INSERT INTO public.folders (user_id, company_id, name, parent_id)
SELECT c.user_id, c.id, 'Documents modèles chargés', 'comp-' || c.id::text
FROM public.companies c
WHERE NOT EXISTS (
  SELECT 1
  FROM public.folders f
  WHERE f.company_id = c.id
    AND f.user_id = c.user_id
    AND f.parent_id = ('comp-' || c.id::text)
    AND f.name = 'Documents modèles chargés'
);

-- 3. Réassigner les documents de référence vers le dossier entreprise
WITH canonical AS (
  SELECT DISTINCT ON (f.company_id, f.user_id) f.id, f.company_id, f.user_id
  FROM public.folders f
  WHERE f.name = 'Documents modèles chargés'
    AND f.parent_id LIKE 'comp-%'
  ORDER BY f.company_id, f.user_id, f.id
)
UPDATE public.user_reference_documents urd
SET folder_id = c.id
FROM canonical c
WHERE urd.company_id = c.company_id
  AND urd.user_id = c.user_id
  AND urd.folder_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.folders old
    WHERE old.id = urd.folder_id
      AND old.parent_id LIKE 'job-%'
  );

-- 4. Supprimer les anciens dossiers sous job-* (sans sous-dossiers applicatifs)
DELETE FROM public.folders f
WHERE f.parent_id LIKE 'job-%'
  AND f.name = 'Documents modèles chargés'
  AND NOT EXISTS (
    SELECT 1 FROM public.folders ch WHERE ch.parent_id = f.id::text
  );

COMMENT ON COLUMN public.user_reference_documents.folder_id IS 'Dossier « Documents modèles chargés » sous comp-{company_id} dans la bibliothèque.';
