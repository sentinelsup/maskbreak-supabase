// supabase/functions/_shared/maskbreak.ts
export const MODE = Deno.env.get("MASKBREAK_MODE") ?? "watch"; // "watch" | "enforce"

type Evidence = { token?: string | null; fingerprintEventId?: string | null; tz?: string | null; browserProbe?: string | null };

// Returns the verdict, or null when there is none. Never throws.
export async function checkVisitor(ev: Evidence | null | undefined, email?: string, accountId?: string) {
  let result: Record<string, any> | null = null;
  try {
    const res = await fetch("https://maskbreak.com/v1/evaluate", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + Deno.env.get("MASKBREAK_API_KEY"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event: "signup",
        accountId,
        token: ev?.token || "",
        fingerprintEventId: ev?.fingerprintEventId || undefined,
        tz: ev?.tz || undefined,
        browserProbe: ev?.browserProbe || undefined,
        email: typeof email === "string" ? email : undefined,
      }),
      // Supabase is waiting on this, and so is a person at a spinner.
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) result = await res.json();
    else console.warn("[maskbreak] HTTP", res.status);    // 401: the key, 400: the body
  } catch (err) {
    console.warn("[maskbreak] unavailable:", (err as Error).name);
  }
  // One line per check. Never log the key, the token or form data.
  console.log("[maskbreak]", JSON.stringify({
    mode: MODE,
    decision: result?.decision ?? null,
    reasons: result?.reasons ?? null,
    device_evidence: result?.device_evidence ?? null,
    degraded: result ? !!result.degraded : null,
  }));
  return result;
}
