-- Add company_id to user_ai_preferences so each company can have its own AI personalization
ALTER TABLE user_ai_preferences
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- Add company_id to user_reference_documents so reference docs can be scoped per company
ALTER TABLE user_reference_documents
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- Index for faster per-company lookups
CREATE INDEX IF NOT EXISTS idx_user_ai_prefs_company ON user_ai_preferences(user_id, company_id);
CREATE INDEX IF NOT EXISTS idx_user_ref_docs_company ON user_reference_documents(user_id, company_id);
