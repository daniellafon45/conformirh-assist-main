-- Promote existing demo account to admin role (obligatoire pour /admin et les politiques
-- « Admins read all * » de 20260403140000_admin_select_profiles_tenants_role_check.sql).
-- Nécessite que l'utilisateur existe déjà dans auth.users.
UPDATE profiles p
SET role = 'admin'
FROM auth.users u
WHERE p.id = u.id
  AND lower(u.email) = 'demo@conformirh.com';

