import { randomUUID } from 'node:crypto';
import { ConnectionError, createApiError, PusheeError, RateLimitError, TimeoutError } from './errors.js';
import type { RequestOptions } from './types.js';
import { VERSION } from './version.js';

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export interface ClientOptions {
    /** REST key (`sk_...`). Defaults to the `PUSHEE_API_KEY` environment variable. */
    apiKey?: string;
    /** @internal Test seam only; not part of the public API. */
    _baseUrl?: string;
    /** Per-attempt timeout in milliseconds. Default 30000. */
    timeout?: number;
    /** Automatic retries after the first attempt. Default 2 (up to 3 attempts). */
    maxRetries?: number;
    /** Longest `Retry-After` (milliseconds) the client waits for; a longer one fails at once. Default 60000. */
    maxRetryDelay?: number;
    /** A custom `fetch` (proxies, tests). Defaults to the global `fetch`. */
    fetch?: FetchLike;
    /** Headers sent with every request. */
    defaultHeaders?: Record<string, string>;
    /** How the client waits between retries (milliseconds). Override in tests. */
    sleep?: (ms: number) => Promise<void>;
}

export type Query = Record<string, unknown>;

export interface RequestSpec {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    query?: Query;
    body?: unknown;
    options?: RequestOptions;
    /** Generate an `Idempotency-Key` when the caller passed none. */
    autoIdempotencyKey?: boolean;
    /** Return the body as text instead of parsing JSON. */
    text?: boolean;
}

const API_URL = 'https://pushee.io/api/v1';
const RETRYABLE_STATUS = new Set([500, 502, 503, 504]);

function env(name: string): string | undefined {
    const value = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name];
    return value === undefined || value === '' ? undefined : value;
}

/** @internal Percent-encodes a path segment like PHP's rawurlencode. */
export function encodeSegment(value: string | number): string {
    return encodeURIComponent(String(value)).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

/** @internal Tagged template that encodes every interpolated value as a path segment. */
export function path(strings: TemplateStringsArray, ...values: Array<string | number>): string {
    let out = strings[0] ?? '';
    values.forEach((value, i) => {
        out += encodeSegment(value) + (strings[i + 1] ?? '');
    });
    return out;
}

/** @internal */
export function buildQuery(query: Query | undefined): string {
    if (!query) return '';
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null) continue;
        if (Array.isArray(value)) {
            for (const item of value) params.append(`${key}[]`, String(item));
        } else {
            params.append(key, typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value));
        }
    }
    const s = params.toString();
    return s === '' ? '' : `?${s}`;
}

/** @internal Parses `Retry-After` (delta seconds or HTTP date) into seconds. */
export function parseRetryAfter(value: string | null, now: number = Date.now()): number | null {
    if (value === null) return null;
    const v = value.trim();
    if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
    const date = Date.parse(v);
    if (Number.isNaN(date)) return null;
    return Math.max(0, (date - now) / 1000);
}

