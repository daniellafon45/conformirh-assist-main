-- RLS sur les prompts système : lecture des lignes actives pour tout utilisateur authentifié
-- (pipeline de génération), CRUD complet réservé aux profils admin.

ALTER TABLE public.admin_system_prompts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_active_admin_system_prompts" ON public.admin_system_prompts;
DROP POLICY IF EXISTS "admin_all_admin_system_prompts" ON public.admin_system_prompts;

CREATE POLICY "read_active_admin_system_prompts"
ON public.admin_system_prompts
FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "admin_all_admin_system_prompts"
ON public.admin_system_prompts
FOR ALL
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);
