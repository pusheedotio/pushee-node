import { path } from '../core.js';
import type { Erasure, RequestOptions, User, UserAliases, UserExport } from '../types.js';
import { Resource } from './base.js';

/** Everything held under one external id. The external id is percent-encoded in the path for you. */
export class Users extends Resource {
    get(externalId: string, options?: RequestOptions): Promise<User> {
        return this.http.request({ method: 'GET', path: path`/users/${externalId}`, options });
    }

    /** Sets, changes and removes (`null`) aliases. */
    updateAliases(externalId: string, aliases: Record<string, string | null>, options?: RequestOptions): Promise<UserAliases> {
        return this.http.request({ method: 'PUT', path: path`/users/${externalId}/aliases`, body: { aliases }, options });
    }

    /** The GDPR access export. */
    export(externalId: string, options?: RequestOptions): Promise<UserExport> {
        return this.http.request({ method: 'GET', path: path`/users/${externalId}/export`, options });
    }

    /** Erases the user in the background; poll {@link Users.getErasure} until `status` is `completed`. */
    erase(externalId: string, options?: RequestOptions): Promise<Erasure> {
        return this.http.request({ method: 'DELETE', path: path`/users/${externalId}`, options });
    }

    getErasure(id: string, options?: RequestOptions): Promise<Erasure> {
        return this.http.request({ method: 'GET', path: path`/erasures/${id}`, options });
    }
}
