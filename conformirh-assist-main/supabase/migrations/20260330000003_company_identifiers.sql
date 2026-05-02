-- Champs d'identification entreprise (source unique côté companies)
ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS company_neq TEXT,
  ADD COLUMN IF NOT EXISTS company_tvq TEXT,
  ADD COLUMN IF NOT EXISTS company_tps TEXT;
