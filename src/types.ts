/**
 * Request and response types. Every object type allows extra keys: requests can carry fields this SDK version does
 * not know yet, and responses keep fields the API adds later.
 */

export type JsonObject = { [key: string]: unknown };

/** A REST key scope. A key without an operation's scope gets a 403 (`MissingScopeError`). */
export type ApiScope =
    | 'notifications:read'
    | 'notifications:write'
    | 'subscribers:read'
    | 'subscribers:write'
    | 'segments:read'
    | 'segments:write'
    | 'templates:read'
    | 'templates:write'
    | 'webhooks:read'
    | 'webhooks:write'
    | 'events:write'
    | 'imports:read'
    | 'imports:write'
    | 'journeys:read'
    | 'journeys:write'
    | 'live_activities:read'
    | 'live_activities:write'
    | 'in_app_messages:read'
    | 'in_app_messages:write'
    | 'emails:read'
    | 'emails:write'
    | 'email_contacts:read'
    | 'email_contacts:write'
    | 'sms:read'
    | 'sms:write'
    | 'sms_subscribers:read'
    | 'sms_subscribers:write'
    | 'whatsapp:read'
    | 'whatsapp:write'
    | 'users:read'
    | 'users:write'
    | 'users:export'
    | 'analytics:read'
    | 'inbox:read'
    | 'inbox:write'
    | 'ai:write'
    | 'attributes:read'
    | 'attributes:write'
    | 'chat:read'
    | 'chat:write'
    | 'config:read'
    | 'config:write'
    | (string & {});

/** Options every method accepts as its last argument. */
export interface RequestOptions {
    /** Sent as `Idempotency-Key`. Calls that send messages generate one per call when you pass none. */
    idempotencyKey?: string;
    /** Override the client's timeout (milliseconds) for this call. */
    timeout?: number;
    /** Override the client's `maxRetries` for this call. */
    maxRetries?: number;
    /** Abort the call. */
    signal?: AbortSignal;
    /** Extra headers for this call. */
    headers?: Record<string, string>;
}

/** Cursor-paginated query parameters. */
export interface CursorParams {
    limit?: number;
    cursor?: string | null;
}

/** A `{"data": [...]}` list without cursor. */
export interface ListResponse<T> {
    data: T[];
    [key: string]: unknown;
}

// --- Notifications ---------------------------------------------------------------------------------------------

export interface NotificationAction {
    id: string;
    title: string;
    [key: string]: unknown;
}

export type NotificationSchedule =
    | { mode: 'now' }
    | { mode: 'at'; at: string }
    | { mode: 'local'; time: string; date?: string | null }
    | { mode: string; [key: string]: unknown };

export interface FilterRule {
    field: string;
    op: string;
    value?: unknown;
    [key: string]: unknown;
}

export interface Filters {
    match?: 'all' | 'any';
    rules: FilterRule[];
    [key: string]: unknown;
}

export interface LocalizedContent {
    title?: string | null;
    body?: string | null;
    [key: string]: unknown;
}

export interface NotificationVariant {
    title?: string;
    body?: string;
    image_url?: string;
    data?: Record<string, unknown>;
    actions?: NotificationAction[];
    localized?: Record<string, LocalizedContent>;
    weight?: number;
    [key: string]: unknown;
}

export interface AbTestParams {
    mode: 'split' | 'winner';
    metric?: 'opened' | 'clicked';
    test_percent?: number;
    wait_minutes?: number;
    [key: string]: unknown;
}

export interface NotificationContent {
    title?: string;
    body?: string | null;
    image_url?: string | null;
    data?: Record<string, unknown> | null;
    actions?: NotificationAction[] | null;
    collapse_id?: string | null;
    thread_id?: string | null;
    ios_interruption_level?: 'passive' | 'active' | 'time-sensitive' | null;
    android_channel_id?: string | null;
    localized?: Record<string, LocalizedContent> | null;
}

