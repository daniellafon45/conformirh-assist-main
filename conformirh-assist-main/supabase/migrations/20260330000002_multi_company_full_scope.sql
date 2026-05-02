-- MULTI-ENTREPRISES: liaisons DB complètes

-- companies: autoriser plusieurs entreprises par user
DROP INDEX IF EXISTS companies_user_id_key;
ALTER TABLE companies DROP CONSTRAINT IF EXISTS companies_user_id_key;
ALTER TABLE companies DROP CONSTRAINT IF EXISTS companies_user_id_name_key;
ALTER TABLE companies
  ADD CONSTRAINT companies_user_id_name_key UNIQUE (user_id, name);

-- jobs must belong to a company
ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- templates scoped to company
ALTER TABLE document_templates
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- AI prefs per company
ALTER TABLE user_ai_preferences
  DROP CONSTRAINT IF EXISTS user_ai_preferences_user_id_key;
ALTER TABLE user_ai_preferences
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE user_ai_preferences
  DROP CONSTRAINT IF EXISTS user_ai_preferences_user_company_key;
ALTER TABLE user_ai_preferences
  ADD CONSTRAINT user_ai_preferences_user_company_key UNIQUE (user_id, company_id);

-- reference docs scoped to company
ALTER TABLE user_reference_documents
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- clauses scoped to company
ALTER TABLE user_custom_clauses
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- library folders per company
CREATE TABLE IF NOT EXISTS library_company_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  folder_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, company_id)
);

-- profile active company (UX context)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS active_company_id UUID REFERENCES companies(id) ON DELETE SET NULL;

-- helpful indexes
CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_doc_templates_company_id ON document_templates(company_id);
CREATE INDEX IF NOT EXISTS idx_ref_docs_company_id ON user_reference_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_clauses_company_id ON user_custom_clauses(company_id);

-- RLS
ALTER TABLE user_ai_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own data only" ON user_ai_preferences;
CREATE POLICY "Own data only" ON user_ai_preferences
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE user_reference_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own data only" ON user_reference_documents;
CREATE POLICY "Own data only" ON user_reference_documents
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE user_custom_clauses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own data only" ON user_custom_clauses;
CREATE POLICY "Own data only" ON user_custom_clauses
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE library_company_folders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own library folders" ON library_company_folders;
CREATE POLICY "Own library folders" ON library_company_folders
  FOR ALL USING (auth.uid() = user_id);
