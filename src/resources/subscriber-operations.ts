import { path } from '../core.js';
import type { RequestOptions, SubscriberOperation, SubscriberOperationParams } from '../types.js';
import { Resource } from './base.js';

/** Bulk tag, untag, delete or CSV export of many devices, in the background. */
export class SubscriberOperations extends Resource {
    /** Queues the operation; poll {@link SubscriberOperations.get} until `status` is `completed` or `failed`. */
    start(params: SubscriberOperationParams, options?: RequestOptions): Promise<SubscriberOperation> {
        return this.http.request({ method: 'POST', path: '/subscriber-operations', body: params, options });
    }

    /** Progress of an operation or of a user merge. A finished export has a `download_url`. */
    get(id: string, options?: RequestOptions): Promise<SubscriberOperation> {
        return this.http.request({ method: 'GET', path: path`/subscriber-operations/${id}`, options });
    }
}
