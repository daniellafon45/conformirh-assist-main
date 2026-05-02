ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS interface_language TEXT DEFAULT 'fr_qc'
    CHECK (interface_language IN ('fr_qc', 'en_ca')),
  ADD COLUMN IF NOT EXISTS theme_color TEXT DEFAULT '#1A1A2E',
  ADD COLUMN IF NOT EXISTS theme_preset TEXT DEFAULT 'NOIR';

