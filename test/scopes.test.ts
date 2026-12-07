import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// Every scope of the server's ApiScope enum is a member of the ApiScope type. Runs inside the
// monorepo only (the mirror repository has no server source next to it). npm test runs from the
// package folder.
const SERVER = join(process.cwd(), '..', '..', '..', 'app', 'Authorization', 'ApiScope.php');

describe('ApiScope', () => {
    it('lists exactly the scopes the server knows', { skip: !existsSync(SERVER) && 'server source not available' }, () => {
        const server = [...readFileSync(SERVER, 'utf8').matchAll(/case \w+ = '([^']+)';/g)].map((m) => m[1]).sort();
        const types = readFileSync(join(process.cwd(), 'src', 'types.ts'), 'utf8');
        const union = types.slice(types.indexOf('export type ApiScope ='), types.indexOf('(string & {})'));
        const sdk = [...union.matchAll(/\| '([^']+)'/g)].map((m) => m[1]).sort();
        assert.ok(server.length > 0);
        assert.deepEqual(sdk, server);
    });
});
