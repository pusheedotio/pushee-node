# @pushee/node

[![CI](https://github.com/pusheedotio/pushee-node/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pusheedotio/pushee-node/actions/workflows/ci.yml)

The Node.js server SDK for [Pushee](https://pushee.io), the push, SMS and email platform. It wraps the REST API (`/api/v1`), retries what is safe to retry, makes sends idempotent, pages through lists and verifies webhooks.

- TypeScript, ESM and CommonJS, no runtime dependencies (global `fetch`, `node:crypto`).
- Node.js 18 or newer.
- REST reference: <https://pushee.io/docs/rest-api>. Webhooks: <https://pushee.io/docs/webhooks>.

## Install

```bash
npm install @pushee/node
```

## Configure

```ts
import { Pushee } from '@pushee/node';
// const { Pushee } = require('@pushee/node');

const pushee = new Pushee({
    apiKey: process.env.PUSHEE_API_KEY, // REST key sk_..., keep it on your server
});
```

| Option | Default | Meaning |
| --- | --- | --- |
| `apiKey` | `PUSHEE_API_KEY` | REST key (`sk_...`). Required |
| `timeout` | `30000` | Per-attempt timeout in milliseconds |
| `maxRetries` | `2` | Retries after the first attempt (up to 3 attempts) |
| `maxRetryDelay` | `60000` | Longest `Retry-After` (ms) the client waits for; a longer one fails at once with `RateLimitError` |
| `fetch` | global `fetch` | A custom fetch (proxy agents, tests) |
| `defaultHeaders` | `{}` | Headers for every request |

Every method takes an optional last argument `{ idempotencyKey, timeout, maxRetries, signal, headers }`.

The key is never logged, put in an error message or shown by `console.log(pushee)`.

## Send a notification

```ts
const notification = await pushee.notifications.create({
    title: 'Order shipped',
    body: 'Your order #1042 is on its way.',
    data: { order_id: '1042' },
    external_ids: ['user-42'],
}, { idempotencyKey: 'order-1042-shipped' });

console.log(notification.id, notification.status); // "queued"
```

Targeting is exactly one of `all: true`, `subscriber_ids`, `external_ids`, `segment_id` or `filters`. Every field of the API is accepted (`schedule`, `localized`, `template_id`, `actions`, `variants` + `ab_test`, ...), and unknown fields are sent as they are, so new API fields work before the SDK knows them.

## Upload an image

```ts
import { readFile } from 'node:fs/promises';

const { url } = await pushee.media.upload(await readFile('banner.png'));   // JPEG, PNG, GIF or WebP, at most 5 MiB
await pushee.notifications.create({ title: 'New arrivals', image_url: url, all: true });
```

`upload()` takes a `Buffer`, `Uint8Array`, `ArrayBuffer`, `Blob`, or a string that is already base64 (a `data:` URL is fine). A refused file is a `ValidationError` and is not retried.

## Resources

```ts
// Notifications
await pushee.notifications.create({ title: 'Hi', all: true, schedule: { mode: 'local', time: '09:30' } });
await pushee.notifications.get(id);
await pushee.notifications.cancel(id);
await pushee.notifications.pickWinner(id, 'B');          // A/B test in winner mode; omit the variant for the leader
await pushee.notifications.retryFailed(id);              // resend temporarily failed deliveries
const page = await pushee.notifications.list({ status: 'sent', limit: 50 });

// Templates and segments
const { data: templates } = await pushee.templates.list();
await pushee.templates.create({ name: 'Order shipped', title: 'Your order shipped' });
await pushee.templates.update(templateId, { body: null });
await pushee.templates.delete(templateId);
await pushee.segments.create({ name: 'iOS in Germany', definition: { match: 'all', rules: [
    { field: 'platform', op: 'eq', value: 'ios' },
    { field: 'country', op: 'eq', value: 'DE' },
] } });
const segment = await pushee.segments.get(segmentId);   // with estimated_count

// Recurring notifications
const digest = await pushee.recurrences.create({
    name: 'Weekly digest', title: 'Your week', segment_id: segmentId,
    schedule: { frequency: 'weekly', weekdays: ['mon'], time: '09:00', timezone: 'Europe/Berlin' },
});
await pushee.recurrences.pause(digest.id);
await pushee.recurrences.resume(digest.id);
const { data: recurrences } = await pushee.recurrences.list();

// Typed attributes
await pushee.attributes.create({ key: 'seats', type: 'number' });

// Subscribers (devices)
for await (const s of pushee.subscribers.list({ platform: 'ios', tag_key: 'plan', tag_value: 'pro' })) { /* ... */ }
await pushee.subscribers.updateTags(subscriberId, { plan: 'pro', trial: null });   // null removes a tag
await pushee.subscribers.setExternalId(subscriberId, 'user-42');                    // null clears it
const { data, missing } = await pushee.subscribers.lookup(['user-42'], true);       // verified devices only
await pushee.subscribers.delete(subscriberId);

// Bulk operations on devices (tag, untag, delete, CSV export)
const op = await pushee.subscriberOperations.start({ type: 'tag', key: 'plan', value: 'pro', selection: { mode: 'ids', ids: [subscriberId] } });
await pushee.subscriberOperations.get(op.id);            // poll until status is completed; exports have a download_url

// Users (GDPR)
await pushee.users.get('user/42');                       // the external id is percent-encoded for you
await pushee.users.updateAliases('user-42', { crm_id: 'C-1009' });
const dump = await pushee.users.export('user-42');
const erasure = await pushee.users.erase('user-42');
await pushee.users.getErasure(erasure.id);
await pushee.users.merge('anon-7', 'user-42');           // a subscriber operation to poll
const { data: consent } = await pushee.users.consent('user-42', { channel: 'email' });

// Custom events
await pushee.events.record([{ name: 'purchase', external_id: 'user-42', value: 49.9 }]);

// Webhook endpoints
const endpoint = await pushee.webhooks.create({ url: 'https://hooks.example.com/pushee', events: ['*'] });
console.log(endpoint.secret);                            // shown once
await pushee.webhooks.rotateSecret(endpoint.id, 24);
await pushee.webhooks.test(endpoint.id);

// OneSignal import
const job = await pushee.imports.create({ platform: 'ios', app_identifier: 'com.acme.app', csv });
const report = await pushee.imports.errors(job.id);      // CSV text

// SMS
await pushee.sms.subscribers.create({ phone: '+4915112345678', external_id: 'user-42' });
const sms = await pushee.sms.send({ body: 'Your code is 123456', to: { phone_numbers: ['+4915112345678'] } });
for await (const message of pushee.sms.messages(sms.id)) { /* ... */ }

// Email
await pushee.emailContacts.create({ email: 'ada@example.com', consent_source: 'signup_form' });
await pushee.emails.create({ to: ['ada@example.com'], subject: 'Your receipt', html: '<p>Paid.</p>' });

// WhatsApp
await pushee.whatsapp.subscribers.create({ phone: '+4915112345678', opt_in: true, external_id: 'user-42' });
const { data: waTemplates } = await pushee.whatsapp.listTemplates({ status: 'APPROVED' });
const wa = await pushee.whatsapp.send({ external_id: 'user-42', template: { name: 'order_shipped', language: 'en', parameters: { body: ['1042'] } } });
await pushee.whatsapp.get(wa.id);
await pushee.whatsapp.subscribers.optOut(waSubscriberId);

// In-app messages and the Message Center inbox
await pushee.inAppMessages.create({
    name: 'Welcome', status: 'active', triggers: [{ type: 'session_start' }], frequency: { type: 'once' },
    content: { layout: 'modal', title: 'Welcome!', body: 'Take the tour.' },
});
const inbox = await pushee.inbox.list({ external_id: 'user-42', unread: true });
inbox.response.unread_count;                             // the whole inbox
await pushee.inbox.update(inbox.data[0]!.id, { read: true });

// Journeys
await pushee.journeys.enroll(journeyId, { external_id: 'user-42' });
await pushee.journeys.stats(journeyId);

// Live Activities
await pushee.liveActivities.update('order-1042', { content_state: { status: 'on_the_way', eta_minutes: 12 } });
await pushee.liveActivities.end('order-1042', { dismissal_date: Math.floor(Date.now() / 1000) + 3600 });

// Health
await pushee.ping();                                     // { project: '...' }
```

SMS, WhatsApp, email and Live Activity endpoints wrap single objects in `{"data": {...}}`; the SDK returns the inner object.

## Pagination

Cursor lists (notifications, subscribers, journeys, in-app messages, inbox, emails, email contacts, SMS subscribers, SMS messages, WhatsApp subscribers) return a `PagePromise`:

```ts
const page = await pushee.subscribers.list({ limit: 100 });
page.data;          // this page
page.nextCursor;    // string or null
page.hasMore;
page.response;      // the raw answer, with extra fields such as the inbox's unread_count
const next = await page.getNextPage();   // null on the last page

for await (const subscriber of pushee.subscribers.list({ limit: 100 })) {
    // every subscriber of every page
}
```

`iterate(params)` is the same as iterating `list(params)`. Templates, segments, webhooks, recurring notifications, attributes and WhatsApp templates are not paginated: `list()` returns `{ data }`.

## Errors

```ts
import { ValidationError, QuotaExceededError, RateLimitError, ApiError } from '@pushee/node';

try {
    await pushee.notifications.create({ title: 'Hi', all: true });
} catch (error) {
    if (error instanceof ValidationError) console.log(error.errors);       // { field: ['message'] }
    else if (error instanceof QuotaExceededError) console.log(error.code); // push_limit_reached
    else if (error instanceof RateLimitError) console.log(error.retryAfter);
    else if (error instanceof ApiError) console.log(error.status, error.message);
    else throw error;
}
```

| Class | When |
| --- | --- |
| `AuthenticationError` | 401 |
| `QuotaExceededError` | 402 (`code`: `push_limit_reached`, `sms_limit_reached`, `email_limit_reached`, ...) |
| `PermissionDeniedError` | 403 |
| `MissingScopeError` | 403 because the REST key lacks the operation's scope; `requiredScope` names it (for example `notifications:write`). Extends `PermissionDeniedError` |
| `NotFoundError` | 404 |
| `ConflictError` | 409 (see `code`) |
| `ValidationError` | 422 (see `errors`) |
| `RateLimitError` | 429 (`retryAfter` seconds) |
| `ServerError` | 5xx |
| `ApiError` | any other non-2xx; base of the above (`status`, `message`, `code`, `errors`, `body`, `headers`) |
| `ConnectionError`, `TimeoutError` | no answer |
| `PusheeError` | base of everything |

## Retries and idempotency

- A `429` is always retried (the request was not processed), after `Retry-After`. A `Retry-After` longer than `maxRetryDelay` fails at once (hourly limits such as imports send long ones).
- `500`, `502`, `503`, `504`, network errors and timeouts are retried only when repeating is safe: `GET`, `PUT`, `PATCH`, `DELETE`, or a `POST` with an `Idempotency-Key`.
- Backoff without `Retry-After`: 0.5 s, 1 s, 2 s, ... (at most 8 s) with ±25 % jitter.
- `notifications.create`, `emails.create` and `liveActivities.start` / `update` / `end` send a fresh UUID `Idempotency-Key` per call when you pass none, so a retry never sends twice. Pass your own key (for example derived from your order id) to make retries across processes or restarts safe as well; a replay answers `200` with the original object.
- `sms.send` and `whatsapp.send` have no idempotency on the server: they refuse an `idempotencyKey` and are never retried after a `5xx` or a network error; check `sms.get` / `whatsapp.get` before sending again.

## Webhooks

Verify the `Pushee-Signature` header against the **raw** body:

```ts
import express from 'express';
import { constructWebhookEvent, WebhookSignatureError } from '@pushee/node';

const app = express();

app.post('/pushee', express.raw({ type: 'application/json' }), (req, res) => {
    let event;
    try {
        event = constructWebhookEvent(req.body, req.get('Pushee-Signature'), process.env.PUSHEE_WEBHOOK_SECRET!);
    } catch (error) {
        if (error instanceof WebhookSignatureError) return res.sendStatus(400);
        throw error;
    }
    // Skip event.id if you have seen it, queue the work, answer 2xx fast.
    res.sendStatus(204);
});
```

- `verifyWebhookSignature(payload, header, secret, { tolerance = 300, now })` returns a boolean.
- `constructWebhookEvent(...)` returns the parsed event or throws `WebhookSignatureError`.
- `signWebhookPayload(payload, secret, timestamp)` builds a header for your tests.
- The same functions are on `Webhook` (`Webhook.verify`, `Webhook.constructEvent`, `Webhook.sign`).
- During a secret rotation two `v1=` signatures are sent; either one matching is accepted.

## Identity verification

When your project requires identity verification, your backend gives the signed-in user's app an identity hash:

```ts
import { identityHash } from '@pushee/node';

const hash = identityHash('user-42', process.env.PUSHEE_IDENTITY_SECRET!); // lowercase hex HMAC-SHA256
```

## Development

```bash
npm install
npm test          # compiles with tsc and runs node:test against a local HTTP mock
npm run typecheck
npm run build     # dist/esm and dist/cjs
```

## License

MIT
