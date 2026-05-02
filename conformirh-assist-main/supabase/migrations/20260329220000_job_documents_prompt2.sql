-- Colonnes pour le pipeline de génération (prompt2) et suivi fin
ALTER TABLE job_documents
  ADD COLUMN IF NOT EXISTS status_message TEXT,
  ADD COLUMN IF NOT EXISTS pdf_url TEXT,
  ADD COLUMN IF NOT EXISTS docx_url TEXT,
  ADD COLUMN IF NOT EXISTS brand_primary_color TEXT,
  ADD COLUMN IF NOT EXISTS brand_secondary_color TEXT,
  ADD COLUMN IF NOT EXISTS generated_at TIMESTAMPTZ;

-- Table optionnelle pour les directives admin (chargeur tolère l'absence de la table)
CREATE TABLE IF NOT EXISTS admin_system_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS website_url TEXT;