export interface NotificationCreateParams extends NotificationContent {
    template_id?: string;
    /** Targeting: exactly one of `all`, `subscriber_ids`, `external_ids`, `segment_id`, `filters`. */
    all?: boolean;
    subscriber_ids?: string[];
    external_ids?: string[];
    segment_id?: string;
    filters?: Filters;
    schedule?: NotificationSchedule;
    throttle_per_minute?: number | null;
    ignore_frequency_cap?: boolean;
    variants?: NotificationVariant[];
    ab_test?: AbTestParams;
    [key: string]: unknown;
}

export type NotificationStatus = 'queued' | 'scheduled' | 'sending' | 'sent' | 'failed' | 'cancelled';

export interface NotificationListParams extends CursorParams {
    status?: NotificationStatus | string;
    [key: string]: unknown;
}

export interface Notification {
    id: string;
    status: NotificationStatus | string;
    schedule: { mode: string; at: string | null; time: string | null; date: string | null };
    recipient_count: number | null;
    sent_count: number;
    failed_count: number;
    received_count: number;
    opened_count: number;
    clicked_count: number;
    error_code: string | null;
    created_at: string;
    started_at: string | null;
    finished_at: string | null;
    cancelled_at: string | null;
    targeting: { type: string; [key: string]: unknown };
    title: string;
    body: string | null;
    ab_test?: JsonObject;
    ab_remainder_of?: string;
    throttle_per_minute?: number;
    ignore_frequency_cap?: boolean;
    [key: string]: unknown;
}

// --- Templates --------------------------------------------------------------------------------------------------

export interface TemplateCreateParams extends NotificationContent {
    name: string;
    title: string;
    [key: string]: unknown;
}

export interface TemplateUpdateParams extends NotificationContent {
    name?: string;
    [key: string]: unknown;
}

