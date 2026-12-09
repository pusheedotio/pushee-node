import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import type { Pushee } from '../src/index.js';
import { MockServer, makeClient } from './helpers.js';

const server = new MockServer();
before(() => server.start());
after(() => server.stop());
beforeEach(() => server.reset());

interface Case {
    name: string;
    call: (c: Pushee) => Promise<unknown>;
    method: string;
    url: string;
    body?: unknown;
    idempotent?: boolean;
}

const cases: Case[] = [
    // notifications
    { name: 'notifications.create', call: (c) => c.notifications.create({ title: 'Hi', all: true }), method: 'POST', url: '/notifications', body: { title: 'Hi', all: true }, idempotent: true },
    { name: 'notifications.get', call: (c) => c.notifications.get('n1'), method: 'GET', url: '/notifications/n1' },
    { name: 'notifications.cancel', call: (c) => c.notifications.cancel('n1'), method: 'POST', url: '/notifications/n1/cancel' },
    { name: 'notifications.pickWinner(B)', call: (c) => c.notifications.pickWinner('n1', 'B'), method: 'POST', url: '/notifications/n1/ab-test/winner', body: { variant: 'B' } },
    { name: 'notifications.pickWinner()', call: (c) => c.notifications.pickWinner('n1'), method: 'POST', url: '/notifications/n1/ab-test/winner', body: {} },
    // templates
    { name: 'templates.list', call: (c) => c.templates.list(), method: 'GET', url: '/templates' },
    { name: 'templates.create', call: (c) => c.templates.create({ name: 'T', title: 'Hi' }), method: 'POST', url: '/templates', body: { name: 'T', title: 'Hi' } },
    { name: 'templates.get', call: (c) => c.templates.get('t1'), method: 'GET', url: '/templates/t1' },
    { name: 'templates.update', call: (c) => c.templates.update('t1', { body: null }), method: 'PATCH', url: '/templates/t1', body: { body: null } },
    { name: 'templates.delete', call: (c) => c.templates.delete('t1'), method: 'DELETE', url: '/templates/t1' },
    // segments
    { name: 'segments.list', call: (c) => c.segments.list(), method: 'GET', url: '/segments' },
    {
        name: 'segments.create',
        call: (c) => c.segments.create({ name: 'S', definition: { match: 'all', rules: [{ field: 'platform', op: 'eq', value: 'ios' }] } }),
        method: 'POST',
        url: '/segments',
        body: { name: 'S', definition: { match: 'all', rules: [{ field: 'platform', op: 'eq', value: 'ios' }] } },
    },
    { name: 'segments.get', call: (c) => c.segments.get('s1'), method: 'GET', url: '/segments/s1' },
    { name: 'segments.update', call: (c) => c.segments.update('s1', { name: 'S2' }), method: 'PATCH', url: '/segments/s1', body: { name: 'S2' } },
    { name: 'segments.delete', call: (c) => c.segments.delete('s1'), method: 'DELETE', url: '/segments/s1' },
    // subscribers
    { name: 'subscribers.get', call: (c) => c.subscribers.get('d1'), method: 'GET', url: '/subscribers/d1' },
    { name: 'subscribers.delete', call: (c) => c.subscribers.delete('d1'), method: 'DELETE', url: '/subscribers/d1' },
    { name: 'subscribers.updateTags', call: (c) => c.subscribers.updateTags('d1', { plan: 'pro', old: null }), method: 'PUT', url: '/subscribers/d1/tags', body: { tags: { plan: 'pro', old: null } } },
    { name: 'subscribers.setExternalId', call: (c) => c.subscribers.setExternalId('d1', 'user-7'), method: 'PUT', url: '/subscribers/d1/external-id', body: { external_id: 'user-7' } },
    { name: 'subscribers.setExternalId(null)', call: (c) => c.subscribers.setExternalId('d1', null), method: 'PUT', url: '/subscribers/d1/external-id', body: { external_id: null } },
    { name: 'subscribers.lookup', call: (c) => c.subscribers.lookup(['u1', 'u2']), method: 'POST', url: '/subscribers/lookup', body: { external_ids: ['u1', 'u2'] } },
    { name: 'subscribers.lookup(verified)', call: (c) => c.subscribers.lookup(['u1'], true), method: 'POST', url: '/subscribers/lookup', body: { external_ids: ['u1'], verified_only: true } },
    // users
    { name: 'users.get', call: (c) => c.users.get('user/42'), method: 'GET', url: '/users/user%2F42' },
    { name: 'users.updateAliases', call: (c) => c.users.updateAliases('user-42', { crm_id: 'C-1', old: null }), method: 'PUT', url: '/users/user-42/aliases', body: { aliases: { crm_id: 'C-1', old: null } } },
    { name: 'users.export', call: (c) => c.users.export('user-42'), method: 'GET', url: '/users/user-42/export' },
    { name: 'users.erase', call: (c) => c.users.erase('user 42'), method: 'DELETE', url: '/users/user%2042' },
    { name: 'users.getErasure', call: (c) => c.users.getErasure('e1'), method: 'GET', url: '/erasures/e1' },
    // events
    { name: 'events.record', call: (c) => c.events.record([{ name: 'signup', subscriber_id: 'd1' }]), method: 'POST', url: '/events', body: { events: [{ name: 'signup', subscriber_id: 'd1' }] } },
    // webhooks
    { name: 'webhooks.list', call: (c) => c.webhooks.list(), method: 'GET', url: '/webhooks' },
    { name: 'webhooks.create', call: (c) => c.webhooks.create({ url: 'https://h.example.com', events: ['*'] }), method: 'POST', url: '/webhooks', body: { url: 'https://h.example.com', events: ['*'] } },
    { name: 'webhooks.get', call: (c) => c.webhooks.get('w1'), method: 'GET', url: '/webhooks/w1' },
    { name: 'webhooks.update', call: (c) => c.webhooks.update('w1', { enabled: false }), method: 'PATCH', url: '/webhooks/w1', body: { enabled: false } },
    { name: 'webhooks.delete', call: (c) => c.webhooks.delete('w1'), method: 'DELETE', url: '/webhooks/w1' },
    { name: 'webhooks.rotateSecret', call: (c) => c.webhooks.rotateSecret('w1', 0), method: 'POST', url: '/webhooks/w1/rotate-secret', body: { grace_period_hours: 0 } },
    { name: 'webhooks.rotateSecret()', call: (c) => c.webhooks.rotateSecret('w1'), method: 'POST', url: '/webhooks/w1/rotate-secret', body: {} },
    { name: 'webhooks.test', call: (c) => c.webhooks.test('w1'), method: 'POST', url: '/webhooks/w1/test' },
    // imports
    { name: 'imports.create', call: (c) => c.imports.create({ platform: 'ios', app_identifier: 'com.acme.app', csv: 'a,b\n' }), method: 'POST', url: '/imports', body: { platform: 'ios', app_identifier: 'com.acme.app', csv: 'a,b\n' } },
    { name: 'imports.create profiles', call: (c) => c.imports.create({ csv: 'external_id,onesignal_id\n' }), method: 'POST', url: '/imports', body: { csv: 'external_id,onesignal_id\n' } },
    { name: 'imports.get', call: (c) => c.imports.get('i1'), method: 'GET', url: '/imports/i1' },
    // sms
    { name: 'sms.subscribers.list', call: (c) => c.sms.subscribers.list({ phone: '+4915112345678', status: 'subscribed' }), method: 'GET', url: '/sms/subscribers?phone=%2B4915112345678&status=subscribed' },
    { name: 'sms.subscribers.create', call: (c) => c.sms.subscribers.create({ phone: '+4915112345678' }), method: 'POST', url: '/sms/subscribers', body: { phone: '+4915112345678' } },
    { name: 'sms.subscribers.get', call: (c) => c.sms.subscribers.get('p1'), method: 'GET', url: '/sms/subscribers/p1' },
    { name: 'sms.subscribers.update', call: (c) => c.sms.subscribers.update('p1', { status: 'unsubscribed' }), method: 'PATCH', url: '/sms/subscribers/p1', body: { status: 'unsubscribed' } },
    { name: 'sms.subscribers.delete', call: (c) => c.sms.subscribers.delete('p1'), method: 'DELETE', url: '/sms/subscribers/p1' },
    { name: 'sms.subscribers.updateTags', call: (c) => c.sms.subscribers.updateTags('p1', { seats: 25 }), method: 'PUT', url: '/sms/subscribers/p1/tags', body: { tags: { seats: 25 } } },
    { name: 'sms.subscribers.setExternalId', call: (c) => c.sms.subscribers.setExternalId('p1', null), method: 'PUT', url: '/sms/subscribers/p1/external-id', body: { external_id: null } },
    { name: 'sms.send', call: (c) => c.sms.send({ body: 'Code 1', to: { phone_numbers: ['+4915112345678'] } }), method: 'POST', url: '/sms', body: { body: 'Code 1', to: { phone_numbers: ['+4915112345678'] } } },
    { name: 'sms.get', call: (c) => c.sms.get('m1'), method: 'GET', url: '/sms/m1' },
    { name: 'sms.messages', call: (c) => c.sms.messages('m1', { status: 'failed' }), method: 'GET', url: '/sms/m1/messages?status=failed' },
    { name: 'sms.cancel', call: (c) => c.sms.cancel('m1'), method: 'POST', url: '/sms/m1/cancel' },
    // emails
    { name: 'emails.create', call: (c) => c.emails.create({ to: ['a@example.com'], subject: 'S', html: '<p>x</p>' }), method: 'POST', url: '/emails', body: { to: ['a@example.com'], subject: 'S', html: '<p>x</p>' }, idempotent: true },
    { name: 'emails.list', call: (c) => c.emails.list({ kind: 'campaign', limit: 5 }), method: 'GET', url: '/emails?kind=campaign&limit=5' },
    { name: 'emails.get', call: (c) => c.emails.get('e1'), method: 'GET', url: '/emails/e1' },
    { name: 'emails.cancel', call: (c) => c.emails.cancel('e1'), method: 'POST', url: '/emails/e1/cancel' },
    { name: 'emailContacts.list', call: (c) => c.emailContacts.list({ email: 'a@example.com' }), method: 'GET', url: '/email-contacts?email=a%40example.com' },
    { name: 'emailContacts.create', call: (c) => c.emailContacts.create({ email: 'a@example.com' }), method: 'POST', url: '/email-contacts', body: { email: 'a@example.com' } },
    { name: 'emailContacts.get', call: (c) => c.emailContacts.get('c1'), method: 'GET', url: '/email-contacts/c1' },
    { name: 'emailContacts.update', call: (c) => c.emailContacts.update('c1', { subscribed: false }), method: 'PATCH', url: '/email-contacts/c1', body: { subscribed: false } },
    { name: 'emailContacts.delete', call: (c) => c.emailContacts.delete('c1'), method: 'DELETE', url: '/email-contacts/c1' },
    // journeys
    { name: 'journeys.list', call: (c) => c.journeys.list({ status: 'active' }), method: 'GET', url: '/journeys?status=active' },
    { name: 'journeys.get', call: (c) => c.journeys.get('j1'), method: 'GET', url: '/journeys/j1' },
    { name: 'journeys.stats', call: (c) => c.journeys.stats('j1'), method: 'GET', url: '/journeys/j1/stats' },
    { name: 'journeys.enroll', call: (c) => c.journeys.enroll('j1', { subscriber_id: 'd1' }), method: 'POST', url: '/journeys/j1/enroll', body: { subscriber_id: 'd1' } },
    { name: 'journeys.exit', call: (c) => c.journeys.exit('j1', { external_id: 'user-42' }), method: 'POST', url: '/journeys/j1/exit', body: { external_id: 'user-42' } },
    // live activities
    { name: 'liveActivities.get', call: (c) => c.liveActivities.get('order-1042'), method: 'GET', url: '/live-activities/order-1042' },
    { name: 'liveActivities.getUpdate', call: (c) => c.liveActivities.getUpdate('u1'), method: 'GET', url: '/live-activity-updates/u1' },
    {
        name: 'liveActivities.start',
        call: (c) => c.liveActivities.start('DeliveryAttributes', { activity_id: 'order-1043', content_state: { eta: 25 }, subscriber_ids: ['d1'] }),
        method: 'POST',
        url: '/live-activities/DeliveryAttributes/start',
        body: { activity_id: 'order-1043', content_state: { eta: 25 }, subscriber_ids: ['d1'] },
        idempotent: true,
    },
    { name: 'liveActivities.update', call: (c) => c.liveActivities.update('order-1042', { content_state: { eta: 12 }, priority: 5 }), method: 'POST', url: '/live-activities/order-1042/update', body: { content_state: { eta: 12 }, priority: 5 }, idempotent: true },
    { name: 'liveActivities.end', call: (c) => c.liveActivities.end('order-1042', { dismissal_date: 1924992000 }), method: 'POST', url: '/live-activities/order-1042/end', body: { dismissal_date: 1924992000 }, idempotent: true },
    // ping
    { name: 'ping', call: (c) => c.ping(), method: 'GET', url: '/ping' },
];

