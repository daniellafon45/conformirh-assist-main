-- Langue d'interface : défaut, nettoyage NULL/vides, contrainte CHECK

ALTER TABLE public.profiles
  ALTER COLUMN interface_language SET DEFAULT 'fr_qc';

UPDATE public.profiles
SET interface_language = 'fr_qc'
WHERE interface_language IS NULL
   OR TRIM(interface_language) = '';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS valid_interface_language;

ALTER TABLE public.profiles
  ADD CONSTRAINT valid_interface_language
  CHECK (interface_language IN ('fr_qc', 'en_ca'));
