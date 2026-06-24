
-- =========================================================
-- ROLES
-- =========================================================
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "roles readable by signed-in users" ON public.user_roles FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Replace handle_new_user to also grant role (admin for the designated email)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  base_username TEXT;
  final_username TEXT;
  suffix INT := 0;
BEGIN
  base_username := lower(regexp_replace(
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    '[^a-z0-9_]', '', 'g'
  ));
  IF length(base_username) < 3 THEN base_username := 'user' || substr(NEW.id::text, 1, 6); END IF;
  IF length(base_username) > 20 THEN base_username := substr(base_username, 1, 20); END IF;
  final_username := base_username;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  END LOOP;

  INSERT INTO public.profiles (id, username, display_name)
  VALUES (NEW.id, final_username, COALESCE(NEW.raw_user_meta_data->>'display_name', final_username));

  IF lower(NEW.email) = 'nagamero1.00001@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Allow admins to update any profile (for grants/badges/balance via ledger)
CREATE POLICY "admins update any profile" ON public.profiles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- DMS
-- =========================================================
CREATE TABLE public.dm_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_a < user_b),
  UNIQUE (user_a, user_b)
);
GRANT SELECT, INSERT ON public.dm_threads TO authenticated;
GRANT ALL ON public.dm_threads TO service_role;
ALTER TABLE public.dm_threads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "thread participants read" ON public.dm_threads FOR SELECT TO authenticated
  USING (auth.uid() IN (user_a, user_b));
CREATE POLICY "users create own threads" ON public.dm_threads FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IN (user_a, user_b));

CREATE TABLE public.dm_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.dm_threads(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX dm_messages_thread_idx ON public.dm_messages(thread_id, created_at);
GRANT SELECT, INSERT ON public.dm_messages TO authenticated;
GRANT ALL ON public.dm_messages TO service_role;
ALTER TABLE public.dm_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants read messages" ON public.dm_messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.dm_threads t WHERE t.id = thread_id AND auth.uid() IN (t.user_a, t.user_b)));
CREATE POLICY "participants send messages" ON public.dm_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.dm_threads t WHERE t.id = thread_id AND auth.uid() IN (t.user_a, t.user_b)
  ));

ALTER PUBLICATION supabase_realtime ADD TABLE public.dm_messages;

-- =========================================================
-- ROOMS
-- =========================================================
CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  topic text,
  is_live boolean NOT NULL DEFAULT true,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rooms readable" ON public.rooms FOR SELECT TO authenticated USING (true);
CREATE POLICY "host creates room" ON public.rooms FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());
CREATE POLICY "host updates room" ON public.rooms FOR UPDATE TO authenticated USING (host_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- Enforce 1 room per host per day
CREATE OR REPLACE FUNCTION public.enforce_room_daily_limit()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.rooms
    WHERE host_id = NEW.host_id AND started_at::date = (now() AT TIME ZONE 'UTC')::date
  ) THEN
    RAISE EXCEPTION 'Daily room limit reached (1 per day).';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER rooms_daily_limit BEFORE INSERT ON public.rooms
FOR EACH ROW EXECUTE FUNCTION public.enforce_room_daily_limit();

CREATE TABLE public.room_participants (
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz,
  PRIMARY KEY (room_id, user_id)
);
GRANT SELECT, INSERT, UPDATE ON public.room_participants TO authenticated;
GRANT ALL ON public.room_participants TO service_role;
ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants readable" ON public.room_participants FOR SELECT TO authenticated USING (true);
CREATE POLICY "user joins room" ON public.room_participants FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "user updates own participation" ON public.room_participants FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- =========================================================
-- POLLS
-- =========================================================
CREATE TABLE public.polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  options jsonb NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.polls TO authenticated;
GRANT ALL ON public.polls TO service_role;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "polls readable" ON public.polls FOR SELECT TO authenticated USING (true);
CREATE POLICY "admins manage polls" ON public.polls FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.enforce_active_poll_cap()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.is_active AND (SELECT count(*) FROM public.polls WHERE is_active) >= 10 THEN
    RAISE EXCEPTION 'Maximum of 10 active polls reached.';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER polls_active_cap BEFORE INSERT OR UPDATE ON public.polls
