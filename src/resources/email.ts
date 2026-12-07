import { path, unwrap } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type {
    Email,
    EmailContact,
    EmailContactCreateParams,
    EmailContactListParams,
    EmailContactUpdateParams,
    EmailCreateParams,
    EmailListParams,
    RequestOptions,
} from '../types.js';
import { Resource } from './base.js';

/** Emails through your own provider. Single objects are returned without the `{"data": ...}` envelope. */
export class Emails extends Resource {
    /** Creates and queues an email. An `Idempotency-Key` is generated per call when you pass none. */
    async create(params: EmailCreateParams, options?: RequestOptions): Promise<Email> {
        return unwrap(
            await this.http.request({ method: 'POST', path: '/emails', body: params, options, autoIdempotencyKey: true }),
        );
    }

    list(params: EmailListParams = {}, options?: RequestOptions): PagePromise<Email> {
        return this.paginate('/emails', params, options);
    }

    iterate(params: EmailListParams = {}, options?: RequestOptions): AsyncIterable<Email> {
        return this.list(params, options);
    }

    async get(id: string, options?: RequestOptions): Promise<Email> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/emails/${id}`, options }));
    }

    async cancel(id: string, options?: RequestOptions): Promise<Email> {
        return unwrap(await this.http.request({ method: 'POST', path: path`/emails/${id}/cancel`, options }));
    }
}

export class EmailContacts extends Resource {
    list(params: EmailContactListParams = {}, options?: RequestOptions): PagePromise<EmailContact> {
        return this.paginate('/email-contacts', params, options);
    }

    iterate(params: EmailContactListParams = {}, options?: RequestOptions): AsyncIterable<EmailContact> {
        return this.list(params, options);
    }

    /** Creates a contact, or updates the one with the same address. */
    async create(params: EmailContactCreateParams, options?: RequestOptions): Promise<EmailContact> {
        return unwrap(await this.http.request({ method: 'POST', path: '/email-contacts', body: params, options }));
    }

    async get(id: string, options?: RequestOptions): Promise<EmailContact> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/email-contacts/${id}`, options }));
    }

    async update(id: string, params: EmailContactUpdateParams, options?: RequestOptions): Promise<EmailContact> {
        return unwrap(await this.http.request({ method: 'PATCH', path: path`/email-contacts/${id}`, body: params, options }));
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/email-contacts/${id}`, options });
    }
}
