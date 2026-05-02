-- Jobs sans company_id : rattacher à l’entreprise active du profil (évite des jobs « invisibles » dans les vues groupées par entreprise).
UPDATE public.jobs j
SET company_id = p.active_company_id
FROM public.profiles p
WHERE j.user_id = p.id
  AND j.company_id IS NULL
  AND p.active_company_id IS NOT NULL;
