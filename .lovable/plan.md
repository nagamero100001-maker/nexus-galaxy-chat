# Make Nexus Fully Functional

Goal: turn the current mock shell into a real, working app — email auth, persistent DMs/rooms/polls/QOTD, admin panel gated to `nagamero1.00001@gmail.com`, branded logo, and no seeded demo users (Julian, Lyra, etc.).

## 1. Auth (Lovable Cloud)

- Enable email/password + Google sign-in on the auth screen.
- New route `/auth` with sign-in / sign-up tabs. Username chosen at signup (stored via existing `profiles` table + `handle_new_user` trigger — already in place).
- Wrap all app routes (`/dms`, `/rooms`, `/activities`, `/polls`, `/rewards`, `/prime`, `/admin`) under `src/routes/_authenticated/` so the integration-managed gate redirects to `/auth`.
- Landing (`/`) becomes a public marketing page with "Enter Nexus" CTA → `/auth`.
- Sign-out hygiene in the sidebar profile menu.

## 2. Admin role

- New migration: `app_role` enum (`admin`, `user`), `user_roles` table + grants + RLS, `has_role(uuid, app_role)` SECURITY DEFINER function.
- Trigger on new user: if `email = 'nagamero1.00001@gmail.com'`, insert `admin` role automatically. All others get `user`.
- New `/admin` route gated by `has_role(auth.uid(),'admin')`. Panel includes:
  - Create/edit/close polls (max 10 active)
  - Pick "Question of the Day" + close previous
  - Award/deduct NP from any user
  - Grant/revoke Prime + badges
  - View user list, ban/unban
- Sidebar shows the "Admin" link only when the user has the admin role.

## 3. Database schema (one migration, with GRANTs + RLS)

Tables to add:
- `user_roles` (as above)
- `dm_threads` (id, user_a, user_b, created_at) — unique pair
- `dm_messages` (id, thread_id, sender_id, body, attachments jsonb, created_at)
- `rooms` (id, host_id, title, topic, started_at, ended_at, is_live) — one active room per host per day enforced by trigger
- `room_participants` (room_id, user_id, joined_at, left_at)
- `polls` (id, question, options jsonb, created_by, is_active, created_at) — admin-only insert; cap 10 active via trigger
- `poll_votes` (poll_id, user_id, option_index) PK on (poll_id, user_id)
- `qotd_questions` (id, body, asker_id, target_id nullable, status, ai_score, created_at)
- `qotd_answers` (id, question_id, responder_id, body, votes, created_at)
- `np_ledger` (id, user_id, delta, reason, created_at) — drives `profiles.np_balance` via trigger
- `prime_perks` (table of cosmetics) + `user_perks` (owned)

All public-schema tables get `GRANT` + RLS as required. User-owned writes scoped to `auth.uid()`; admin overrides via `has_role`.

## 4. Realtime + media

- Realtime channels for `dm_messages` (per thread) and `polls`/`qotd_*`.
- Storage bucket `nexus-media` (public read, authenticated upload) for images, gifs, videos, files in DMs.
- Calls: keep the in-DM call UI but make it a presence-only "call lobby" (full WebRTC is out of scope of this pass — surfaced clearly as "voice chat (beta)" using Supabase Realtime presence for who's in the call). Same for Rooms.

## 5. Frontend rewiring

- Delete `src/lib/nexus-data.ts` mock module.
- Replace each route's mock state with TanStack Query + `createServerFn` calls (DMs, rooms, polls, QOTD, rewards, prime, admin).
- Remove seeded characters (Julian, Lyra, Aiko, etc.) everywhere.
- Empty states ("No conversations yet — search a username to start a DM").
- User search by username for starting DMs.

## 6. Branding / logo

- Generate a Nexus logo (purple velvet glass aesthetic, hexagonal "N" mark) as an asset.
- Use it in: sidebar header, `/auth` page, favicon, OG image, and `<title>`.
- Update root `head()` with proper title, description, og tags.

## 7. NP + Prime economy (server-enforced)

- Server fns: `awardPoints`, `spendPoints`, `purchasePerk`, `submitQotdAnswer`, `voteQotdAnswer`, `castPollVote`.
- All balance changes go through `np_ledger`; client never trusts a balance number.
- Daily caps + cooldowns enforced server-side.

## Technical notes
- Stack: TanStack Start + Supabase via existing integration. Server fns under `src/lib/*.functions.ts`, admin work uses `requireSupabaseAuth` + `has_role` check (never raw `supabaseAdmin` for app reads).
- One migration creates all tables, grants, policies, role enum, has_role fn, and the admin-bootstrap trigger.
- `attachSupabaseAuth` already required — verify it's in `src/start.ts`.
- No edge functions; all logic in server fns.

## Out of scope (call out to user)
- Real WebRTC audio/video for calls and rooms — using presence-only lobby for now. Want me to integrate a service like LiveKit next pass?
- AI ranking for QOTD will use Lovable AI Gateway (Gemini) to score new questions; "win Prime" raffle will be a manual admin pick from `/admin` for now.
