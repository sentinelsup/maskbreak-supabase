import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { signUp } from '../signup.js';

const tag = await readFile(new URL('../browser.html', import.meta.url), 'utf8');
assert.match(tag, /<script[^>]+data-site="YOUR_SITE_ID"/);
const evidence = {
    token: 'network-fixture',
    fingerprintEventId: 'device-fixture',
    browserProbe: 'probe-fixture',
    tz: 'Europe/Tallinn'
};
let calls = 0;
globalThis.window = {
    Sentinel: {
        async collect(options) {
            calls++;
            assert.equal(options.waitForBoth, true);
            return evidence;
        }
    }
};
const client = { auth: { signUp: async ({ options }) => options } };
const options = { emailRedirectTo: 'https://app.example.test/', data: { plan: 'basic' } };
const submit = () => signUp(client, 'fixture@example.test', 'fixture', options);
assert.deepEqual(await submit(), {
    ...options,
    data: { ...options.data, maskbreak: evidence }
});
assert.equal(calls, 1);

delete window.Sentinel;
assert.deepEqual((await submit()).data, {
    plan: 'basic',
    maskbreak: { token: null, fingerprintEventId: null, browserProbe: null, tz: null }
});
console.log('Signup metadata verified with and without browser evidence.');
