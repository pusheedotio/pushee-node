import { createHmac, timingSafeEqual } from 'node:crypto';
import { WebhookSignatureError } from './errors.js';
import type { WebhookEvent } from './types.js';

/** The raw request body: exactly the bytes Pushee sent, before any JSON parsing. */
export type WebhookPayload = string | Uint8Array;

export interface VerifyOptions {
    /** Largest allowed distance between `t` and now, in seconds. Default 300. */
    tolerance?: number;
    /** The current time in Unix seconds (for tests). Default: the system clock. */
    now?: number;
}

export const DEFAULT_TOLERANCE = 300;

function toBuffer(payload: WebhookPayload): Buffer {
    return typeof payload === 'string' ? Buffer.from(payload, 'utf8') : Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength);
}

function hmacHex(secret: string, timestamp: string, payload: Buffer): string {
    return createHmac('sha256', secret).update(`${timestamp}.`).update(payload).digest('hex');
}

/** Returns why verification failed, or `null` when the signature is valid. */
function check(payload: WebhookPayload, header: string | null | undefined, secret: string, options: VerifyOptions): string | null {
    if (typeof header !== 'string' || header === '') return 'Missing Pushee-Signature header.';
    if (typeof secret !== 'string' || secret === '') return 'Missing webhook secret.';

    let timestamp: string | null = null;
    const signatures: string[] = [];
    for (const part of header.split(',')) {
        const index = part.indexOf('=');
        if (index === -1) continue;
        const key = part.slice(0, index).trim();
        const value = part.slice(index + 1).trim();
        if (key === 't') timestamp = value;
        else if (key === 'v1') signatures.push(value);
    }

    if (timestamp === null || !/^\d+$/.test(timestamp)) return 'The signature header has no valid timestamp.';
    if (signatures.length === 0) return 'The signature header has no v1 signature.';

    const tolerance = options.tolerance ?? DEFAULT_TOLERANCE;
    const now = options.now ?? Math.floor(Date.now() / 1000);
    if (Math.abs(now - Number(timestamp)) > tolerance) return 'The signature timestamp is outside the tolerance.';

    const expected = Buffer.from(hmacHex(secret, timestamp, toBuffer(payload)), 'utf8');
    const matches = signatures.some((signature) => {
        const given = Buffer.from(signature.toLowerCase(), 'utf8');
        return given.length === expected.length && timingSafeEqual(given, expected);
    });
    return matches ? null : 'No signature matches the payload.';
}

/**
 * Checks the `Pushee-Signature` header of a webhook request. `payload` must be the raw body. Accepts the request when
 * any `v1` signature matches (two are sent during a secret rotation) and `t` is within `tolerance` seconds of now.
 */
export function verifyWebhookSignature(
    payload: WebhookPayload,
    header: string | null | undefined,
    secret: string,
    options: VerifyOptions = {},
): boolean {
    return check(payload, header, secret, options) === null;
}

/** Verifies the signature and returns the parsed event. Throws {@link WebhookSignatureError} otherwise. */
export function constructWebhookEvent<TData = Record<string, unknown>>(
    payload: WebhookPayload,
    header: string | null | undefined,
    secret: string,
    options: VerifyOptions = {},
): WebhookEvent<TData> {
    const failure = check(payload, header, secret, options);
    if (failure !== null) throw new WebhookSignatureError(failure);
    try {
        return JSON.parse(toBuffer(payload).toString('utf8')) as WebhookEvent<TData>;
    } catch (error) {
        throw new WebhookSignatureError('The webhook payload is not valid JSON.', { cause: error });
    }
}

/** Builds a `Pushee-Signature` header value for `payload` (useful in tests). */
export function signWebhookPayload(payload: WebhookPayload, secret: string, timestamp: number = Math.floor(Date.now() / 1000)): string {
    const t = String(Math.floor(timestamp));
    return `t=${t},v1=${hmacHex(secret, t, toBuffer(payload))}`;
}

/** Webhook helpers grouped: `Webhook.verify`, `Webhook.constructEvent`, `Webhook.sign`. */
export const Webhook = {
    verify: verifyWebhookSignature,
    constructEvent: constructWebhookEvent,
    sign: signWebhookPayload,
} as const;

/**
 * The identity hash your backend hands to the signed-in user's app for identity verification:
 * lowercase hex HMAC-SHA256 of the external id, keyed with the project's identity secret.
 */
export function identityHash(externalId: string, identitySecret: string): string {
    return createHmac('sha256', identitySecret).update(externalId, 'utf8').digest('hex');
}
