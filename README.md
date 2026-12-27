# Maskbreak signup screening for Supabase

This starter adds a signed Before User Created hook to Supabase Auth. It starts in watch mode. A visitor can still sign up during a Maskbreak outage. An unsigned or incorrectly signed hook request receives HTTP 401.

[Public starter on GitHub](https://github.com/maskbreak-labs/maskbreak-supabase) · [Run the signup checks](https://github.com/maskbreak-labs/maskbreak-supabase/actions/workflows/signup.yml)

## Install

1. Open a Supabase project with email signup enabled. Copy the contents of this starter's `supabase/functions` into the project's functions directory. If your project already has a `screen-signup` function, use a different name and adjust the deployment command and hook URL.
2. In Supabase Dashboard → Authentication → Hooks, prepare a **Before User Created** HTTP hook. The URL is `https://YOUR_PROJECT.supabase.co/functions/v1/screen-signup`. Generate the signing secret. Enable the hook only after the function is deployed and its secrets are set.
3. In [Maskbreak Settings → Projects & sites](https://maskbreak.com/settings?open=projects#api-keys), create a project with the exact HTTPS hostname of your signup page, such as `app.example.com`. Copy the public `data-site` value from its script tag into `browser.html` in place of `YOUR_SITE_ID`. Each HTTPS hostname needs its own setup.
4. In Edge Functions → Secrets, set `HOOK_SECRET` to that signing secret and `MASKBREAK_API_KEY` to your [Maskbreak server key](https://maskbreak.com/signup?next=%2Fdashboard%3Fsetup%3Dsupabase%23integration) from the same workspace. A project key must belong to that project. Keep both secrets off the page. Leave `MASKBREAK_MODE` unset for watch mode.
5. Link the Supabase CLI to the intended project, then run `supabase functions deploy screen-signup --no-verify-jwt`. This endpoint authenticates Supabase using the hook signature. Enable the hook with the same URL and signing secret.
6. Open the SQL Editor of the same project and run `supabase/clear-evidence.sql` once. The hook reads the browser evidence before Supabase saves the user, and this step then clears it. Otherwise Supabase puts the evidence into every session, and the session gets too large for the cookies of a server-rendered app, such as one built with Next.js. It also cleans up earlier signups and leaves other metadata alone.
7. Include the updated `browser.html` snippet in the signup page of your app. Import `signUp` from `signup.js` and pass your existing Supabase browser client, email and password. If your existing signup carries other metadata or redirect settings, pass those as the fourth argument. Keep your existing account-confirmation flow.
8. Submit a signup on the configured hostname. Verify the account appears in Supabase Authentication and the corresponding visit appears in the Maskbreak Visit log. Check the device and network results. For a live visit with verified device evidence and a usable browser probe, look for a Mask ID. Test keys do not issue Mask IDs. In watch mode a block verdict is recorded and signup still succeeds.

The signup helper waits up to five seconds for the network token, device event and browser probe. If a check times out or the browser blocks it, the helper passes the available evidence and the visit can be incomplete.

The browser places evidence in Supabase signup metadata. Step 6 clears it once the hook has read it. If your app already answers some people with HTTP 431, they have to clear the app's cookies once. The hook also sends the signup email to Maskbreak for assessment. Describe this processing in your customer privacy notice. For CSP requirements and decisions on review or enforcement, see the [Maskbreak Supabase guide](https://maskbreak.com/blog/supabase-fraud-detection).

To stop screening, disable the Auth hook before removing its function or secrets. Then run `drop function private.clear_maskbreak_evidence() cascade;` in the SQL Editor.

## Optional repeat signup report

For the [optional report](https://maskbreak.com/for/saas), open **Review repeat signups** in the dashboard. A workspace admin can select **Enable review**. This leaves your plan and signup rules unchanged.

To link accounts, set the Edge Function secret `MASKBREAK_LINK_SIGNUPS` to `true`. The signed hook then passes the Supabase Auth UUID as the account ID. The [hook runs before user creation](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook). After review is enabled, the first live signup with this ID and both checks complete starts the seven-day report. Tests do not start it. Confirm the account in Supabase and both checks in the Maskbreak Visit log. Verify completed claims against your own credit ledger. Remove the setting to stop sending the account ID.
