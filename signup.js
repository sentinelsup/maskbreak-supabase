/** Use the same Supabase browser client and signup options as your existing form. */
export async function signUp(supabase, email, password, options = {}) {
    const evidence = window.Sentinel
        ? await window.Sentinel.collect().catch(() => null)
        : null;
    return supabase.auth.signUp({
        email,
        password,
        options: {
            ...options,
            data: {
                ...options.data,
                maskbreak: {
                    token: evidence?.token ?? null,
                    fingerprintEventId: evidence?.fingerprintEventId ?? null,
                    tz: evidence?.tz ?? null
                }
            }
        }
    });
}
