import { path } from '../core.js';
import type { Import, ImportCreateParams, RequestOptions } from '../types.js';
import { Resource } from './base.js';

/** OneSignal CSV imports. */
export class Imports extends Resource {
    /** Queues an import of a CSV given as a string. Poll {@link Imports.get} until `completed` or `failed`. */
    create(params: ImportCreateParams, options?: RequestOptions): Promise<Import> {
        return this.http.request({ method: 'POST', path: '/imports', body: params, options });
    }

    get(id: string, options?: RequestOptions): Promise<Import> {
        return this.http.request({ method: 'GET', path: path`/imports/${id}`, options });
    }

    /** The error report as CSV text. */
    errors(id: string, options?: RequestOptions): Promise<string> {
        return this.http.request({
            method: 'GET',
            path: path`/imports/${id}/errors`,
            options: { ...options, headers: { Accept: 'text/csv, application/json', ...(options?.headers ?? {}) } },
            text: true,
        });
    }
}
