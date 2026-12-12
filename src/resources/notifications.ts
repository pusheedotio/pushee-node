import { path } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type { Notification, NotificationCreateParams, NotificationListParams, RequestOptions, RetryFailedResult } from '../types.js';
import { Resource } from './base.js';

export class Notifications extends Resource {
    /**
     * Creates (sends or schedules) a notification. An `Idempotency-Key` is generated per call when you pass none, so
     * automatic retries never send twice. Pass your own key to make retries across processes safe too.
     */
    create(params: NotificationCreateParams, options?: RequestOptions): Promise<Notification> {
        return this.http.request({ method: 'POST', path: '/notifications', body: params, options, autoIdempotencyKey: true });
    }

    /** Lists notifications, newest first. `await` for one page or `for await` over every notification. */
    list(params: NotificationListParams = {}, options?: RequestOptions): PagePromise<Notification> {
        return this.paginate('/notifications', params, options);
    }

    /** Walks every notification matching `params`. */
    iterate(params: NotificationListParams = {}, options?: RequestOptions): AsyncIterable<Notification> {
        return this.list(params, options);
    }

    get(id: string, options?: RequestOptions): Promise<Notification> {
        return this.http.request({ method: 'GET', path: path`/notifications/${id}`, options });
    }

    cancel(id: string, options?: RequestOptions): Promise<Notification> {
        return this.http.request({ method: 'POST', path: path`/notifications/${id}/cancel`, options });
    }

    /** Picks the winner of an A/B test in `winner` mode now. Without `variant` the current leader is sent. */
    pickWinner(id: string, variant?: string | null, options?: RequestOptions): Promise<Notification> {
        return this.http.request({
            method: 'POST',
            path: path`/notifications/${id}/ab-test/winner`,
            body: variant ? { variant } : {},
            options,
        });
    }

    /**
     * Sends a finished (`sent` or `failed`) notification again to the devices whose delivery failed for a temporary
     * reason. The notification is `sending` again until the retry has finished.
     */
    retryFailed(id: string, options?: RequestOptions): Promise<RetryFailedResult> {
        return this.http.request({ method: 'POST', path: path`/notifications/${id}/retry-failed`, options });
    }
}
