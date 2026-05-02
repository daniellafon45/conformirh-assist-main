ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS first_job_created BOOLEAN DEFAULT false;

