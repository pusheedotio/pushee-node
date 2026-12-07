import { path, unwrap } from '../core.js';
import type {
    LiveActivity,
    LiveActivityEndParams,
    LiveActivityStartParams,
    LiveActivityUpdate,
    LiveActivityUpdateParams,
    RequestOptions,
} from '../types.js';
import { Resource } from './base.js';

/**
 * iOS Live Activities. `start`, `update` and `end` generate an `Idempotency-Key` per call when you pass none.
 * Single objects are returned without the `{"data": ...}` envelope.
 */
export class LiveActivities extends Resource {
    async get(activityId: string, options?: RequestOptions): Promise<LiveActivity> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/live-activities/${activityId}`, options }));
    }

    /** One push and its delivery results. */
    async getUpdate(updateId: string, options?: RequestOptions): Promise<LiveActivityUpdate> {
        return unwrap(await this.http.request({ method: 'GET', path: path`/live-activity-updates/${updateId}`, options }));
    }

    /** Push-to-start (iOS 17.2+) of an activity of `activityType` (the Swift name of your `ActivityAttributes`). */
    async start(activityType: string, params: LiveActivityStartParams, options?: RequestOptions): Promise<LiveActivityUpdate> {
        return unwrap(
            await this.http.request({
                method: 'POST',
                path: path`/live-activities/${activityType}/start`,
                body: params,
                options,
                autoIdempotencyKey: true,
            }),
        );
    }

    async update(activityId: string, params: LiveActivityUpdateParams, options?: RequestOptions): Promise<LiveActivityUpdate> {
        return unwrap(
            await this.http.request({
                method: 'POST',
                path: path`/live-activities/${activityId}/update`,
                body: params,
                options,
                autoIdempotencyKey: true,
            }),
        );
    }

    async end(activityId: string, params: LiveActivityEndParams = {}, options?: RequestOptions): Promise<LiveActivityUpdate> {
        return unwrap(
            await this.http.request({
                method: 'POST',
                path: path`/live-activities/${activityId}/end`,
                body: params,
                options,
                autoIdempotencyKey: true,
            }),
        );
    }
}
