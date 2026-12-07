import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import {
    constructWebhookEvent,
    identityHash,
    Pushee,
    signWebhookPayload,
    verifyWebhookSignature,
    Webhook,
    WebhookSignatureError,
} from '../src/index.js';

// The test vector from docs/webhooks.md.
const TEST_VECTOR_SECRET = 'whsec_KEEP_THIS_ON_YOUR_SERVER_0123456789abcdef';
const T = 1767225600;
const BODY =
    '{"id":"01jg0000000000000000000000","type":"webhook.test","created_at":"2026-01-01T00:00:00.000Z","project_id":"01jf0000000000000000000000","data":{"webhook_id":"01jh0000000000000000000000","message":"This is a test event from Pushee."}}';
const SIG = 'd00ff153b34e21cbbf326fbeeced36a0c80ef97403314a7c3294daef5eebf7e1';
const HEADER = `t=${T},v1=${SIG}`;

describe('webhook signatures', () => {
    it('accepts the documented test vector', () => {
        assert.equal(verifyWebhookSignature(BODY, HEADER, TEST_VECTOR_SECRET, { now: T }), true);
        assert.equal(verifyWebhookSignature(Buffer.from(BODY), HEADER, TEST_VECTOR_SECRET, { now: T }), true);
        assert.equal(verifyWebhookSignature(new TextEncoder().encode(BODY), HEADER, TEST_VECTOR_SECRET, { now: T }), true);
        assert.equal(signWebhookPayload(BODY, TEST_VECTOR_SECRET, T), HEADER);
    });

    it('rejects a tampered body', () => {
        assert.equal(verifyWebhookSignature(BODY.replace('test event', 'evil event'), HEADER, TEST_VECTOR_SECRET, { now: T }), false);
        assert.equal(verifyWebhookSignature(BODY + '\n', HEADER, TEST_VECTOR_SECRET, { now: T }), false);
    });

    it('rejects a wrong secret', () => {
        assert.equal(verifyWebhookSignature(BODY, HEADER, 'whsec_wrong', { now: T }), false);
    });

    it('rejects a stale or future timestamp', () => {
        assert.equal(verifyWebhookSignature(BODY, HEADER, TEST_VECTOR_SECRET, { now: T + 300 }), true);
        assert.equal(verifyWebhookSignature(BODY, HEADER, TEST_VECTOR_SECRET, { now: T + 301 }), false);
        assert.equal(verifyWebhookSignature(BODY, HEADER, TEST_VECTOR_SECRET, { now: T - 301 }), false);
        assert.equal(verifyWebhookSignature(BODY, HEADER, TEST_VECTOR_SECRET, { now: T + 1000, tolerance: 1000 }), true);
    });

    it('rejects a missing or malformed timestamp and missing headers', () => {
        assert.equal(verifyWebhookSignature(BODY, `v1=${SIG}`, TEST_VECTOR_SECRET, { now: T }), false);
        assert.equal(verifyWebhookSignature(BODY, `t=abc,v1=${SIG}`, TEST_VECTOR_SECRET, { now: T }), false);
        assert.equal(verifyWebhookSignature(BODY, `t=${T}`, TEST_VECTOR_SECRET, { now: T }), false);
        assert.equal(verifyWebhookSignature(BODY, '', TEST_VECTOR_SECRET, { now: T }), false);
        assert.equal(verifyWebhookSignature(BODY, undefined, TEST_VECTOR_SECRET, { now: T }), false);
    });

    it('accepts when any of several v1 signatures matches and ignores unknown keys', () => {
        const old = signWebhookPayload(BODY, 'whsec_old_secret', T).split('v1=')[1];
        assert.equal(verifyWebhookSignature(BODY, `t=${T},v1=${old},v1=${SIG}`, TEST_VECTOR_SECRET, { now: T }), true);
        assert.equal(verifyWebhookSignature(BODY, `t=${T},v1=${SIG},v1=${old}`, TEST_VECTOR_SECRET, { now: T }), true);
        assert.equal(verifyWebhookSignature(BODY, `t=${T}, v0=abc, v1=${SIG}, x=1`, TEST_VECTOR_SECRET, { now: T }), true);
        assert.equal(verifyWebhookSignature(BODY, `t=${T},v1=${old}`, TEST_VECTOR_SECRET, { now: T }), false);
    });

    it('constructEvent returns the parsed event or throws WebhookSignatureError', () => {
        const event = constructWebhookEvent<{ webhook_id: string; message: string }>(BODY, HEADER, TEST_VECTOR_SECRET, { now: T });
        assert.equal(event.type, 'webhook.test');
        assert.equal(event.data.webhook_id, '01jh0000000000000000000000');
        assert.throws(() => constructWebhookEvent(BODY, HEADER, 'whsec_wrong', { now: T }), WebhookSignatureError);
        assert.throws(() => Webhook.constructEvent(BODY, HEADER, TEST_VECTOR_SECRET, { now: T + 301 }), WebhookSignatureError);

        const notJson = 'not json';
        const header = signWebhookPayload(notJson, TEST_VECTOR_SECRET, T);
        assert.throws(() => constructWebhookEvent(notJson, header, TEST_VECTOR_SECRET, { now: T }), WebhookSignatureError);
    });

    it('uses the system clock by default', () => {
        const header = Webhook.sign(BODY, TEST_VECTOR_SECRET);
        assert.equal(Webhook.verify(BODY, header, TEST_VECTOR_SECRET), true);
    });
});

describe('identity hash', () => {
    it('is the lowercase hex HMAC-SHA256 of the external id', () => {
        const expected = createHmac('sha256', 'secret').update('user-42').digest('hex');
        assert.equal(identityHash('user-42', 'secret'), expected);
        assert.equal(Pushee.identityHash('user-42', 'secret'), expected);
        assert.match(expected, /^[0-9a-f]{64}$/);
    });
});
