## What's happening

The published site at `nexus-galaxy-chat.lovable.app/auth` shows "Connection lost". I reproduced it in a headless browser and pulled the real error from the bundle:

```
Missing Supabase environment variable(s): SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY.
Connect Supabase in Lovable Cloud.
```

That's the Supabase client throwing at module init. It's caught by the root error boundary, which renders the "Connection lost / Reconnect" screen you saw.

## Why

Lovable Cloud's env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) are baked into the **bundle at build time**. The currently published bundle was produced *before* Lovable Cloud was wired into this project, so those values are empty strings. The local `.env` has them now, the preview build picks them up — but the published deployment is a stale build that doesn't.

The editor preview works. Only the published `nexus-galaxy-chat.lovable.app` URL is broken.

## Fix

Publish the app again. A fresh build will inline the current env values and the auth page will load normally. No code changes are required.

After you click Publish I'll verify the live URL loads, sign-in works, and DMs/calls connect end-to-end.

<presentation-actions>
<presentation-open-publish>Publish your app</presentation-open-publish>
</presentation-actions>