function backoff(attempt: number): number {
    const base = Math.min(500 * 2 ** attempt, 8000);
    return base * (0.75 + Math.random() * 0.5);
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface RawResponse<T> {
    data: T;
    status: number;
    headers: Headers;
}

/** @internal The HTTP layer shared by every resource. */
export class HttpClient {
    readonly baseUrl: string;
    readonly timeout: number;
    readonly maxRetries: number;
    readonly maxRetryDelay: number;
    readonly #apiKey: string;
    readonly #fetch: FetchLike;
    readonly #sleep: (ms: number) => Promise<void>;
    readonly #defaultHeaders: Record<string, string>;

    constructor(options: ClientOptions = {}) {
        const apiKey = options.apiKey ?? env('PUSHEE_API_KEY');
        if (!apiKey) {
            throw new PusheeError('No API key: pass `apiKey` or set the PUSHEE_API_KEY environment variable.');
        }
        const fetchImpl = options.fetch ?? (globalThis.fetch as FetchLike | undefined);
        if (!fetchImpl) {
            throw new PusheeError('No fetch implementation: use Node.js 18 or newer, or pass `fetch`.');
        }
        this.#apiKey = apiKey;
        this.#fetch = fetchImpl;
        this.#sleep = options.sleep ?? defaultSleep;
        this.#defaultHeaders = { ...(options.defaultHeaders ?? {}) };
        this.baseUrl = options._baseUrl ?? API_URL;
        this.timeout = options.timeout ?? 30_000;
        this.maxRetries = Math.max(0, options.maxRetries ?? 2);
        this.maxRetryDelay = options.maxRetryDelay ?? 60_000;
    }

    async request<T>(spec: RequestSpec): Promise<T> {
        return (await this.requestRaw<T>(spec)).data;
    }

    async requestRaw<T>(spec: RequestSpec): Promise<RawResponse<T>> {
        const opts = spec.options ?? {};
        const url = this.baseUrl + spec.path + buildQuery(spec.query);
        const headers: Record<string, string> = {
            Accept: 'application/json',
            'User-Agent': `pushee-node/${VERSION}`,
            ...this.#defaultHeaders,
            ...(opts.headers ?? {}),
            Authorization: `Bearer ${this.#apiKey}`,
        };
        let body: string | undefined;
        if (spec.body !== undefined) {
            body = JSON.stringify(spec.body);
            headers['Content-Type'] = 'application/json';
        }
        const idempotencyKey = opts.idempotencyKey ?? (spec.autoIdempotencyKey ? randomUUID() : undefined);
        if (idempotencyKey !== undefined) {
            headers['Idempotency-Key'] = idempotencyKey;
        }
        const safeToRepeat = spec.method !== 'POST' || idempotencyKey !== undefined;
        const maxRetries = Math.max(0, opts.maxRetries ?? this.maxRetries);
        const timeout = opts.timeout ?? this.timeout;

        for (let attempt = 0; ; attempt++) {
            const canRetry = attempt < maxRetries;
            let response: Response;
            try {
                response = await this.#send(url, { method: spec.method, headers, body }, timeout, opts.signal);
            } catch (error) {
                if (opts.signal?.aborted) throw error;
                if (safeToRepeat && canRetry) {
                    await this.#sleep(backoff(attempt));
                    continue;
                }
                throw error;
            }

            if (response.ok) {
                return { data: (await this.#parse(response, spec.text === true)) as T, status: response.status, headers: response.headers };
            }

            const parsed = await this.#parse(response, false).catch(() => null);
            const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
            const retryable = response.status === 429 || (RETRYABLE_STATUS.has(response.status) && safeToRepeat);
            const tooLong = retryAfter !== null && retryAfter * 1000 > this.maxRetryDelay;

            if (retryable && canRetry && !tooLong) {
                await this.#sleep(retryAfter !== null ? retryAfter * 1000 : backoff(attempt));
                continue;
            }
            throw createApiError(response.status, parsed, response.headers, retryAfter);
        }
    }

    async #send(url: string, init: RequestInit, timeout: number, signal: AbortSignal | undefined): Promise<Response> {
        const controller = new AbortController();
        let timedOut = false;
        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, timeout);
        const onAbort = () => controller.abort(signal?.reason);
        if (signal) {
            if (signal.aborted) controller.abort(signal.reason);
            else signal.addEventListener('abort', onAbort, { once: true });
        }
        try {
            const response = await this.#fetch(url, { ...init, signal: controller.signal });
            // Read the body inside the timeout as well.
            const buffered = await response.arrayBuffer();
            return new Response(response.status === 204 || response.status === 205 || response.status === 304 ? null : buffered, {
                status: response.status,
                statusText: response.statusText,
                headers: response.headers,
            });
        } catch (error) {
            if (signal?.aborted) throw error;
            if (timedOut) {
                throw new TimeoutError(`Request timed out after ${timeout} ms.`, { cause: error });
            }
            const message = error instanceof Error ? error.message : String(error);
            throw new ConnectionError(`Connection error: ${message}`, { cause: error });
        } finally {
            clearTimeout(timer);
            signal?.removeEventListener('abort', onAbort);
        }
    }

    async #parse(response: Response, asText: boolean): Promise<unknown> {
        const text = await response.text();
        if (asText) return text;
        if (text === '') return undefined;
        const type = response.headers.get('content-type') ?? '';
        if (type.includes('json') || /^[\s]*[{[]/.test(text)) {
            try {
                return JSON.parse(text);
            } catch {
                return text;
            }
        }
        return text;
    }
}

/** @internal Returns `body.data` for endpoints that wrap a single object in `{"data": {...}}`. */
export function unwrap<T>(body: unknown): T {
    if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
        const inner = (body as Record<string, unknown>).data;
        if (inner !== null && typeof inner === 'object' && !Array.isArray(inner)) {
            return inner as T;
        }
    }
    return body as T;
}
