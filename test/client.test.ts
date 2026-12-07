import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { inspect } from 'node:util';
import {
    ApiError,
    AuthenticationError,
    ConflictError,
    ConnectionError,
    NotFoundError,
    Pushee,
    MissingScopeError,
    PermissionDeniedError,
    PusheeError,
    QuotaExceededError,
    RateLimitError,
    ServerError,
    TimeoutError,
    ValidationError,
    VERSION,
} from '../src/index.js';
import { buildQuery, encodeSegment, parseRetryAfter } from '../src/core.js';
import { MockServer, makeClient } from './helpers.js';

const server = new MockServer();
before(() => server.start());
after(() => server.stop());
beforeEach(() => server.reset());

describe('configuration', () => {
    it('sends auth, accept and user agent headers', async () => {
        server.respond({ body: { project: 'proj_1' } });
        const { client } = makeClient(server);
        assert.deepEqual(await client.ping(), { project: 'proj_1' });
        const req = server.last;
        assert.equal(req.method, 'GET');
        assert.equal(req.url, '/api/v1/ping');
        assert.equal(req.headers.authorization, 'Bearer sk_test_123');
        assert.equal(req.headers.accept, 'application/json');
        assert.equal(req.headers['user-agent'], `pushee-node/${VERSION}`);
        assert.equal(req.headers['content-type'], undefined);
    });

    it('reads PUSHEE_API_KEY', () => {
        const before = { key: process.env.PUSHEE_API_KEY };
        try {
            process.env.PUSHEE_API_KEY = 'sk_env';
            assert.ok(new Pushee());
            delete process.env.PUSHEE_API_KEY;
            assert.throws(() => new Pushee(), PusheeError);
        } finally {
            if (before.key === undefined) delete process.env.PUSHEE_API_KEY;
            else process.env.PUSHEE_API_KEY = before.key;
        }
    });

    it('never shows the API key when inspected', () => {
        const key = 'sk_secret_value';
        const client = new Pushee({ apiKey: key });
        assert.ok(!inspect(client, { depth: 10, showHidden: true }).includes(key));
        assert.ok(!JSON.stringify(client).includes(key));
    });
});

describe('request building', () => {
    it('percent-encodes path segments like rawurlencode', async () => {
        assert.equal(encodeSegment('user/42'), 'user%2F42');
        assert.equal(encodeSegment("a b!'()*~"), 'a%20b%21%27%28%29%2A~');
        server.respond({ body: { external_id: 'user/42' } });
        const { client } = makeClient(server);
        await client.users.get('user/42');
        assert.equal(server.last.url, '/api/v1/users/user%2F42');
    });

    it('builds query strings, skipping null and undefined, booleans as true/false', async () => {
        assert.equal(buildQuery({ a: undefined, b: null, c: true, d: false, e: 5, f: 'x y' }), '?c=true&d=false&e=5&f=x+y');
        assert.equal(buildQuery({}), '');
        server.respond({ body: { data: [], next_cursor: null } });
        const { client } = makeClient(server);
        await client.subscribers.list({ limit: 10, identity_verified: false, platform: 'ios', tag_key: undefined });
        assert.equal(server.last.url, '/api/v1/subscribers?limit=10&identity_verified=false&platform=ios');
    });

    it('sends JSON bodies with a content type', async () => {
        server.respond({ body: { recorded: 1 } });
        const { client } = makeClient(server);
        const result = await client.events.record([{ name: 'purchase', external_id: 'user-42', value: 9.99 }]);
        assert.deepEqual(result, { recorded: 1 });
        assert.equal(server.last.headers['content-type'], 'application/json');
        assert.deepEqual(server.last.json, { events: [{ name: 'purchase', external_id: 'user-42', value: 9.99 }] });
    });

    it('passes unknown request fields through (forward compatibility)', async () => {
        server.respond({ status: 202, body: { id: 'n1' } });
        const { client } = makeClient(server);
        await client.notifications.create({ title: 'Hi', all: true, some_future_field: { x: 1 } });
        assert.deepEqual(server.last.json, { title: 'Hi', all: true, some_future_field: { x: 1 } });
    });
});