describe('resources call the documented method and path', () => {
    for (const tc of cases) {
        it(tc.name, async () => {
            server.respond({ body: { data: [], next_cursor: null } });
            const { client } = makeClient(server);
            await tc.call(client);
            const req = server.last;
            assert.equal(req.method, tc.method);
            assert.equal(req.url, `/api/v1${tc.url}`);
            assert.deepEqual(req.json, tc.body);
            if (tc.idempotent) assert.ok(req.headers['idempotency-key'], 'expected an Idempotency-Key');
            else assert.equal(req.headers['idempotency-key'], undefined);
        });
    }
});

describe('responses', () => {
    it('returns 204 as undefined', async () => {
        server.respond({ status: 204 });
        const { client } = makeClient(server);
        assert.equal(await client.webhooks.delete('w1'), undefined);
    });

    it('unwraps the {"data": {...}} envelope of SMS, email and live activity objects', async () => {
        const { client } = makeClient(server);
        server.respond({ status: 202, body: { data: { id: 'sms1', status: 'queued' } } });
        assert.deepEqual(await client.sms.send({ body: 'x', to: { all: true } }), { id: 'sms1', status: 'queued' });
        server.respond({ status: 201, body: { data: { id: 'c1', email: 'a@example.com' } } });
        assert.deepEqual(await client.emailContacts.create({ email: 'a@example.com' }), { id: 'c1', email: 'a@example.com' });
        server.respond({ status: 202, body: { data: { id: 'la1', event: 'update' } } });
        assert.deepEqual(await client.liveActivities.update('a1', { content_state: {} }), { id: 'la1', event: 'update' });
    });

    it('keeps unwrapped objects and extra fields as they are', async () => {
        server.respond({ body: { id: 'n1', status: 'sent', brand_new_field: 42 } });
        const { client } = makeClient(server);
        const n = await client.notifications.get('n1');
        assert.equal(n.brand_new_field, 42);
    });

    it('returns the import error report as CSV text', async () => {
        const csv = 'row,onesignal_id,reason,message\n3,9b2f-0002,platform_mismatch,"Other platform."\n';
        server.respond({ headers: { 'content-type': 'text/csv; charset=UTF-8' }, body: csv });
        const { client } = makeClient(server);
        const text = await client.imports.errors('i1');
        assert.equal(text, csv);
        assert.equal(server.last.url, '/api/v1/imports/i1/errors');
        assert.match(String(server.last.headers.accept), /text\/csv/);
    });

    it('walks SMS messages across pages', async () => {
        server.respond(
            { body: { data: [{ id: 'm1' }], next_cursor: 'm1' } },
            { body: { data: [{ id: 'm2' }], next_cursor: null } },
        );
        const { client } = makeClient(server);
        const ids: string[] = [];
        for await (const m of client.sms.messages('s1')) ids.push(m.id);
        assert.deepEqual(ids, ['m1', 'm2']);
        assert.equal(server.last.url, '/api/v1/sms/s1/messages?cursor=m1');
    });
});
