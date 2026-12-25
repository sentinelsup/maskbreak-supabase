import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const [configFile, mode] = process.argv.slice(2);
const config = JSON.parse(await readFile(configFile, 'utf8'));
const base = new URL(config.API_URL);
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));
const headers = { apikey: config.ANON_KEY, 'Content-Type': 'application/json' };
// The function can start a few seconds after the rest. Until then the gateway answers 502 or 503.
let hook;
for (let i = 0; i < 30; i++) {
    hook = await fetch(new URL('/functions/v1/screen-signup', base), { method: 'POST', headers, body: '{}' });
    if (![502, 503].includes(hook.status)) break;
    await new Promise(resolve => setTimeout(resolve, 1000));
}
assert.equal(hook.status, 401, 'the unsigned hook must refuse the request');
for (const token of ['test_clean', 'test_proxy']) {
    const email = 'pilot-' + randomUUID() + '@example.com';
    const response = await fetch(new URL('/auth/v1/signup', base), {
        method: 'POST', headers,
        body: JSON.stringify({ email, password: randomUUID(), data: { plan: 'trial', maskbreak: { token } } })
    });
    const data = await response.json();
    // Both fixtures use the public sandbox key. Even a clean test result is never live approval.
    const blocked = mode === 'enforce';
    if (blocked) {
        assert.ok(!response.ok, 'enforce mode must refuse every sandbox verdict');
        assert.match(data.msg || data.message || '', /Sign-up unavailable from this connection|Unexpected status code returned from hook: 403/);
    } else {
        assert.equal(response.status, 200, 'Supabase should create this test user');
        assert.equal((data.user || data).email, email);
    }
    const admin = await fetch(new URL('/auth/v1/admin/users', base), {
        headers: { apikey: config.SERVICE_ROLE_KEY, Authorization: 'Bearer ' + config.SERVICE_ROLE_KEY }
    });
    assert.equal(admin.status, 200);
    const { users } = await admin.json();
    const saved = users.find(user => user.email === email);
    assert.equal(!!saved, !blocked, 'persisted Auth user matches policy');
    if (saved) {
        assert.equal(saved.user_metadata.maskbreak ?? null, null, 'the evidence is cleared once the hook has read it');
        assert.equal(saved.user_metadata.plan, 'trial', 'other metadata stays');
    }
    console.log(mode, token, 'signup HTTP', response.status);
}
