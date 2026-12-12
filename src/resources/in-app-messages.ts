import { path } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type {
    InAppMessage,
    InAppMessageCreateParams,
    InAppMessageListParams,
    InAppMessageUpdateParams,
    RequestOptions,
} from '../types.js';
import { Resource } from './base.js';

/** In-app messages shown by the mobile and web SDKs, with their counters. */
export class InAppMessages extends Resource {
    /** Newest first. */
    list(params: InAppMessageListParams = {}, options?: RequestOptions): PagePromise<InAppMessage> {
        return this.paginate('/in-app-messages', params, options);
    }

    iterate(params: InAppMessageListParams = {}, options?: RequestOptions): AsyncIterable<InAppMessage> {
        return this.list(params, options);
    }

    /** Creates a message; `status` defaults to `draft`. */
    create(params: InAppMessageCreateParams, options?: RequestOptions): Promise<InAppMessage> {
        return this.http.request({ method: 'POST', path: '/in-app-messages', body: params, options });
    }

    get(id: string, options?: RequestOptions): Promise<InAppMessage> {
        return this.http.request({ method: 'GET', path: path`/in-app-messages/${id}`, options });
    }

    /** Replaces the top-level fields you send (`content` as a whole). Set `status` to `paused` or `archived` to stop it. */
    update(id: string, params: InAppMessageUpdateParams, options?: RequestOptions): Promise<InAppMessage> {
        return this.http.request({ method: 'PATCH', path: path`/in-app-messages/${id}`, body: params, options });
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/in-app-messages/${id}`, options });
    }
}
