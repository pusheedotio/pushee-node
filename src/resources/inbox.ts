import { path } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type { InboxListParams, InboxMessage, InboxMessageUpdateParams, RequestOptions } from '../types.js';
import { Resource } from './base.js';

/** Message Center inboxes. */
export class Inbox extends Resource {
    /**
     * One inbox, newest first: name it with exactly one of `subscriber` or `external_id`. The page's
     * `response.unread_count` counts the whole inbox.
     */
    list(params: InboxListParams, options?: RequestOptions): PagePromise<InboxMessage> {
        const { unread, ...rest } = params;
        const query = unread === undefined ? rest : { ...rest, unread: unread === true || unread === 1 ? 1 : 0 };
        return this.paginate('/inbox', query, options);
    }

    iterate(params: InboxListParams, options?: RequestOptions): AsyncIterable<InboxMessage> {
        return this.list(params, options);
    }

    get(id: string, options?: RequestOptions): Promise<InboxMessage> {
        return this.http.request({ method: 'GET', path: path`/inbox/${id}`, options });
    }

    /** `{ read: true }` marks the message read, `{ read: false }` unread, on every device of its owner. */
    update(id: string, params: InboxMessageUpdateParams, options?: RequestOptions): Promise<InboxMessage> {
        return this.http.request({ method: 'PATCH', path: path`/inbox/${id}`, body: params, options });
    }

    /** Deletes the message on every device of its owner. */
    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/inbox/${id}`, options });
    }
}
