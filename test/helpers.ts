import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Pushee } from '../src/index.js';
import type { ClientOptions } from '../src/index.js';

export interface RecordedRequest {
    method: string;
    url: string;
    headers: IncomingHttpHeaders;
    body: string;
    json: unknown;
}

export interface MockResponse {
    status?: number;
    headers?: Record<string, string>;
    /** An object is sent as JSON; a string as is. */
    body?: unknown;
}

type Responder = MockResponse | ((req: RecordedRequest) => MockResponse);

/** A real HTTP server on 127.0.0.1 that answers queued responses in order (the last one repeats). */
export class MockServer {
    readonly requests: RecordedRequest[] = [];
    #queue: Responder[] = [];
    #server: Server;
    port = 0;

    constructor() {
        this.#server = createServer((req, res) => {
            const chunks: Buffer[] = [];
            req.on('data', (c: Buffer) => chunks.push(c));
            req.on('end', () => {
                const body = Buffer.concat(chunks).toString('utf8');
                let json: unknown = undefined;
                try {
                    json = body === '' ? undefined : JSON.parse(body);
                } catch {
                    json = undefined;
                }
                const recorded: RecordedRequest = { method: req.method ?? '', url: req.url ?? '', headers: req.headers, body, json };
                this.requests.push(recorded);
                const responder = this.#queue.length > 1 ? this.#queue.shift()! : this.#queue[0] ?? { status: 200, body: {} };
                const r = typeof responder === 'function' ? responder(recorded) : responder;
                const status = r.status ?? 200;
                const headers: Record<string, string> = { ...(r.headers ?? {}) };
                let payload = '';
                if (r.body !== undefined && status !== 204) {
                    if (typeof r.body === 'string') {
                        payload = r.body;
                    } else {
                        payload = JSON.stringify(r.body);
                        headers['content-type'] ??= 'application/json';
                    }
                }
                res.writeHead(status, headers);
                res.end(payload);
            });
        });
    }

    async start(): Promise<this> {
        await new Promise<void>((resolve) => this.#server.listen(0, '127.0.0.1', resolve));
        this.port = (this.#server.address() as AddressInfo).port;
        return this;
    }

    async stop(): Promise<void> {
        this.#server.closeAllConnections();
        await new Promise<void>((resolve) => this.#server.close(() => resolve()));
    }

    get url(): string {
        return `http://127.0.0.1:${this.port}`;
    }

    /** Replaces the queued responses. */
    respond(...responses: Responder[]): this {
        this.#queue = responses;
        return this;
    }

    reset(): void {
        this.requests.length = 0;
        this.#queue = [];
    }

    get last(): RecordedRequest {
        const r = this.requests[this.requests.length - 1];
        if (!r) throw new Error('No request recorded');
        return r;
    }
}

export function makeClient(server: MockServer, options: ClientOptions = {}): { client: Pushee; sleeps: number[] } {
    const sleeps: number[] = [];
    const client = new Pushee({
        apiKey: 'sk_test_123',
        _baseUrl: `${server.url}/api/v1`,
        sleep: async (ms) => {
            sleeps.push(ms);
        },
        ...options,
    });
    return { client, sleeps };
}
