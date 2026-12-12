import { HttpClient, type ClientOptions } from './core.js';
import { EmailContacts, Emails } from './resources/email.js';
import { Attributes } from './resources/attributes.js';
import { Events } from './resources/events.js';
import { Imports } from './resources/imports.js';
import { InAppMessages } from './resources/in-app-messages.js';
import { Inbox } from './resources/inbox.js';
import { Journeys } from './resources/journeys.js';
import { LiveActivities } from './resources/live-activities.js';
import { MediaLibrary } from './resources/media.js';
import { Notifications } from './resources/notifications.js';
import { Recurrences } from './resources/recurrences.js';
import { Segments } from './resources/segments.js';
import { Sms } from './resources/sms.js';
import { SubscriberOperations } from './resources/subscriber-operations.js';
import { Subscribers } from './resources/subscribers.js';
import { Templates } from './resources/templates.js';
import { Users } from './resources/users.js';
import { Webhooks } from './resources/webhooks.js';
import { WhatsApp } from './resources/whatsapp.js';
import type { Ping, RequestOptions } from './types.js';
import { identityHash } from './webhook.js';

/** The Pushee REST API client. */
export class Pushee {
    readonly notifications: Notifications;
    readonly templates: Templates;
    readonly segments: Segments;
    readonly subscribers: Subscribers;
    readonly users: Users;
    readonly events: Events;
    readonly webhooks: Webhooks;
    readonly imports: Imports;
    readonly sms: Sms;
    readonly emails: Emails;
    readonly emailContacts: EmailContacts;
    readonly journeys: Journeys;
    readonly liveActivities: LiveActivities;
    readonly media: MediaLibrary;
    readonly recurrences: Recurrences;
    readonly inAppMessages: InAppMessages;
    readonly inbox: Inbox;
    readonly subscriberOperations: SubscriberOperations;
    readonly whatsapp: WhatsApp;
    readonly attributes: Attributes;
    readonly #http: HttpClient;

    constructor(options: ClientOptions = {}) {
        const http = new HttpClient(options);
        this.#http = http;
        this.notifications = new Notifications(http);
        this.templates = new Templates(http);
        this.segments = new Segments(http);
        this.subscribers = new Subscribers(http);
        this.users = new Users(http);
        this.events = new Events(http);
        this.webhooks = new Webhooks(http);
        this.imports = new Imports(http);
        this.sms = new Sms(http);
        this.emails = new Emails(http);
        this.emailContacts = new EmailContacts(http);
        this.journeys = new Journeys(http);
        this.liveActivities = new LiveActivities(http);
        this.media = new MediaLibrary(http);
        this.recurrences = new Recurrences(http);
        this.inAppMessages = new InAppMessages(http);
        this.inbox = new Inbox(http);
        this.subscriberOperations = new SubscriberOperations(http);
        this.whatsapp = new WhatsApp(http);
        this.attributes = new Attributes(http);
    }

    /** Checks the key and returns the project id. */
    ping(options?: RequestOptions): Promise<Ping> {
        return this.#http.request({ method: 'GET', path: '/ping', options });
    }

    /** See {@link identityHash}. */
    static identityHash(externalId: string, identitySecret: string): string {
        return identityHash(externalId, identitySecret);
    }
}
