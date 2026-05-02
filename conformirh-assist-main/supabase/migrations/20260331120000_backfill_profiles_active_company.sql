-- Renseigne active_company_id pour les profils qui ont des entreprises mais pas d'entreprise active.
-- La plus récente (created_at DESC) est choisie comme défaut.
UPDATE profiles p
SET active_company_id = (
  SELECT id FROM companies
  WHERE user_id = p.id
  ORDER BY created_at DESC
  LIMIT 1
)
WHERE active_company_id IS NULL
  AND EXISTS (
    SELECT 1 FROM companies WHERE user_id = p.id
  );
