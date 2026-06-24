
CREATE POLICY "admins insert ledger" ON public.np_ledger FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));
-- Allow admins to grant any perk to any user
CREATE POLICY "admins grant perks" ON public.user_perks FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage user roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
