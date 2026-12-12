import { path } from '../core.js';
import type { Attribute, AttributeCreateParams, AttributeUpdateParams, ListResponse, RequestOptions } from '../types.js';
import { Resource } from './base.js';

/** Typed attributes: tag keys declared as `string`, `number`, `boolean` or `date`. */
export class Attributes extends Resource {
    /** Every declared attribute (at most 100), by key. Not paginated. */
    list(options?: RequestOptions): Promise<ListResponse<Attribute>> {
        return this.http.request({ method: 'GET', path: '/attributes', options });
    }

    /** Declares the type of a tag key. Existing values are not changed; see `nonconforming_count`. */
    create(params: AttributeCreateParams, options?: RequestOptions): Promise<Attribute> {
        return this.http.request({ method: 'POST', path: '/attributes', body: params, options });
    }

    /** One attribute with `nonconforming_count`. */
    get(id: string, options?: RequestOptions): Promise<Attribute> {
        return this.http.request({ method: 'GET', path: path`/attributes/${id}`, options });
    }

    /** Changes the `type`, the `description` or both; the key cannot change. */
    update(id: string, params: AttributeUpdateParams, options?: RequestOptions): Promise<Attribute> {
        return this.http.request({ method: 'PATCH', path: path`/attributes/${id}`, body: params, options });
    }

    /** Removes the declared type; the tag values stay. */
    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/attributes/${id}`, options });
    }
}
