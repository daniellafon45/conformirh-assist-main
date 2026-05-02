-- Documents modèle liés à un dossier employé (job) + dossier bibliothèque sous job-{id}

ALTER TABLE public.user_reference_documents
  ADD COLUMN IF NOT EXISTS job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL;

-- UUID du dossier applicatif `folders` (parent = job-{id}) — pas de FK pour compatibilité schémas existants
ALTER TABLE public.user_reference_documents
  ADD COLUMN IF NOT EXISTS folder_id UUID;

CREATE INDEX IF NOT EXISTS idx_user_ref_docs_job_id ON public.user_reference_documents(job_id);
CREATE INDEX IF NOT EXISTS idx_user_ref_docs_folder_id ON public.user_reference_documents(folder_id);

COMMENT ON COLUMN public.user_reference_documents.job_id IS 'Job / dossier employé — modèles uploadés à la création du dossier.';
COMMENT ON COLUMN public.user_reference_documents.folder_id IS 'Dossier « Documents modèles chargés » sous comp-{company_id} (voir migration 20260412000000).';