FOR EACH ROW EXECUTE FUNCTION public.enforce_active_poll_cap();

CREATE TABLE public.poll_votes (
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  option_index int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);
GRANT SELECT, INSERT ON public.poll_votes TO authenticated;
GRANT ALL ON public.poll_votes TO service_role;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "votes readable" ON public.poll_votes FOR SELECT TO authenticated USING (true);
CREATE POLICY "user casts own vote" ON public.poll_votes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- =========================================================
-- QOTD
-- =========================================================
CREATE TABLE public.qotd_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body text NOT NULL,
  asker_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ai_score numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'submitted', -- submitted|featured|closed
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.qotd_questions TO authenticated;
GRANT UPDATE ON public.qotd_questions TO authenticated;
GRANT ALL ON public.qotd_questions TO service_role;
ALTER TABLE public.qotd_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "qotd readable" ON public.qotd_questions FOR SELECT TO authenticated USING (true);
CREATE POLICY "users submit questions" ON public.qotd_questions FOR INSERT TO authenticated WITH CHECK (asker_id = auth.uid());
CREATE POLICY "admins update qotd" ON public.qotd_questions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.qotd_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.qotd_questions(id) ON DELETE CASCADE,
  responder_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  votes int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.qotd_answers TO authenticated;
GRANT ALL ON public.qotd_answers TO service_role;
ALTER TABLE public.qotd_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "answers readable" ON public.qotd_answers FOR SELECT TO authenticated USING (true);
CREATE POLICY "users post answers" ON public.qotd_answers FOR INSERT TO authenticated WITH CHECK (responder_id = auth.uid());

-- =========================================================
-- NP LEDGER
-- =========================================================
CREATE TABLE public.np_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta int NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX np_ledger_user_idx ON public.np_ledger(user_id, created_at DESC);
GRANT SELECT ON public.np_ledger TO authenticated;
GRANT ALL ON public.np_ledger TO service_role;
ALTER TABLE public.np_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user reads own ledger" ON public.np_ledger FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.apply_ledger_to_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.profiles SET np_balance = np_balance + NEW.delta WHERE id = NEW.user_id;
  RETURN NEW;
END; $$;
CREATE TRIGGER ledger_updates_balance AFTER INSERT ON public.np_ledger
FOR EACH ROW EXECUTE FUNCTION public.apply_ledger_to_profile();

-- =========================================================
-- PRIME PERKS
-- =========================================================
CREATE TABLE public.prime_perks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  cost_np int NOT NULL,
  category text NOT NULL,
  prime_only boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.prime_perks TO authenticated;
GRANT ALL ON public.prime_perks TO service_role;
ALTER TABLE public.prime_perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "perks readable" ON public.prime_perks FOR SELECT TO authenticated USING (true);
CREATE POLICY "admins manage perks" ON public.prime_perks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.user_perks (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  perk_id uuid NOT NULL REFERENCES public.prime_perks(id) ON DELETE CASCADE,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, perk_id)
);
GRANT SELECT, INSERT ON public.user_perks TO authenticated;
GRANT ALL ON public.user_perks TO service_role;
ALTER TABLE public.user_perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user reads own perks" ON public.user_perks FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- Seed perk catalog
INSERT INTO public.prime_perks (slug, name, description, cost_np, category, prime_only) VALUES
  ('custom_color', 'Custom message color', 'Pick any color for your chat text.', 1500, 'cosmetic', true),
  ('animated_avatar', 'Animated avatar', 'Use GIF avatars across Nexus.', 2000, 'cosmetic', true),
  ('badge_pioneer', 'Pioneer badge', 'Show off your early-member badge.', 1000, 'badge', false),
  ('badge_curator', 'Curator badge', 'For top question-of-the-day voters.', 1500, 'badge', false),
  ('sfx_pack', 'Chat sound effects', 'Unlock the full SFX pack in DMs.', 1200, 'audio', true),
  ('hd_uploads', 'HD media uploads', 'Send full-quality images and video.', 1800, 'utility', true),
  ('theme_velvet', 'Velvet theme', 'Apply the Midnight Velvet app theme.', 2500, 'theme', true);
