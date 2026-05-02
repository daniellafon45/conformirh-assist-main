ALTER TABLE document_templates
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_user_created BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES job_documents(id) ON DELETE SET NULL;

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read templates" ON document_templates;
DROP POLICY IF EXISTS "Insert own templates" ON document_templates;
DROP POLICY IF EXISTS "Update own templates" ON document_templates;
DROP POLICY IF EXISTS "Delete own templates" ON document_templates;
DROP POLICY IF EXISTS "No delete system templates" ON document_templates;
DROP POLICY IF EXISTS "Users update own templates only" ON document_templates;
DROP POLICY IF EXISTS "Everyone reads system templates" ON document_templates;

CREATE POLICY "Read templates"
ON document_templates FOR SELECT
USING (
  is_system_template = true
  OR (is_system_template = false AND auth.uid() = user_id)
);

CREATE POLICY "Insert own templates"
ON document_templates FOR INSERT
WITH CHECK (
  is_system_template = false AND auth.uid() = user_id
);

CREATE POLICY "Update own templates"
ON document_templates FOR UPDATE
USING (
  is_system_template = false AND auth.uid() = user_id
);

CREATE POLICY "Delete own templates"
ON document_templates FOR DELETE
USING (
  is_system_template = false AND auth.uid() = user_id
);

