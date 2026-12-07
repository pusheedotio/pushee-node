import type { CustomEvent, EventsRecorded, RequestOptions } from '../types.js';
import { Resource } from './base.js';

export class Events extends Resource {
    /** Records 1 to 50 custom events (all or nothing). */
    record(events: CustomEvent[], options?: RequestOptions): Promise<EventsRecorded> {
        return this.http.request({ method: 'POST', path: '/events', body: { events }, options });
    }
}
