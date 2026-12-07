import { path } from '../core.js';
import type { RequestOptions, Segment, SegmentCreateParams, SegmentList, SegmentUpdateParams } from '../types.js';
import { Resource } from './base.js';

export class Segments extends Resource {
    /** At most 500 segments; `truncated` is `true` when there are more. */
    list(options?: RequestOptions): Promise<SegmentList> {
        return this.http.request({ method: 'GET', path: '/segments', options });
    }

    create(params: SegmentCreateParams, options?: RequestOptions): Promise<Segment> {
        return this.http.request({ method: 'POST', path: '/segments', body: params, options });
    }

    /** One segment with `estimated_count`. */
    get(id: string, options?: RequestOptions): Promise<Segment> {
        return this.http.request({ method: 'GET', path: path`/segments/${id}`, options });
    }

    update(id: string, params: SegmentUpdateParams, options?: RequestOptions): Promise<Segment> {
        return this.http.request({ method: 'PATCH', path: path`/segments/${id}`, body: params, options });
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/segments/${id}`, options });
    }
}
