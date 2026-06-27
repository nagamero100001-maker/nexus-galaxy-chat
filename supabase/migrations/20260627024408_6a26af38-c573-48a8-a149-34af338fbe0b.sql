DROP POLICY IF EXISTS "Profiles viewable by authenticated" ON public.profiles;

CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Admins can read all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Recreate the public view as SECURITY DEFINER (default) so it can expose
-- non-sensitive columns to all callers, bypassing the strict base-table RLS.
DROP VIEW IF EXISTS public.profiles_public;

CREATE VIEW public.profiles_public AS
SELECT id, username, display_name, avatar_url, custom_color, created_at
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO anon, authenticated;