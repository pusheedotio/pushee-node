import { Buffer } from 'node:buffer';
import type { Media, MediaInput, RequestOptions } from '../types.js';
import { Resource } from './base.js';

async function toBase64(file: MediaInput): Promise<string> {
    if (typeof file === 'string') return file;
    if (file instanceof ArrayBuffer) return Buffer.from(file).toString('base64');
    if (ArrayBuffer.isView(file)) return Buffer.from(file.buffer, file.byteOffset, file.byteLength).toString('base64');
    if (typeof Blob !== 'undefined' && file instanceof Blob) return Buffer.from(await file.arrayBuffer()).toString('base64');
    throw new TypeError('media.upload() takes a Buffer, Uint8Array, ArrayBuffer, Blob or base64 string');
}

/** The project's media library: images for any `image_url`. */
export class MediaLibrary extends Resource {
    /**
     * Uploads a JPEG, PNG, GIF or WebP image (at most 5 MiB) and returns its public URL. Pass the bytes, or a string
     * that is already base64-encoded (a `data:` URL prefix is allowed). The type is read from the bytes; a refused
     * file is a `ValidationError`.
     */
    async upload(file: MediaInput, options?: RequestOptions): Promise<Media> {
        const data = await toBase64(file);
        return this.http.request({ method: 'POST', path: '/media', body: { data }, options });
    }
}
