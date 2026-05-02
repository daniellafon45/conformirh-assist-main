-- Autoriser plusieurs entreprises par utilisateur
-- La contrainte UNIQUE(user_id) limitait à 1 entreprise par compte.
DROP INDEX IF EXISTS companies_user_id_key;
ALTER TABLE companies DROP CONSTRAINT IF EXISTS companies_user_id_key;

-- Contrainte de remplacement : un utilisateur ne peut pas avoir deux entreprises avec le même nom
ALTER TABLE companies
  DROP CONSTRAINT IF EXISTS companies_user_id_name_key;

ALTER TABLE companies
  ADD CONSTRAINT companies_user_id_name_key UNIQUE (user_id, name);
