/** Base class of every error the SDK throws. */
export class PusheeError extends Error {
    constructor(message: string, options?: { cause?: unknown }) {
        super(message, options);
        this.name = new.target.name;
    }
}

export interface ApiErrorInit {
    status: number;
    message: string;
    code: string | null;
    errors: Record<string, string[]>;
    body: unknown;
    headers: Headers;
}

/** The API answered with a non-2xx status. */
export class ApiError extends PusheeError {
    /** HTTP status code. */
    readonly status: number;
    /** Machine-readable `code` from the body (for example `push_limit_reached`), or `null`. */
    readonly code: string | null;
    /** Field errors of a 422 (`{"field": ["message", ...]}`); empty otherwise. */
    readonly errors: Record<string, string[]>;
    /** Parsed JSON body, or the raw text when the body is not JSON. */
    readonly body: unknown;
    /** Response headers. */
    readonly headers: Headers;

    constructor(init: ApiErrorInit) {
        super(init.message);
        this.status = init.status;
        this.code = init.code;
        this.errors = init.errors;
        this.body = init.body;
        this.headers = init.headers;
    }
}

/** 401: missing, unknown, revoked or wrong-type key. */
export class AuthenticationError extends ApiError {}
/** 402: a monthly quota (push, SMS, email, subscribers) is used up; see `code`. */
export class QuotaExceededError extends ApiError {}
/** 403. */
export class PermissionDeniedError extends ApiError {}

/** 403: the REST key lacks the scope the operation needs (`requiredScope`, for example `notifications:write`). */
export class MissingScopeError extends PermissionDeniedError {
    readonly requiredScope: string;

    constructor(init: ApiErrorInit & { requiredScope: string }) {
        super(init);
        this.requiredScope = init.requiredScope;
    }
}

/** 404. */
export class NotFoundError extends ApiError {}
/** 409: the resource is in a state that does not allow the call; see `code`. */
export class ConflictError extends ApiError {}
/** 422: see `errors`. */
export class ValidationError extends ApiError {}

/** 429: rate limited. `retryAfter` is the server's `Retry-After` in seconds, or `null`. */
export class RateLimitError extends ApiError {
    readonly retryAfter: number | null;

    constructor(init: ApiErrorInit & { retryAfter: number | null }) {
        super(init);
        this.retryAfter = init.retryAfter;
    }
}

/** 5xx. */
export class ServerError extends ApiError {}

/** The request did not get an answer (DNS, connection refused, reset, ...). */
export class ConnectionError extends PusheeError {}

/** The request took longer than the configured timeout. */
export class TimeoutError extends ConnectionError {}

/** A webhook request failed signature verification or its body is not valid JSON. */
export class WebhookSignatureError extends PusheeError {}

/** @internal */
export function createApiError(status: number, body: unknown, headers: Headers, retryAfter: number | null): ApiError {
    const obj = body !== null && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
    const message = obj && typeof obj.message === 'string' && obj.message !== '' ? obj.message : `HTTP ${status}`;
    const code = obj && typeof obj.code === 'string' ? obj.code : null;
    const errors = obj && obj.errors !== null && typeof obj.errors === 'object' && !Array.isArray(obj.errors)
        ? (obj.errors as Record<string, string[]>)
        : {};
    const init: ApiErrorInit = { status, message, code, errors, body, headers };

    switch (true) {
        case status === 401: return new AuthenticationError(init);
        case status === 402: return new QuotaExceededError(init);
        case status === 403:
            return obj && typeof obj.required_scope === 'string'
                ? new MissingScopeError({ ...init, requiredScope: obj.required_scope })
                : new PermissionDeniedError(init);
        case status === 404: return new NotFoundError(init);
        case status === 409: return new ConflictError(init);
        case status === 422: return new ValidationError(init);
        case status === 429: return new RateLimitError({ ...init, retryAfter });
        case status >= 500: return new ServerError(init);
        default: return new ApiError(init);
    }
}
