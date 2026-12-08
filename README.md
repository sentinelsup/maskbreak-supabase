# Maskbreak signup screening for Supabase

This starter adds a signed Before User Created hook to Supabase Auth. It starts in watch mode. A visitor can still sign up during a Maskbreak outage. An unsigned or incorrectly signed hook request receives HTTP 401.

[Public starter on GitHub](https://github.com/sentinelsup/maskbreak-supabase) · [Run the signup checks](https://github.com/sentinelsup/maskbreak-supabase/actions/workflows/signup.yml)

## Install

1. Open a Supabase project with email signup enabled. Copy the contents of this starter's `supabase/functions` into the project's functions directory. If your project already has a `screen-signup` function, use a different name and adjust the deployment command and hook URL.
2. In Supabase Dashboard → Authentication → Hooks, prepare a **Before User Created** HTTP hook. The URL is `https://YOUR_PROJECT.supabase.co/functions/v1/screen-signup`. Generate the signing secret. Enable the hook only after the function is deployed and its secrets are set.
3. In Edge Functions → Secrets, set `HOOK_SECRET` to that signing secret and `MASKBREAK_API_KEY` to your [Maskbreak server key](https://maskbreak.com/signup?next=%2Fdashboard%3Fsetup%3Dsupabase%23integration). Leave `MASKBREAK_MODE` unset for watch mode. The browser only needs your Supabase public project URL and publishable key.
4. Link the Supabase CLI to the intended project, then run `supabase functions deploy screen-signup --no-verify-jwt`. This endpoint authenticates Supabase using the hook signature. Enable the hook with the same URL and signing secret.
5. In the signup page of your app, include the browser script shown in `browser.html`. Import `signUp` from `signup.js` and pass your existing Supabase browser client, email and password. If your existing signup carries other metadata or redirect settings, pass those as the fourth argument. Keep your existing account-confirmation flow.
6. Submit a signup on your test site. Verify the account appears in Supabase Authentication and the corresponding visit appears in Maskbreak Events. A missing device or network signal is shown as incomplete. In watch mode a block verdict is recorded and signup still succeeds.

The browser places evidence in Supabase signup metadata. Supabase persists user metadata; plan its retention accordingly. The hook also sends the signup email to Maskbreak for assessment. Describe this processing in your customer privacy notice. For CSP requirements and decisions on review or enforcement, see the [Maskbreak Supabase guide](https://maskbreak.com/blog/supabase-fraud-detection).

To stop screening, disable the Auth hook before removing its function or secrets.
