import { path } from '../core.js';
import type {
    ListResponse,
    RequestOptions,
    WebhookEndpoint,
    WebhookEndpointCreateParams,
    WebhookEndpointUpdateParams,
    WebhookTestResult,
} from '../types.js';
import { Resource } from './base.js';

/** Webhook endpoints. To verify incoming requests use {@link Webhook} / `verifyWebhookSignature`. */
export class Webhooks extends Resource {
    list(options?: RequestOptions): Promise<ListResponse<WebhookEndpoint>> {
        return this.http.request({ method: 'GET', path: '/webhooks', options });
    }

    /** Creates an endpoint. The answer carries its `secret`, once. */
    create(params: WebhookEndpointCreateParams, options?: RequestOptions): Promise<WebhookEndpoint> {
        return this.http.request({ method: 'POST', path: '/webhooks', body: params, options });
    }

    get(id: string, options?: RequestOptions): Promise<WebhookEndpoint> {
        return this.http.request({ method: 'GET', path: path`/webhooks/${id}`, options });
    }

    update(id: string, params: WebhookEndpointUpdateParams, options?: RequestOptions): Promise<WebhookEndpoint> {
        return this.http.request({ method: 'PATCH', path: path`/webhooks/${id}`, body: params, options });
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/webhooks/${id}`, options });
    }

    /**
     * Gives the endpoint a new secret (in the answer, once). The previous one keeps signing for
     * `gracePeriodHours` (0 to 72, server default 24).
     */
    rotateSecret(id: string, gracePeriodHours?: number, options?: RequestOptions): Promise<WebhookEndpoint> {
        return this.http.request({
            method: 'POST',
            path: path`/webhooks/${id}/rotate-secret`,
            body: gracePeriodHours === undefined ? {} : { grace_period_hours: gracePeriodHours },
            options,
        });
    }

    /** Queues a `webhook.test` event for this endpoint. */
    test(id: string, options?: RequestOptions): Promise<WebhookTestResult> {
        return this.http.request({ method: 'POST', path: path`/webhooks/${id}/test`, options });
    }
}
