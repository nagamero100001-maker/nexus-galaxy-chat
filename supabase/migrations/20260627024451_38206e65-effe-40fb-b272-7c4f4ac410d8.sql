-- 1. New wallet table holding the sensitive balance.
CREATE TABLE IF NOT EXISTS public.user_wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  np_balance integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.user_wallets TO authenticated;
GRANT ALL ON public.user_wallets TO service_role;

ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own wallet"
  ON public.user_wallets FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins read all wallets"
  ON public.user_wallets FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update wallets"
  ON public.user_wallets FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 2. Backfill from existing profiles, then drop the column.
INSERT INTO public.user_wallets (user_id, np_balance)
SELECT id, COALESCE(np_balance, 0) FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

-- 3. Auto-create wallet on new profile.
CREATE OR REPLACE FUNCTION public.ensure_wallet()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_wallets (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS profiles_ensure_wallet ON public.profiles;
CREATE TRIGGER profiles_ensure_wallet
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.ensure_wallet();

-- 4. Drop sensitive column and dependent view.
DROP VIEW IF EXISTS public.profiles_public;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS np_balance;

-- 5. Restore broad authenticated SELECT on profiles (needed for DMs, rooms, admin lists).
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;

CREATE POLICY "Profiles readable by authenticated"
  ON public.profiles FOR SELECT TO authenticated
  USING (true);