describe('errors', () => {
    it('maps a 403 with required_scope to MissingScopeError', async () => {
        server.respond({
            status: 403,
            body: { message: 'This API key lacks the notifications:write scope.', required_scope: 'notifications:write' },
        });
        const { client } = makeClient(server);
        const error = (await client.notifications.create({ title: 'Hi', all: true }).catch((e: unknown) => e)) as MissingScopeError;
        assert.ok(error instanceof MissingScopeError);
        assert.ok(error instanceof PermissionDeniedError);
        assert.equal(error.status, 403);
        assert.equal(error.requiredScope, 'notifications:write');
        assert.equal(error.message, 'This API key lacks the notifications:write scope.');
        assert.equal(server.requests.length, 1);

        server.respond({ status: 403, body: { message: 'Forbidden.' } });
        const plain = await client.ping().catch((e: unknown) => e);
        assert.ok(plain instanceof PermissionDeniedError);
        assert.ok(!(plain instanceof MissingScopeError));
    });

    const cases: Array<[number, new (...a: never[]) => ApiError]> = [
        [400, ApiError],
        [401, AuthenticationError],
        [402, QuotaExceededError],
        [404, NotFoundError],
        [409, ConflictError],
        [422, ValidationError],
        [500, ServerError],
    ];
    for (const [status, cls] of cases) {
        it(`maps ${status} to ${cls.name}`, async () => {
            server.respond({ status, body: { message: `failed ${status}`, code: status === 402 ? 'push_limit_reached' : undefined } });
            const { client } = makeClient(server, { maxRetries: 0 });
            const error = await client.notifications.get('n1').catch((e: unknown) => e);
            assert.ok(error instanceof cls, `expected ${cls.name}, got ${String(error)}`);
            assert.ok(error instanceof ApiError && error instanceof PusheeError);
            assert.equal((error as ApiError).status, status);
            assert.equal((error as ApiError).message, `failed ${status}`);
            assert.equal((error as ApiError).code, status === 402 ? 'push_limit_reached' : null);
        });
    }

    it('exposes 422 field errors and the 409 code', async () => {
        server.respond({
            status: 422,
            body: { message: 'Exactly one target.', errors: { targeting: ['Exactly one target.'] } },
        });
        const { client } = makeClient(server);
        const error = (await client.notifications.create({ title: 'x' }).catch((e: unknown) => e)) as ValidationError;
        assert.ok(error instanceof ValidationError);
        assert.deepEqual(error.errors, { targeting: ['Exactly one target.'] });
        assert.equal(server.requests.length, 1);

        server.respond({ status: 409, body: { message: 'Not a winner test.', code: 'not_a_winner_test' } });
        const conflict = (await client.notifications.pickWinner('n1', 'B').catch((e: unknown) => e)) as ConflictError;
        assert.ok(conflict instanceof ConflictError);
        assert.equal(conflict.code, 'not_a_winner_test');
        assert.deepEqual(conflict.errors, {});
    });

    it('uses HTTP <status> when the body is not JSON and never leaks the key', async () => {
        server.respond({ status: 413, headers: { 'content-type': 'text/html' }, body: '<html>Too large</html>' });
        const { client } = makeClient(server);
        const error = (await client.ping().catch((e: unknown) => e)) as ApiError;
        assert.equal(error.message, 'HTTP 413');
        assert.equal(error.body, '<html>Too large</html>');
        assert.ok(!inspect(error, { depth: 10 }).includes('sk_test_123'));
    });

    it('wraps connection failures', async () => {
        const client = new Pushee({ apiKey: 'sk_x', _baseUrl: 'http://127.0.0.1:1', maxRetries: 0 });
        const error = await client.ping().catch((e: unknown) => e);
        assert.ok(error instanceof ConnectionError);
        assert.ok(!(error as Error).message.includes('sk_x'));
    });

    it('throws TimeoutError when the server is too slow', async () => {
        const client = new Pushee({
            apiKey: 'sk_x',
            maxRetries: 0,
            timeout: 20,
            fetch: (_url, init) =>
                new Promise((_resolve, reject) => {
                    init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
                }),
        });
        const error = await client.ping().catch((e: unknown) => e);
        assert.ok(error instanceof TimeoutError);
        assert.ok(error instanceof ConnectionError);
    });
});

