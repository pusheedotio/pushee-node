import { path } from '../core.js';
import type { PagePromise } from '../pagination.js';
import type {
    Journey,
    JourneyEnrollResult,
    JourneyExitResult,
    JourneyListParams,
    JourneyStats,
    JourneyTarget,
    RequestOptions,
} from '../types.js';
import { Resource } from './base.js';

/** Journeys are built in the dashboard; the API reads them and moves devices in and out. */
export class Journeys extends Resource {
    list(params: JourneyListParams = {}, options?: RequestOptions): PagePromise<Journey> {
        return this.paginate('/journeys', params, options);
    }

    iterate(params: JourneyListParams = {}, options?: RequestOptions): AsyncIterable<Journey> {
        return this.list(params, options);
    }

    /** One journey with its live `definition`. */
    get(id: string, options?: RequestOptions): Promise<Journey> {
        return this.http.request({ method: 'GET', path: path`/journeys/${id}`, options });
    }

    stats(id: string, options?: RequestOptions): Promise<JourneyStats> {
        return this.http.request({ method: 'GET', path: path`/journeys/${id}/stats`, options });
    }

    /** Enrolls `{subscriber_id}` or every device of `{external_id}`. */
    enroll(id: string, target: JourneyTarget, options?: RequestOptions): Promise<JourneyEnrollResult> {
        return this.http.request({ method: 'POST', path: path`/journeys/${id}/enroll`, body: target, options });
    }

    exit(id: string, target: JourneyTarget, options?: RequestOptions): Promise<JourneyExitResult> {
        return this.http.request({ method: 'POST', path: path`/journeys/${id}/exit`, body: target, options });
    }
}
