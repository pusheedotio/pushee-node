# Changelog

All notable changes to `@pushee/node` are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the package uses [semantic versioning](https://semver.org/).

## [1.3.0]

### Added

- `media.upload(file)`: stores a JPEG, PNG, GIF or WebP image (at most 5 MiB) and returns `{ url }` for any `image_url`. Takes a `Buffer`, `Uint8Array`, `ArrayBuffer`, `Blob` or a base64 / `data:` URL string.
- `notifications.retryFailed(id)`: sends a finished notification again to the devices whose delivery failed for a temporary reason.
- `recurrences`: recurring notifications (`list`, `create`, `get`, `update`, `delete`, `pause`, `resume`).
- `inAppMessages`: `list`, `iterate`, `create`, `get`, `update`, `delete`.
- `inbox`: the Message Center over REST (`list`, `iterate`, `get`, `update`, `delete`).
- `subscriberOperations.start()` / `get()`: bulk tag, untag, delete or CSV export of devices in the background.
- `users.merge(externalId, into)` and `users.consent(externalId, params)` (the consent history).
- `whatsapp`: `send`, `get`, `listTemplates`, and `whatsapp.subscribers` (`list`, `iterate`, `create`, `get`, `delete`, `optOut`). Like `sms.send`, `whatsapp.send` refuses an `idempotencyKey` and is never retried after a 5xx or a network error.
- `attributes`: typed attributes (`list`, `create`, `get`, `update`, `delete`).
- `Page.response`: the raw answer of a page, with extra fields such as the inbox's `unread_count`.
- `ApiScope` includes `whatsapp:read`, `whatsapp:write`, `attributes:read`, `attributes:write`, `chat:read`, `chat:write`, `config:read` and `config:write`.

### Changed

- Dev dependency `@types/node` 22.20.8.

## [1.2.2]

### Changed

- Built with TypeScript 7 (the CommonJS build resolves modules with `Bundler` instead of the removed `Node10`). The published ESM and CommonJS entry points and types are unchanged.

## [1.2.1]

### Fixed

- `ImportCreateParams`: `platform` and `app_identifier` are optional, as the API treats them (a CSV with `onesignal_id` needs neither).

## [1.2.0]

### Added

- `Subscriber.status` can be `waiting` (a push subscription imported from the OneSignal dashboard export, not sendable until a device of the app takes it over), `Subscriber.onesignal_id`, and `app_identifier` is `null` for waiting subscribers.
- The `ai:write` scope in the `ApiScope` type (the AI writer, segment builder and result insights).

## [1.1.0]

### Added

- `ApiScope` includes `inbox:read` and `inbox:write`.

### Changed

- `sms.send()` / `sms.create()` refuse an `idempotencyKey` (`TypeError`) and are never retried after a 5xx or a network error: the API keeps no idempotency record for SMS sends, so a retry could deliver twice.
- `SmsSubscriberListParams` and `SmsMessageListParams` no longer offer `limit`: those lists have a fixed page size.

## [1.0.0]

### Added

- `Pushee` client for the REST API (`/api/v1`): API key from options or `PUSHEE_API_KEY`, timeout, custom `fetch`.
- Resources: `notifications` (incl. A/B `pickWinner`), `templates`, `segments`, `subscribers`, `users` (aliases, export, erasure), `events`, `webhooks`, `imports`, `ping`, `sms` (+ `sms.subscribers`), `emails`, `emailContacts`, `journeys`, `liveActivities`.
- Automatic retries for 429 (honouring `Retry-After`) and, for requests that are safe to repeat, 5xx and network errors.
- Automatic `Idempotency-Key` for `notifications.create`, `emails.create` and `liveActivities.start/update/end`.
- Cursor pagination: `await list()` for a page, `for await (... of list())` or `iterate()` for every item.
- Typed errors (`AuthenticationError`, `MissingScopeError` with `requiredScope`, `QuotaExceededError`, `ValidationError`, `RateLimitError`, ...).
- Webhook signature verification (`verifyWebhookSignature`, `constructWebhookEvent`, `signWebhookPayload`) and `identityHash`.
- `ApiScope` type with the REST key scopes.
- ESM and CommonJS builds with type declarations; no runtime dependencies.
