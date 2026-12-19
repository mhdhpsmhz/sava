-- Allow the additional balanced card density preference.
ALTER TABLE public.sava_user_settings
  DROP CONSTRAINT IF EXISTS sava_user_settings_card_density_check;

ALTER TABLE public.sava_user_settings
  ADD CONSTRAINT sava_user_settings_card_density_check
  CHECK (card_density IN ('comfortable', 'balanced', 'compact'));
