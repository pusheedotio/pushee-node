/** The raw answer of a cursor list. */
export interface CursorPageResponse<T> {
    data: T[];
    next_cursor: string | null;
    [key: string]: unknown;
}

type Fetcher<T> = (cursor: string | null | undefined) => Promise<CursorPageResponse<T>>;

/** One page of a cursor list. Iterating a page with `for await` walks this page and every page after it. */
export class Page<T> implements AsyncIterable<T> {
    /** The items of this page. */
    readonly data: T[];
    /** The cursor of the next page, or `null` on the last page. */
    readonly nextCursor: string | null;
    /** The raw answer of this page, with any extra fields (for example the inbox's `unread_count`). */
    readonly response: CursorPageResponse<T>;
    readonly #fetcher: Fetcher<T>;

    constructor(response: CursorPageResponse<T>, fetcher: Fetcher<T>) {
        this.data = Array.isArray(response.data) ? response.data : [];
        this.nextCursor = typeof response.next_cursor === 'string' && response.next_cursor !== '' ? response.next_cursor : null;
        this.response = response;
        this.#fetcher = fetcher;
    }

    /** Whether there is a next page. */
    get hasMore(): boolean {
        return this.nextCursor !== null;
    }

    /** Fetches the next page, or returns `null` on the last page. */
    async getNextPage(): Promise<Page<T> | null> {
        if (this.nextCursor === null) return null;
        return new Page(await this.#fetcher(this.nextCursor), this.#fetcher);
    }

    /** Yields this page and every following page. */
    async *pages(): AsyncGenerator<Page<T>, void, undefined> {
        let page: Page<T> | null = this;
        while (page) {
            yield page;
            page = await page.getNextPage();
        }
    }

    async *[Symbol.asyncIterator](): AsyncIterator<T> {
        for await (const page of this.pages()) {
            yield* page.data;
        }
    }
}

/**
 * The result of a `list` call. `await` it for the first {@link Page}, or iterate it with `for await` to walk every
 * item of every page. The first request is sent when you do either.
 */
export class PagePromise<T> implements Promise<Page<T>>, AsyncIterable<T> {
    readonly [Symbol.toStringTag] = 'PagePromise';
    readonly #fetcher: Fetcher<T>;
    readonly #cursor: string | null | undefined;
    #promise: Promise<Page<T>> | null = null;

    constructor(fetcher: Fetcher<T>, cursor?: string | null) {
        this.#fetcher = fetcher;
        this.#cursor = cursor;
    }

    #first(): Promise<Page<T>> {
        this.#promise ??= this.#fetcher(this.#cursor).then((response) => new Page(response, this.#fetcher));
        return this.#promise;
    }

    then<R1 = Page<T>, R2 = never>(
        onfulfilled?: ((value: Page<T>) => R1 | PromiseLike<R1>) | null,
        onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
    ): Promise<R1 | R2> {
        return this.#first().then(onfulfilled, onrejected);
    }

    catch<R = never>(onrejected?: ((reason: unknown) => R | PromiseLike<R>) | null): Promise<Page<T> | R> {
        return this.#first().catch(onrejected);
    }

    finally(onfinally?: (() => void) | null): Promise<Page<T>> {
        return this.#first().finally(onfinally);
    }

    async *[Symbol.asyncIterator](): AsyncIterator<T> {
        yield* await this.#first();
    }
}
