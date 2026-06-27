DROP POLICY IF EXISTS "votes readable" ON public.poll_votes;

CREATE POLICY "user reads own vote"
  ON public.poll_votes FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "admins read all votes"
  ON public.poll_votes FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.poll_vote_counts(p_poll_id uuid)
RETURNS TABLE(option_index integer, votes bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT option_index, COUNT(*)::bigint
  FROM public.poll_votes
  WHERE poll_id = p_poll_id
  GROUP BY option_index;
$$;

REVOKE ALL ON FUNCTION public.poll_vote_counts(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.poll_vote_counts(uuid) TO authenticated;