describe('retries', () => {
    it('retries 429 honouring Retry-After', async () => {
        server.respond(
            { status: 429, headers: { 'retry-after': '3' }, body: { message: 'Too Many Attempts.' } },
            { status: 202, body: { id: 'n1' } },
        );
        const { client, sleeps } = makeClient(server);
        const n = await client.notifications.create({ title: 'Hi', all: true });
        assert.equal(n.id, 'n1');
        assert.equal(server.requests.length, 2);
        assert.deepEqual(sleeps, [3000]);
    });

    it('gives up with RateLimitError after maxRetries', async () => {
        server.respond({ status: 429, headers: { 'retry-after': '1' }, body: { message: 'Too Many Attempts.' } });
        const { client, sleeps } = makeClient(server, { maxRetries: 2 });
        const error = (await client.ping().catch((e: unknown) => e)) as RateLimitError;
        assert.ok(error instanceof RateLimitError);
        assert.equal(error.retryAfter, 1);
        assert.equal(server.requests.length, 3);
        assert.deepEqual(sleeps, [1000, 1000]);
    });

    it('fails at once when Retry-After exceeds maxRetryDelay', async () => {
        server.respond({ status: 429, headers: { 'retry-after': '3600' }, body: { message: 'Too Many Attempts.' } });
        const { client, sleeps } = makeClient(server);
        const error = (await client.imports.create({ platform: 'ios', app_identifier: 'a', csv: 'x' }).catch((e: unknown) => e)) as RateLimitError;
        assert.ok(error instanceof RateLimitError);
        assert.equal(error.retryAfter, 3600);
        assert.equal(server.requests.length, 1);
        assert.deepEqual(sleeps, []);
    });

    it('retries 503 for GET with backoff', async () => {
        server.respond({ status: 503, body: { message: 'down' } }, { status: 503, body: { message: 'down' } }, { body: { project: 'p' } });
        const { client, sleeps } = makeClient(server);
        assert.deepEqual(await client.ping(), { project: 'p' });
        assert.equal(server.requests.length, 3);
        assert.equal(sleeps.length, 2);
        assert.ok(sleeps[0]! >= 375 && sleeps[0]! <= 625, `first backoff ${sleeps[0]}`);
        assert.ok(sleeps[1]! >= 750 && sleeps[1]! <= 1250, `second backoff ${sleeps[1]}`);
    });

    it('does not retry 503 for POST without an idempotency key', async () => {
        server.respond({ status: 503, body: { message: 'down' } }, { status: 200, body: {} });
        const { client, sleeps } = makeClient(server);
        const error = await client.subscribers.lookup(['user-42']).catch((e: unknown) => e);
        assert.ok(error instanceof ServerError);
        assert.equal(server.requests.length, 1);
        assert.deepEqual(sleeps, []);
    });

    it('never retries an SMS send and refuses an idempotency key for it', async () => {
        // The API keeps no idempotency record for SMS: a retried send could deliver twice.
        server.respond({ status: 503, body: { message: 'down' } }, { status: 200, body: {} });
        const { client, sleeps } = makeClient(server);
        const error = await client.sms.send({ body: 'Hi', to: { all: true } }).catch((e: unknown) => e);
        assert.ok(error instanceof ServerError);
        assert.equal(server.requests.length, 1);
        assert.equal(server.requests[0]!.headers['idempotency-key'], undefined);
        assert.deepEqual(sleeps, []);
        await assert.rejects(client.sms.send({ body: 'Hi', to: { all: true } }, { idempotencyKey: 'k1' }), TypeError);
        await assert.rejects(client.sms.create({ body: 'Hi', to: { all: true } }, { idempotencyKey: 'k1' }), TypeError);
        assert.equal(server.requests.length, 1);
    });

    it('retries 503 for POST with an explicit idempotency key', async () => {
        server.respond({ status: 503, body: { message: 'down' } }, { status: 200, body: { data: [], missing: [] } });
        const { client } = makeClient(server);
        await client.subscribers.lookup(['user-42'], undefined, { idempotencyKey: 'k1' });
        assert.equal(server.requests.length, 2);
        assert.equal(server.requests[1]!.headers['idempotency-key'], 'k1');
    });

    it('retries notifications.create on 503 reusing the generated idempotency key', async () => {
        server.respond({ status: 503, body: { message: 'down' } }, { status: 502, body: 'bad gateway' }, { status: 202, body: { id: 'n1' } });
        const { client } = makeClient(server);
        await client.notifications.create({ title: 'Hi', all: true });
        assert.equal(server.requests.length, 3);
        const keys = server.requests.map((r) => r.headers['idempotency-key']);
        assert.match(String(keys[0]), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
        assert.equal(keys[1], keys[0]);
        assert.equal(keys[2], keys[0]);
    });

    it('generates a new idempotency key per call and honours a given one', async () => {
        server.respond({ status: 202, body: { id: 'n1' } });
        const { client } = makeClient(server);
        await client.notifications.create({ title: 'a', all: true });
        await client.notifications.create({ title: 'a', all: true });
        await client.notifications.create({ title: 'a', all: true }, { idempotencyKey: 'order-1042' });
        const [a, b, c] = server.requests.map((r) => r.headers['idempotency-key']);
        assert.notEqual(a, b);
        assert.equal(c, 'order-1042');
    });

    it('retries network errors for GET', async () => {
        let calls = 0;
        const sleeps: number[] = [];
        const client = new Pushee({
            apiKey: 'sk_x',
            sleep: async (ms) => void sleeps.push(ms),
            fetch: async () => {
                calls++;
                if (calls === 1) throw new TypeError('fetch failed');
                return new Response(JSON.stringify({ project: 'p' }), { status: 200, headers: { 'content-type': 'application/json' } });
            },
        });
        assert.deepEqual(await client.ping(), { project: 'p' });
        assert.equal(calls, 2);
        assert.equal(sleeps.length, 1);
    });

    it('parses Retry-After as seconds or HTTP date', () => {
        assert.equal(parseRetryAfter('7'), 7);
        assert.equal(parseRetryAfter(null), null);
        assert.equal(parseRetryAfter('soon'), null);
        const now = Date.parse('2026-01-01T00:00:00Z');
        assert.equal(parseRetryAfter('Thu, 01 Jan 2026 00:00:30 GMT', now), 30);
    });
});

describe('pagination', () => {
    const pages = (req: { url: string }) => {
        const url = new URL(req.url, 'http://x');
        const cursor = url.searchParams.get('cursor');
        if (cursor === null) return { body: { data: [{ id: 'a' }, { id: 'b' }], next_cursor: 'b' } };
        if (cursor === 'b') return { body: { data: [{ id: 'c' }], next_cursor: 'c' } };
        return { body: { data: [{ id: 'd' }], next_cursor: null } };
    };

    it('returns a page with nextCursor and hasMore', async () => {
        server.respond(pages);
        const { client } = makeClient(server);
        const page = await client.notifications.list({ limit: 2, status: 'sent' });
        assert.deepEqual(page.data.map((n) => n.id), ['a', 'b']);
        assert.equal(page.nextCursor, 'b');
        assert.equal(page.hasMore, true);
        assert.equal(server.last.url, '/api/v1/notifications?limit=2&status=sent');
        const next = await page.getNextPage();
        assert.deepEqual(next?.data.map((n) => n.id), ['c']);
        assert.equal(server.last.url, '/api/v1/notifications?limit=2&status=sent&cursor=b');
    });

    it('walks every page with for await', async () => {
        server.respond(pages);
        const { client } = makeClient(server);
        const ids: string[] = [];
        for await (const n of client.notifications.list({ limit: 2 })) ids.push(n.id);
        assert.deepEqual(ids, ['a', 'b', 'c', 'd']);
        assert.equal(server.requests.length, 3);
        assert.ok(server.requests.every((r) => r.url.includes('limit=2')));
    });

    it('walks every page with iterate() and starts at a given cursor', async () => {
        server.respond(pages);
        const { client } = makeClient(server);
        const ids: string[] = [];
        for await (const s of client.subscribers.iterate({ cursor: 'b' })) ids.push(s.id);
        assert.deepEqual(ids, ['c', 'd']);
    });

    it('sends no request until awaited or iterated', async () => {
        server.respond(pages);
        const { client } = makeClient(server);
        const pending = client.journeys.list();
        await new Promise((r) => setTimeout(r, 10));
        assert.equal(server.requests.length, 0);
        await pending;
        assert.equal(server.requests.length, 1);
    });
});
