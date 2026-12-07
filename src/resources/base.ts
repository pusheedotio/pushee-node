import type { HttpClient, Query } from '../core.js';
import { PagePromise, type CursorPageResponse } from '../pagination.js';
import type { RequestOptions } from '../types.js';

/** @internal */
export abstract class Resource {
    protected readonly http: HttpClient;

    constructor(http: HttpClient) {
        this.http = http;
    }

    /** A cursor list: the cursor of each further page replaces `params.cursor`. */
    protected paginate<T>(listPath: string, params: Query = {}, options?: RequestOptions): PagePromise<T> {
        const { cursor: startCursor, ...rest } = params as Query & { cursor?: string | null };
        const fetcher = (cursor: string | null | undefined) =>
            this.http.request<CursorPageResponse<T>>({
                method: 'GET',
                path: listPath,
                query: { ...rest, cursor: cursor ?? undefined },
                options,
            });
        return new PagePromise<T>(fetcher, startCursor);
    }
}
