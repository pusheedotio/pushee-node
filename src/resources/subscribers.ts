import { path } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type { RequestOptions, Subscriber, SubscriberListParams, SubscriberLookupResult, TagChanges } from '../types.js';
import { Resource } from './base.js';

export class Subscribers extends Resource {
    /** Lists push subscribers (devices), newest first. */
    list(params: SubscriberListParams = {}, options?: RequestOptions): PagePromise<Subscriber> {
        return this.paginate('/subscribers', params, options);
    }

    iterate(params: SubscriberListParams = {}, options?: RequestOptions): AsyncIterable<Subscriber> {
        return this.list(params, options);
    }

    get(id: string, options?: RequestOptions): Promise<Subscriber> {
        return this.http.request({ method: 'GET', path: path`/subscribers/${id}`, options });
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/subscribers/${id}`, options });
    }

    /** Sets, changes and removes (`null`) tags. */
    updateTags(id: string, tags: TagChanges, options?: RequestOptions): Promise<Subscriber> {
        return this.http.request({ method: 'PUT', path: path`/subscribers/${id}/tags`, body: { tags }, options });
    }

    /** Sets the external id, or clears it with `null`. */
    setExternalId(id: string, externalId: string | null, options?: RequestOptions): Promise<Subscriber> {
        return this.http.request({
            method: 'PUT',
            path: path`/subscribers/${id}/external-id`,
            body: { external_id: externalId },
            options,
        });
    }

    /**
     * Finds the devices behind external ids. Pass `verifiedOnly: true` for sensitive pushes when your project
     * requires identity verification.
     */
    lookup(externalIds: string[], verifiedOnly?: boolean, options?: RequestOptions): Promise<SubscriberLookupResult> {
        const body: Record<string, unknown> = { external_ids: externalIds };
        if (verifiedOnly !== undefined) body.verified_only = verifiedOnly;
        return this.http.request({ method: 'POST', path: '/subscribers/lookup', body, options });
    }
}
