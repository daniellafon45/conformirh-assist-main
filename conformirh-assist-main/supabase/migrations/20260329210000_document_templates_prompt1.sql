-- Prompt 1 — colonnes modèles système + RLS document_templates
ALTER TABLE document_templates
  ADD COLUMN IF NOT EXISTS is_system_template    BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS admin_template_id     UUID REFERENCES document_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS content_markdown      TEXT,
  ADD COLUMN IF NOT EXISTS tiptap_json           JSONB,
  ADD COLUMN IF NOT EXISTS layout_type           TEXT DEFAULT 'generic',
  ADD COLUMN IF NOT EXISTS is_mandatory          BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS law_reference         TEXT,
  ADD COLUMN IF NOT EXISTS law_note              TEXT,
  ADD COLUMN IF NOT EXISTS brand_primary_color   TEXT,
  ADD COLUMN IF NOT EXISTS brand_secondary_color TEXT,
  ADD COLUMN IF NOT EXISTS header_left           TEXT,
  ADD COLUMN IF NOT EXISTS header_center         TEXT,
  ADD COLUMN IF NOT EXISTS header_right          TEXT,
  ADD COLUMN IF NOT EXISTS footer_left           TEXT,
  ADD COLUMN IF NOT EXISTS footer_center         TEXT,
  ADD COLUMN IF NOT EXISTS footer_right          TEXT,
  ADD COLUMN IF NOT EXISTS header_separator      TEXT DEFAULT 'thick',
  ADD COLUMN IF NOT EXISTS footer_separator      TEXT DEFAULT 'thin',
  ADD COLUMN IF NOT EXISTS logo_url              TEXT,
  ADD COLUMN IF NOT EXISTS dynamic_parts_applied BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS generated_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS version               INTEGER DEFAULT 1;

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "No delete system templates" ON document_templates;
DROP POLICY IF EXISTS "Users update own templates only" ON document_templates;
DROP POLICY IF EXISTS "Everyone reads system templates" ON document_templates;

CREATE POLICY "No delete system templates"
ON document_templates FOR DELETE
USING (is_system_template = false AND auth.uid() = user_id);

CREATE POLICY "Users update own templates only"
ON document_templates FOR UPDATE
USING (is_system_template = false AND auth.uid() = user_id);

CREATE POLICY "Everyone reads system templates"
ON document_templates FOR SELECT
USING (is_system_template = true OR auth.uid() = user_id);
