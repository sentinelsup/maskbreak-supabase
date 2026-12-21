// supabase/functions/screen-signup/index.ts
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import { MODE, checkVisitor } from "../_shared/maskbreak.ts";

const hook = new Webhook(Deno.env.get("HOOK_SECRET")!.replace("v1,whsec_", ""));

Deno.serve(async (req) => {
  const raw = await req.text();
  let payload;
  try {
    payload = hook.verify(raw, Object.fromEntries(req.headers));
  } catch {
    return new Response("unauthorized", { status: 401 });   // not from Supabase
  }

  const user = payload.user ?? {};
  // Opt in only for the repeat signup report. Use the ID assigned by Auth.
  const accountId = Deno.env.get("MASKBREAK_LINK_SIGNUPS") === "true" ? user.id : undefined;
  const verdict = await checkVisitor(user.user_metadata?.maskbreak, user.email, accountId);

  if (MODE === "enforce" && (verdict?.decision === "block" || verdict?.test || verdict?.sandbox || verdict?.sample)) {
    // Refuse this signup. The client error wording depends on the Auth version.
    return new Response(JSON.stringify({
      error: { http_code: 403, message: "Sign-up unavailable from this connection." },
    }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
  // Watch mode, no verdict (outage), allow or review: the signup goes ahead.
  return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
});
