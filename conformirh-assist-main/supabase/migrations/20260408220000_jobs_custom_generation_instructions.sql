-- Instructions IA spécifiques au dossier (nouveau job / étape documents)
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS custom_generation_instructions TEXT;
