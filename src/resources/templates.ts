import { path } from '../core.js';
import type { ListResponse, RequestOptions, Template, TemplateCreateParams, TemplateUpdateParams } from '../types.js';
import { Resource } from './base.js';

export class Templates extends Resource {
    list(options?: RequestOptions): Promise<ListResponse<Template>> {
        return this.http.request({ method: 'GET', path: '/templates', options });
    }

    create(params: TemplateCreateParams, options?: RequestOptions): Promise<Template> {
        return this.http.request({ method: 'POST', path: '/templates', body: params, options });
    }

    get(id: string, options?: RequestOptions): Promise<Template> {
        return this.http.request({ method: 'GET', path: path`/templates/${id}`, options });
    }

    /** Changes the fields you send; `null` clears an optional field. */
    update(id: string, params: TemplateUpdateParams, options?: RequestOptions): Promise<Template> {
        return this.http.request({ method: 'PATCH', path: path`/templates/${id}`, body: params, options });
    }

    async delete(id: string, options?: RequestOptions): Promise<void> {
        await this.http.request({ method: 'DELETE', path: path`/templates/${id}`, options });
    }
}
