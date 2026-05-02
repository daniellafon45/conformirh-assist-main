ALTER TABLE public.profiles
  ALTER COLUMN theme_color SET DEFAULT '#1A1A2E',
  ALTER COLUMN theme_preset SET DEFAULT 'NOIR';

UPDATE public.profiles
SET
  theme_color = '#1A1A2E',
  theme_preset = 'NOIR'
WHERE
  theme_color IS NULL
  OR theme_color = ''
  OR theme_preset IS NULL
  OR theme_preset = '';

UPDATE public.profiles
SET
  theme_color = '#1A1A2E',
  theme_preset = 'NOIR'
WHERE email = 'demo@conformirh.com';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'valid_theme_preset'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT valid_theme_preset CHECK (
        theme_preset IN ('BLEU', 'ROSE', 'VIOLET', 'VERT', 'ORANGE', 'NOIR', 'GRIS', 'PERSO')
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'valid_theme_color'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT valid_theme_color CHECK (theme_color ~ '^#[0-9A-Fa-f]{6}$');
  END IF;
END $$;

