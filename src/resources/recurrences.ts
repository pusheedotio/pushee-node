import { path } from '../core.js';
import type {
    ListResponse,
    Recurrence,
    RecurrenceCreateParams,
    RecurrenceUpdateParams,
    RequestOptions,
} from '../types.js';
import { Resource } from './base.js';

/** Recurring notifications: a notification created daily, weekly or monthly on a schedule. */
export class Recurrences extends Resource {
    /** Every recurring notification of the project (at most 100), by name. Not paginated. */
    list(options?: RequestOptions): Promise<ListResponse<Recurrence>> {
        return this.http.request({ method: 'GET', path: '/recurrences', options });
    }

    /** Creates an active recurring notification: `name`, `schedule`, the content (or `template_id`) and one audience field. */
    create(params: RecurrenceCreateParams, options?: RequestOptions): Promise<Recurrence> {
        return this.http.request({ method: 'POST', path: '/recurrences', body: params, options });
    }

    get(id: string, options?: RequestOptions): Promise<Recurrence> {
        return this.http.request({ method: 'GET', path: path`/recurrences/${id}`, options });
    }

    /** Changes the fields you send. A changed schedule takes effect from now. */
    update(id: string, params: RecurrenceUpdateParams, options?: RequestOptions): Promise<Recurrence> {
        return this.http.request({ method: 'PATCH', path: path`/recurrences/${id}`, body: params, options });
    }

    /** Deletes it; the notifications it created stay. */
    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/recurrences/${id}`, options });
    }

    /** Stops the runs until {@link Recurrences.resume}. An ended one is a `ConflictError`. */
    pause(id: string, options?: RequestOptions): Promise<Recurrence> {
        return this.http.request({ method: 'POST', path: path`/recurrences/${id}/pause`, options });
    }

    /** Starts the runs again from the next run after now; the runs in between are never sent. */
    resume(id: string, options?: RequestOptions): Promise<Recurrence> {
        return this.http.request({ method: 'POST', path: path`/recurrences/${id}/resume`, options });
    }
}
