-- Permettre aux utilisateurs authentifiés d'insérer leur propre ligne profiles
-- (upsert PostgREST / cas sans trigger). Complète « Users update own profile ».

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;

CREATE POLICY "Users insert own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