export interface Template {
    id: string;
    name: string;
    title: string;
    body: string | null;
    image_url: string | null;
    data: Record<string, unknown> | null;
    actions: NotificationAction[] | null;
    collapse_id: string | null;
    thread_id: string | null;
    ios_interruption_level: string | null;
    android_channel_id: string | null;
    localized: Record<string, LocalizedContent> | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

// --- Segments ---------------------------------------------------------------------------------------------------

export interface SegmentCreateParams {
    name: string;
    definition: Filters;
    [key: string]: unknown;
}

export interface SegmentUpdateParams {
    name?: string;
    definition?: Filters;
    [key: string]: unknown;
}

export interface Segment {
    id: string;
    name: string;
    definition: Filters;
    created_at: string;
    updated_at?: string;
    estimated_count?: number;
    [key: string]: unknown;
}

export interface SegmentList extends ListResponse<Segment> {
    truncated: boolean;
}

// --- Subscribers ------------------------------------------------------------------------------------------------

export interface SubscriberListParams extends CursorParams {
    external_id?: string;
    identity_verified?: boolean;
    status?: 'active' | 'inactive' | 'waiting';
    platform?: 'ios' | 'android' | 'web';
    tag_key?: string;
    tag_value?: string;
    tag?: string;
    [key: string]: unknown;
}

export interface Subscriber {
    id: string;
    platform: 'ios' | 'android' | 'web' | string;
    /** `null` while the subscriber is `waiting`. */
    app_identifier: string | null;
    external_id: string | null;
    identity_verified: boolean;
    language: string | null;
    country: string | null;
    timezone: string | null;
    /**
     * `waiting`: imported from the OneSignal dashboard export without a push token; never sent to until a
     * device of the app identifies with the same external id and takes it over.
     */
    status: 'active' | 'inactive' | 'waiting' | string;
    notifications_enabled: boolean;
    sdk_version: string | null;
    app_version: string | null;
    os_version: string | null;
    device_model: string | null;
    /** The OneSignal subscription id (`player_id`) of an imported subscriber. */
    onesignal_id?: string | null;
    last_seen_at: string | null;
    created_at: string;
    tags: Record<string, string>;
    [key: string]: unknown;
}

/** Tag changes: a `null` value removes the tag. Numbers and booleans are stored as strings. */
export type TagChanges = Record<string, string | number | boolean | null>;

export interface SubscriberLookupResult {
    data: Array<{ external_id: string; subscribers: Array<{ id: string; identity_verified: boolean; [key: string]: unknown }> }>;
    missing: string[];
    [key: string]: unknown;
}

// --- Users ------------------------------------------------------------------------------------------------------

export interface User {
    external_id: string;
    identity_verified: boolean;
    aliases: Record<string, string>;
    subscriber_count: number;
    subscribers: Subscriber[];
    [key: string]: unknown;
}

export interface UserAliases {
    external_id: string;
    aliases: Record<string, string>;
    [key: string]: unknown;
}

export interface UserExport {
    external_id: string;
    exported_at: string;
    aliases: Record<string, string>;
    subscribers: Subscriber[];
    deliveries: JsonObject[];
    events: JsonObject[];
    sms_subscribers: JsonObject[];
    email_contacts: JsonObject[];
    truncated: boolean;
    [key: string]: unknown;
}

export interface Erasure {
    id: string;
    status: 'queued' | 'processing' | 'completed' | 'failed' | string;
    deleted: number;
    created_at: string;
    finished_at: string | null;
    [key: string]: unknown;
}

// --- Events -----------------------------------------------------------------------------------------------------

export interface CustomEvent {
    name: string;
    /** One of `subscriber_id` or `external_id`. */
    subscriber_id?: string;
    external_id?: string;
    properties?: Record<string, string | number | boolean | null>;
    value?: number;
    notification?: string;
    [key: string]: unknown;
}

export interface EventsRecorded {
    recorded: number;
    [key: string]: unknown;
}

// --- Webhooks ---------------------------------------------------------------------------------------------------

export interface WebhookEndpointCreateParams {
    url: string;
    events: string[];
    description?: string | null;
    enabled?: boolean;
    [key: string]: unknown;
}

export interface WebhookEndpointUpdateParams {
    url?: string;
    events?: string[];
    description?: string | null;
    enabled?: boolean;
    [key: string]: unknown;
}

export interface WebhookEndpoint {
    id: string;
    url: string;
    description: string | null;
    enabled: boolean;
    events: string[];
    disabled_reason: string | null;
    disabled_at: string | null;
    consecutive_failures: number;
    last_attempt_at: string | null;
    last_success_at: string | null;
    last_status_code: number | null;
    previous_secret_expires_at: string | null;
    created_at: string;
    updated_at: string;
    /** Only in the answers of `create` and `rotateSecret`. */
    secret?: string;
    [key: string]: unknown;
}

export interface WebhookTestResult {
    event_id: string;
    delivery_id: string;
    [key: string]: unknown;
}

/** The body of a webhook request. */
export interface WebhookEvent<TData = JsonObject> {
    id: string;
    type: string;
    created_at: string;
    project_id: string;
    data: TData;
    [key: string]: unknown;
}

// --- Imports ----------------------------------------------------------------------------------------------------

export interface ImportCreateParams {
    /** Only for an export with push tokens (`devices` import); leave out for a OneSignal dashboard (profiles) export. */
    platform?: 'ios' | 'android';
    /** Only together with `platform`. */
    app_identifier?: string;
    /** The CSV as a string. */
    csv: string;
    file_name?: string;
    [key: string]: unknown;
}

export interface Import {
    id: string;
    status: 'queued' | 'processing' | 'completed' | 'failed' | string;
    platform: string | null;
    app_identifier: string | null;
    file_name: string;
    total_rows: number;
    processed_rows: number;
    imported: number;
    existing: number;
    reported: number;
    opted_out: number;
    limit_reached: boolean;
    failure: string | null;
    failure_message: string | null;
    created_at: string | null;
    started_at: string | null;
    finished_at: string | null;
    [key: string]: unknown;
}

export interface Ping {
    project: string;
    [key: string]: unknown;
}

// --- SMS --------------------------------------------------------------------------------------------------------

export interface SmsSubscriber {
    id: string;
    phone: string;
    country: string | null;
    external_id: string | null;
    language: string | null;
    timezone: string | null;
    status: 'subscribed' | 'unsubscribed' | string;
    opted_in_at: string | null;
    opt_in_source: string | null;
    opted_out_at: string | null;
    opt_out_source: string | null;
    tags: Record<string, string>;
    created_at: string;
    [key: string]: unknown;
}

export interface SmsSubscriberListParams {
    phone?: string;
    external_id?: string;
    status?: 'subscribed' | 'unsubscribed';
    /** Pages have a fixed size of 100; the API takes no `limit` here. */
    cursor?: string | null;
    [key: string]: unknown;
}

export interface SmsSubscriberCreateParams {
    phone: string;
    external_id?: string | null;
    language?: string | null;
    timezone?: string | null;
    tags?: TagChanges;
    opted_in_at?: string;
    [key: string]: unknown;
}

export interface SmsSubscriberUpdateParams {
    external_id?: string | null;
    language?: string | null;
    timezone?: string | null;
    tags?: TagChanges;
    status?: 'subscribed' | 'unsubscribed';
    [key: string]: unknown;
}

export interface SmsSendParams {
    body: string;
    /** Exactly one of `all`, `segment_id`, `subscriber_ids`, `external_ids`, `phone_numbers`. */
    to: {
        all?: boolean;
        segment_id?: string;
        subscriber_ids?: string[];
        external_ids?: string[];
        phone_numbers?: string[];
        [key: string]: unknown;
    };
    respect_quiet_hours?: boolean;
    send_at?: string;
    [key: string]: unknown;
}

export interface SmsSend {
    id: string;
    kind: 'transactional' | 'campaign' | string;
    status: string;
    body: string;
    encoding: string;
    parts: number;
    audience: { type: string; count: number; [key: string]: unknown };
    send_at: string | null;
    respect_quiet_hours: boolean;
    recipients: number;
    skipped: number;
    counts: Record<string, number>;
    error_code: string | null;
    created_at: string;
    started_at: string | null;
    finished_at: string | null;
    [key: string]: unknown;
}

export interface SmsMessage {
    id: string;
    to: string;
    subscriber_id: string | null;
    status: string;
    attempts: number;
    gateway_id: string | null;
    sim_slot: number | null;
    error_code: string | null;
    sent_at: string | null;
    delivered_at: string | null;
    failed_at: string | null;
    [key: string]: unknown;
}

export interface SmsMessageListParams {
    status?: string;
    /** Pages have a fixed size; the API takes no `limit` here. */
    cursor?: string | null;
    [key: string]: unknown;
}

// --- Email ------------------------------------------------------------------------------------------------------

export interface EmailCreateParams {
    kind?: 'transactional' | 'campaign';
    to?: string[];
    contact_ids?: string[];
    external_ids?: string[];
    segment_id?: string;
    all_contacts?: boolean;
    subject: string;
    preheader?: string;
    html?: string;
    blocks?: JsonObject[];
    template_id?: string;
    text?: string;
    data?: Record<string, unknown>;
    from_email?: string;
    from_name?: string;
    reply_to?: string;
    provider_id?: string;
    name?: string;
    send_at?: string;
    [key: string]: unknown;
}

export interface Email {
    id: string;
    kind: string;
    status: string;
    name: string | null;
    subject: string;
    from_email: string | null;
    from_name: string | null;
    reply_to: string | null;
    provider_id: string | null;
    audience: string;
    counts: Record<string, number>;
    error_code: string | null;
    created_at: string;
    [key: string]: unknown;
}

export interface EmailListParams extends CursorParams {
    status?: string;
    kind?: 'transactional' | 'campaign';
    [key: string]: unknown;
}

export interface EmailContact {
    id: string;
    email: string;
    name: string | null;
    external_id: string | null;
    language: string | null;
    status: 'subscribed' | 'pending' | 'unsubscribed' | 'bounced' | 'complained' | string;
    fields: Record<string, string>;
    consent_at: string;
    consent_source: string | null;
    confirmed_at: string | null;
    unsubscribed_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

export interface EmailContactListParams extends CursorParams {
    email?: string;
    external_id?: string;
    status?: string;
    [key: string]: unknown;
}

export interface EmailContactCreateParams {
    email: string;
    name?: string | null;
    external_id?: string | null;
    language?: string | null;
    fields?: Record<string, string>;
    consent_source?: string;
    [key: string]: unknown;
}

export interface EmailContactUpdateParams {
    name?: string | null;
    external_id?: string | null;
    language?: string | null;
    fields?: Record<string, string>;
    subscribed?: boolean;
    [key: string]: unknown;
}

// --- Journeys ---------------------------------------------------------------------------------------------------

export interface Journey {
    id: string;
    name: string;
    description: string | null;
    status: 'draft' | 'active' | 'paused' | 'archived' | string;
    trigger: string | null;
    version: number | null;
    activated_at: string | null;
    created_at: string;
    updated_at: string;
    /** Only on `get`. */
    definition?: JsonObject | null;
    [key: string]: unknown;
}

export interface JourneyListParams extends CursorParams {
    status?: string;
    [key: string]: unknown;
}

/** Name one device or every device of a user. */
export type JourneyTarget = { subscriber_id: string; [key: string]: unknown } | { external_id: string; [key: string]: unknown };

export interface JourneyEnrollResult {
    data: Array<{
        subscriber_id: string;
        enrolled: boolean;
        enrollment_id?: string;
        reason?: string;
        [key: string]: unknown;
    }>;
    [key: string]: unknown;
}

export interface JourneyExitResult {
    exited: number;
    [key: string]: unknown;
}

export interface JourneyStats {
    id: string;
    enrollments: Record<string, number | null>;
    messages: Record<string, number>;
    nodes: Record<string, Record<string, number>>;
    [key: string]: unknown;
}

// --- Live Activities --------------------------------------------------------------------------------------------

export interface LiveActivityAlert {
    title: string;
    body?: string;
    sound?: string;
    [key: string]: unknown;
}

export interface LiveActivityStartParams {
    activity_id: string;
    content_state: JsonObject;
    attributes?: JsonObject;
    alert?: LiveActivityAlert;
    stale_date?: number;
    relevance_score?: number;
    priority?: 5 | 10;
    /** Audience: exactly one of `all`, `subscriber_ids`, `external_ids`, `segment_id`. */
    all?: boolean;
    subscriber_ids?: string[];
    external_ids?: string[];
    segment_id?: string;
    [key: string]: unknown;
}

export interface LiveActivityUpdateParams {
    content_state: JsonObject;
    alert?: LiveActivityAlert;
    stale_date?: number;
    relevance_score?: number;
    priority?: 5 | 10;
    [key: string]: unknown;
}

export interface LiveActivityEndParams {
    content_state?: JsonObject;
    alert?: LiveActivityAlert;
    stale_date?: number;
    dismissal_date?: number;
    relevance_score?: number;
    priority?: 5 | 10;
    [key: string]: unknown;
}

export interface LiveActivityUpdate {
    id: string;
    activity_id: string;
    activity_type: string;
    event: 'start' | 'update' | 'end' | string;
    status: string;
    priority: number;
    recipient_count: number;
    sent_count: number;
    failed_count: number;
    errors: Record<string, number>;
    error_code: string | null;
    created_at: string;
    started_at: string | null;
    finished_at: string | null;
    [key: string]: unknown;
}

export interface LiveActivity {
    activity_id: string;
    activity_type: string;
    last_event: string | null;
    last_event_at: string | null;
    token_count: number;
    updates: LiveActivityUpdate[];
    [key: string]: unknown;
}

// --- Media ------------------------------------------------------------------------------------------------------

/**
 * An image to upload: its bytes (`Buffer`, `Uint8Array`, `ArrayBuffer`, `Blob`), or a string that is already
 * base64-encoded (a `data:image/...;base64,` prefix is allowed).
 */
export type MediaInput = Uint8Array | ArrayBuffer | Blob | string;

export interface Media {
    /** The image's public URL, for any `image_url`. */
    url: string;
    [key: string]: unknown;
}

// --- Notifications: retry ---------------------------------------------------------------------------------------

export interface RetryFailedResult {
    /** Failed deliveries that are being sent again. */
    retried: number;
    /** Failed deliveries that stay failed (not a temporary error, or the device is no longer active). */
    not_retryable: number;
    /** The notification, `sending` again until the retry has finished. */
    notification: Notification;
    [key: string]: unknown;
}

// --- Recurring notifications ------------------------------------------------------------------------------------

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface RecurrenceScheduleParams {
    frequency: 'daily' | 'weekly' | 'monthly';
    /** `HH:MM`, 24-hour. */
    time: string;
    /** Only and always with `weekly`. */
    weekdays?: Weekday[] | null;
    /** Only and always with `monthly`. */
    day_of_month?: number | null;
    /** An IANA time zone; defaults to the project's. Not with `local_time: true`. */
    timezone?: string | null;
    /** `true`: each device gets the run at `time` in its own time zone. */
    local_time?: boolean | null;
    start_date?: string | null;
    end_date?: string | null;
    max_runs?: number | null;
    [key: string]: unknown;
}

export interface RecurrenceSchedule {
    frequency: 'daily' | 'weekly' | 'monthly' | string;
    time: string;
    weekdays: Weekday[] | null;
    day_of_month: number | null;
    timezone: string | null;
    local_time: boolean;
    start_date: string | null;
    end_date: string | null;
    max_runs: number | null;
    [key: string]: unknown;
}

export interface RecurrenceCreateParams extends NotificationContent {
    name: string;
    schedule: RecurrenceScheduleParams;
    /** Each run uses the template as it is at that moment. Not together with the content fields. */
    template_id?: string | null;
    /** Audience: exactly one of `all`, `subscriber_ids`, `external_ids`, `segment_id`, `filters`. */
    all?: boolean | null;
    subscriber_ids?: string[] | null;
    external_ids?: string[] | null;
    segment_id?: string | null;
    filters?: Filters | null;
    [key: string]: unknown;
}

export interface RecurrenceUpdateParams extends Partial<RecurrenceCreateParams> {
    [key: string]: unknown;
}

export interface Recurrence {
    id: string;
    name: string;
    /** `ended`: the schedule has no run left, or `max_runs` was reached. */
    status: 'active' | 'paused' | 'ended' | string;
    template_id: string | null;
    title: string | null;
    body: string | null;
    image_url: string | null;
    data: Record<string, unknown> | null;
    actions: NotificationAction[] | null;
    collapse_id: string | null;
    thread_id: string | null;
    ios_interruption_level: string | null;
    android_channel_id: string | null;
    localized: Record<string, LocalizedContent> | null;
    targeting: { type: string; segment_id?: string; filters?: Filters; count?: number; [key: string]: unknown };
    schedule: RecurrenceSchedule;
    run_count: number;
    /** `null` when paused or ended. */
    next_run_at: string | null;
    last_run_at: string | null;
    last_notification_id: string | null;
    last_error: string | null;
    last_error_message: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

// --- In-app messages --------------------------------------------------------------------------------------------

export type InAppMessageStatus = 'draft' | 'active' | 'paused' | 'archived';

export interface InAppAudience {
    journeys_only?: boolean;
    segment_id?: string | null;
    filters?: Filters | null;
    platforms?: Array<'ios' | 'android' | 'web'> | null;
    [key: string]: unknown;
}

/** One condition (`session_start`, `event`, `trigger`, `session_time`, ...); all of a message's conditions must hold. */
export interface InAppTrigger {
    type: string;
    [key: string]: unknown;
}

export interface InAppFrequency {
    type: 'once' | 'every_session' | 'interval';
    /** With `interval`. */
    hours?: number | null;
    max_times?: number | null;
    [key: string]: unknown;
}

export interface InAppButton {
    id: string;
    label: string;
    style?: 'primary' | 'secondary' | '';
    /** What the button does, e.g. `{ type: 'open_url', url }`, `{ type: 'deep_link', url }`, `{ type: 'dismiss' }`. */
    action: { type: string; [key: string]: unknown };
    [key: string]: unknown;
}

export interface InAppContent {
    layout: 'modal' | 'banner_top' | 'banner_bottom' | 'fullscreen' | 'card';
    title?: string | null;
    body?: string | null;
    image_url?: string | null;
    colors?: JsonObject | null;
    dark_colors?: JsonObject | null;
    buttons?: InAppButton[] | null;
    close_button?: boolean;
    dismiss_after_seconds?: number | null;
    localized?: Record<string, JsonObject> | null;
    [key: string]: unknown;
}

export interface InAppMessageCreateParams {
    name: string;
    /** Defaults to `draft`. */
    status?: InAppMessageStatus;
    priority?: number;
    audience?: InAppAudience | null;
    triggers: InAppTrigger[];
    frequency: InAppFrequency;
    starts_at?: string | null;
    ends_at?: string | null;
    content: InAppContent;
    [key: string]: unknown;
}

/** Each field sent replaces the stored value; `content` is replaced as a whole. */
export interface InAppMessageUpdateParams extends Partial<InAppMessageCreateParams> {
    [key: string]: unknown;
}

export interface InAppMessageListParams extends CursorParams {
    status?: InAppMessageStatus;
    [key: string]: unknown;
}

export interface InAppMessage {
    id: string;
    name: string;
    status: InAppMessageStatus | string;
    priority: number;
    audience: InAppAudience;
    triggers: InAppTrigger[];
    frequency: InAppFrequency;
    starts_at: string | null;
    ends_at: string | null;
    content: InAppContent;
    /** Impressions, clicks per button, dismissals, click rate. */
    stats: JsonObject;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

// --- Inbox (Message Center) -------------------------------------------------------------------------------------

export interface InboxListParams {
    /** A subscriber id. Exactly one of `subscriber` and `external_id`. */
    subscriber?: string;
    /** An external id. Exactly one of `subscriber` and `external_id`. */
    external_id?: string;
    /** `true` (or `1`): unread messages only. */
    unread?: boolean | 0 | 1;
    /** 1 to 50. */
    limit?: number;
    cursor?: string | null;
    [key: string]: unknown;
}

export interface InboxMessage {
    id: string;
    /** The notification it came from. */
    notification: string;
    title: string;
    body: string | null;
    image_url: string | null;
    data: Record<string, unknown> | null;
    read: boolean;
    read_at: string | null;
    created_at: string;
    /** `user`: a verified external id's shared inbox; `device`: a device's own inbox. */
    owner: 'user' | 'device' | string;
    subscriber: string | null;
    [key: string]: unknown;
}

export interface InboxMessageUpdateParams {
    read: boolean;
    [key: string]: unknown;
}

// --- Subscriber operations --------------------------------------------------------------------------------------

/** Chosen ids (`mode: ids`), or everything matching the list's filters minus `except` (`mode: all`). */
export interface BulkSelection {
    mode: 'ids' | 'all';
    ids?: string[];
    filters?: JsonObject;
    except?: string[];
    [key: string]: unknown;
}

export interface SubscriberOperationParams {
    type: 'tag' | 'untag' | 'delete' | 'export';
    /** Whose devices are selected (default `subscribers`). `users` allows tag, untag and export. */
    of?: 'subscribers' | 'users';
    /** The tag key (tag, untag). */
    key?: string;
    /** The tag value (tag). */
    value?: string;
    selection: BulkSelection;
    /** For deleting "all matching" above 100 devices: the number of matching devices or `DELETE`. */
    confirm?: string | null;
    [key: string]: unknown;
}

export interface SubscriberOperation {
    id: string;
    type: 'tag' | 'untag' | 'delete' | 'export' | 'merge_user' | string;
    status: 'queued' | 'processing' | 'completed' | 'failed' | string;
    processed: number;
    total: number | null;
    affected: number;
    reported: number;
    failure: JsonObject | null;
    /** A finished export's CSV, a signed link valid for 15 minutes. */
    download_url: string | null;
    expires_at: string | null;
    created_at: string;
    finished_at: string | null;
    [key: string]: unknown;
}

// --- Users: consent ---------------------------------------------------------------------------------------------

export interface UserConsentParams {
    purpose?: string;
    channel?: 'push' | 'email' | 'sms';
    /** 1 to 500 (default 100). */
    limit?: number;
    [key: string]: unknown;
}

export interface ConsentEvent {
    id: string;
    channel: 'push' | 'email' | 'sms' | string;
    subject: { type: 'subscriber' | 'email_contact' | 'sms_subscriber' | string; id: string };
    external_id: string | null;
    purpose: string;
    action: 'granted' | 'revoked' | string;
    source: string;
    metadata: JsonObject;
    occurred_at: string;
    recorded_at: string | null;
    [key: string]: unknown;
}

export interface UserConsentHistory {
    external_id: string;
    data: ConsentEvent[];
    /** `true` when older events exist beyond `limit`. */
    has_more: boolean;
    [key: string]: unknown;
}

// --- WhatsApp ---------------------------------------------------------------------------------------------------

export interface WhatsAppSendParams {
    /** Exactly one of `to`, `subscriber_id` and `external_id`. */
    to?: string;
    subscriber_id?: string;
    external_id?: string;
    /** Exactly one of `template` and `text`. `parameters` fills the template's variables per component. */
    template?: { name: string; language: string; parameters?: JsonObject; [key: string]: unknown };
    /** Free-form text, only while the number's customer service window is open. */
    text?: string;
    respect_quiet_hours?: boolean;
    [key: string]: unknown;
}

export interface WhatsAppMessage {
    id: string;
    campaign_id: string | null;
    subscriber_id: string | null;
    to: string;
    type: 'template' | 'text' | string;
    kind: 'campaign' | 'transactional' | 'reply' | string;
    template: JsonObject | null;
    preview: string;
    status: 'queued' | 'claimed' | 'sent' | 'delivered' | 'read' | 'failed' | 'cancelled' | string;
    wamid: string | null;
    attempts: number;
    error_code: string | null;
    error_message: string | null;
    created_at: string | null;
    sent_at: string | null;
    delivered_at: string | null;
    read_at: string | null;
    failed_at: string | null;
    [key: string]: unknown;
}

export interface WhatsAppTemplate {
    id: string;
    name: string;
    language: string;
    category: string | null;
    status: string;
    parameter_format: string | null;
    parameters: JsonObject[];
    header: string | null;
    body: string | null;
    footer: string | null;
    sendable: boolean;
    unsupported_reason: string | null;
    synced_at: string;
    [key: string]: unknown;
}

export interface WhatsAppTemplateList extends ListResponse<WhatsAppTemplate> {
    synced_at: string | null;
}

export interface WhatsAppTemplateListParams {
    /** Meta's status, e.g. `APPROVED`. */
    status?: string;
    [key: string]: unknown;
}

export interface WhatsAppSubscriber {
    id: string;
    phone: string;
    country: string | null;
    external_id: string | null;
    language: string | null;
    timezone: string | null;
    profile_name: string | null;
    status: 'subscribed' | 'unsubscribed' | string;
    opted_in_at: string | null;
    opt_in_source: string | null;
    opted_out_at: string | null;
    opt_out_source: string | null;
    last_inbound_at: string | null;
    /** Free-form text may go to the number until then; `null` when the window is closed. */
    window_open_until: string | null;
    tags: Record<string, string>;
    created_at: string | null;
    [key: string]: unknown;
}

export interface WhatsAppSubscriberListParams {
    phone?: string;
    external_id?: string;
    status?: 'subscribed' | 'unsubscribed';
    /** Pages have a fixed size of 100; the API takes no `limit` here. */
    cursor?: string | null;
    [key: string]: unknown;
}

export interface WhatsAppSubscriberCreateParams {
    phone: string;
    /** Must be `true`: the person explicitly agreed to WhatsApp messages from you. */
    opt_in: true;
    opted_in_at?: string;
    external_id?: string | null;
    language?: string | null;
    timezone?: string | null;
    tags?: TagChanges;
    [key: string]: unknown;
}

// --- Attributes -------------------------------------------------------------------------------------------------

export type AttributeType = 'string' | 'number' | 'boolean' | 'date';

export interface Attribute {
    id: string;
    key: string;
    type: AttributeType | string;
    description: string | null;
    created_at: string;
    updated_at: string;
    /** Only on `get`, `create` and `update`: devices whose value does not fit the type. */
    nonconforming_count?: number;
    [key: string]: unknown;
}

export interface AttributeCreateParams {
    key: string;
    type: AttributeType;
    description?: string | null;
    [key: string]: unknown;
}

export interface AttributeUpdateParams {
    type?: AttributeType;
    description?: string | null;
    [key: string]: unknown;
}
