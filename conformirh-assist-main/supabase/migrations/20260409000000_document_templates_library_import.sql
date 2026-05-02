-- Imports bibliothèque entreprise : rattachement au dossier virtuel (ex. comp-rh-{uuid})
ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS library_virtual_folder_id TEXT;

ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS import_storage_path TEXT;

COMMENT ON COLUMN public.document_templates.library_virtual_folder_id IS 'Identifiant dossier VFS (ex. comp-rh-{companyId}) pour la bibliothèque entreprise.';
COMMENT ON COLUMN public.document_templates.import_storage_path IS 'Chemin Storage du fichier source importé (bucket user-references).';
