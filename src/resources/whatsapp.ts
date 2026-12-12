import { path, unwrap } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type {
    RequestOptions,
    WhatsAppMessage,
    WhatsAppSendParams,
    WhatsAppSubscriber,
    WhatsAppSubscriberCreateParams,
    WhatsAppSubscriberListParams,
    WhatsAppTemplateList,
    WhatsAppTemplateListParams,
} from '../types.js';
import { Resource } from './base.js';

/** WhatsApp subscribers (opted-in numbers). Single objects are returned without the `{"data": ...}` envelope. */
export class WhatsAppSubscribers extends Resource {
    /** Oldest first, 100 per page. */
    list(params: WhatsAppSubscriberListParams = {}, options?: RequestOptions): PagePromise<WhatsAppSubscriber> {
        return this.paginate('/whatsapp/subscribers', params, options);
    }

    iterate(params: WhatsAppSubscriberListParams = {}, options?: RequestOptions): AsyncIterable<WhatsAppSubscriber> {
        return this.list(params, options);
    }

    /**
     * Records that the owner of a number explicitly agreed to WhatsApp messages from you (`opt_in: true`). Adds the
     * number, or updates and re-subscribes the subscriber that already has it.
     */
    async create(params: WhatsAppSubscriberCreateParams, options?: RequestOptions): Promise<WhatsAppSubscriber> {
        return unwrap(await this.http.request({ method: 'POST', path: '/whatsapp/subscribers', body: params, options }));
    }

    async get(id: string, options?: RequestOptions): Promise<WhatsAppSubscriber> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/whatsapp/subscribers/${id}`, options }));
    }

    /** Deletes the number and its tags. To keep the opt-out on record, use {@link WhatsAppSubscribers.optOut}. */
    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/whatsapp/subscribers/${id}`, options });
    }

    /** Unsubscribes the number and cancels the messages still queued for it. */
    async optOut(id: string, options?: RequestOptions): Promise<WhatsAppSubscriber> {
        return unwrap(await this.http.request({ method: 'POST', path: path`/whatsapp/subscribers/${id}/opt-out`, options }));
    }
}

/** WhatsApp Business through your own Cloud API account. */
export class WhatsApp extends Resource {
    readonly subscribers: WhatsAppSubscribers;

    constructor(...args: ConstructorParameters<typeof Resource>) {
        super(...args);
        this.subscribers = new WhatsAppSubscribers(this.http);
    }

    /**
     * Sends one template or text message to one recipient. The API keeps no idempotency record for WhatsApp sends,
     * so this call refuses an `idempotencyKey` and is never retried after a 5xx or a network error (it could deliver
     * twice); check {@link WhatsApp.get} before sending again.
     */
    async send(params: WhatsAppSendParams, options?: RequestOptions): Promise<WhatsAppMessage> {
        if (options?.idempotencyKey !== undefined) {
            throw new TypeError('whatsapp.send() takes no idempotencyKey: the API has no idempotency for WhatsApp sends');
        }
        return unwrap(await this.http.request({ method: 'POST', path: '/whatsapp/messages', body: params, options }));
    }

    /** One message with its delivery status. */
    async get(id: string, options?: RequestOptions): Promise<WhatsAppMessage> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/whatsapp/messages/${id}`, options }));
    }

    /** The connected account's message templates as last synced. `sendable` marks those Pushee can fill. */
    listTemplates(params: WhatsAppTemplateListParams = {}, options?: RequestOptions): Promise<WhatsAppTemplateList> {
        return this.http.request({ method: 'GET', path: '/whatsapp/templates', query: params, options });
    }
}
