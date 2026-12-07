import { path, unwrap } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type {
    RequestOptions,
    SmsSend,
    SmsMessage,
    SmsMessageListParams,
    SmsSendParams,
    SmsSubscriber,
    SmsSubscriberCreateParams,
    SmsSubscriberListParams,
    SmsSubscriberUpdateParams,
    TagChanges,
} from '../types.js';
import { Resource } from './base.js';

/** SMS subscribers (phone numbers). Single objects are returned without the API's `{"data": ...}` envelope. */
export class SmsSubscribers extends Resource {
    list(params: SmsSubscriberListParams = {}, options?: RequestOptions): PagePromise<SmsSubscriber> {
        return this.paginate('/sms/subscribers', params, options);
    }

    iterate(params: SmsSubscriberListParams = {}, options?: RequestOptions): AsyncIterable<SmsSubscriber> {
        return this.list(params, options);
    }

    /** Adds a number, or updates the subscriber that already has it. */
    async create(params: SmsSubscriberCreateParams, options?: RequestOptions): Promise<SmsSubscriber> {
        return unwrap(await this.http.request({ method: 'POST', path: '/sms/subscribers', body: params, options }));
    }

    async get(id: string, options?: RequestOptions): Promise<SmsSubscriber> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/sms/subscribers/${id}`, options }));
    }

    async update(id: string, params: SmsSubscriberUpdateParams, options?: RequestOptions): Promise<SmsSubscriber> {
        return unwrap(await this.http.request({ method: 'PATCH', path: path`/sms/subscribers/${id}`, body: params, options }));
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/sms/subscribers/${id}`, options });
    }

    async updateTags(id: string, tags: TagChanges, options?: RequestOptions): Promise<SmsSubscriber> {
        return unwrap(await this.http.request({ method: 'PUT', path: path`/sms/subscribers/${id}/tags`, body: { tags }, options }));
    }

    async setExternalId(id: string, externalId: string | null, options?: RequestOptions): Promise<SmsSubscriber> {
        return unwrap(
            await this.http.request({
                method: 'PUT',
                path: path`/sms/subscribers/${id}/external-id`,
                body: { external_id: externalId },
                options,
            }),
        );
    }
}

/** SMS through your own Android gateways. */
export class Sms extends Resource {
    readonly subscribers: SmsSubscribers;

    constructor(...args: ConstructorParameters<typeof Resource>) {
        super(...args);
        this.subscribers = new SmsSubscribers(this.http);
    }

    /**
     * Sends one SMS text to an audience (`to`). The API keeps no idempotency record for SMS sends, so this call
     * refuses an `idempotencyKey` and is never retried after a 5xx or a network error (it could deliver twice);
     * check {@link Sms.get} before sending again.
     */
    async send(params: SmsSendParams, options?: RequestOptions): Promise<SmsSend> {
        if (options?.idempotencyKey !== undefined) {
            throw new TypeError('sms.send() takes no idempotencyKey: the API has no idempotency for SMS sends');
        }
        return unwrap(await this.http.request({ method: 'POST', path: '/sms', body: params, options }));
    }

    /** Alias of {@link Sms.send}. */
    create(params: SmsSendParams, options?: RequestOptions): Promise<SmsSend> {
        return this.send(params, options);
    }

    async get(id: string, options?: RequestOptions): Promise<SmsSend> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/sms/${id}`, options }));
    }

    /** The messages of a send, in creation order. */
    messages(id: string, params: SmsMessageListParams = {}, options?: RequestOptions): PagePromise<SmsMessage> {
        return this.paginate(path`/sms/${id}/messages`, params, options);
    }

    async cancel(id: string, options?: RequestOptions): Promise<SmsSend> {
        return unwrap(await this.http.request({ method: 'POST', path: path`/sms/${id}/cancel`, options }));
    }
}
