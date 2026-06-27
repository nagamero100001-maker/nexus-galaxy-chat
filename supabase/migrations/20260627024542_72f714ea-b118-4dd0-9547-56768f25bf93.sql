CREATE OR REPLACE FUNCTION public.apply_ledger_to_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.user_wallets (user_id, np_balance, updated_at)
  VALUES (NEW.user_id, NEW.delta, now())
  ON CONFLICT (user_id) DO UPDATE
    SET np_balance = public.user_wallets.np_balance + NEW.delta,
        updated_at = now();
  RETURN NEW;
END; $$;