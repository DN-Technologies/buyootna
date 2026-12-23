import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import apiClient from '@/shared/api/api';

import type { AnalyticsEventName, AnalyticsEvents } from './catalogue';

/**
 * Product events (super-admin plan P2-1), behind the flag analytics-events.
 *
 * track() puts an event in a small queue kept on the phone; the queue is
 * sent in batches of up to 50 every 30 seconds, when 20 are waiting, and
 * when the app goes to the background. A failed send keeps the events for
 * the next try (the server ignores an event it already has). While the
 * flag is off, or the server answers enabled: false, nothing is kept or
 * sent. Never throws, never slows the app.
 */

const QUEUE_KEY = 'analytics_queue_v1';
const ANON_KEY = 'analytics_anon_id';
const BATCH = 50;
const FLUSH_AT = 20;
const FLUSH_MS = 30_000;
// Kept on the phone at most; the oldest go first
const MAX_QUEUED = 500;
// A new session after this long in the background
export const SESSION_GAP_MS = 30 * 60_000;

export interface QueuedEvent {
  eventId: string;
  name: AnalyticsEventName;
  occurredAt: string;
  sessionId: string;
  props: object;
}

/** A random v4 UUID (not crypto-grade; ids for events and installs only). */
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** A notification type as the API takes it (CHAT_MESSAGE); else PUSH. */
export function typeCode(value: unknown): string {
  if (typeof value !== 'string') return 'PUSH';
  const code = value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return /^[A-Z][A-Z0-9_]*$/.test(code) ? code : 'PUSH';
}

let enabled = false;
let queue: QueuedEvent[] = [];
let loaded: Promise<void> | null = null;
let anonId: string | null = null;
let sessionId = uuid();
let backgroundAt: number | null = null;
let flushing: Promise<void> | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

function load(): Promise<void> {
  if (!loaded)
    loaded = (async () => {
      try {
        const [saved, anon] = await Promise.all([
          AsyncStorage.getItem(QUEUE_KEY),
          AsyncStorage.getItem(ANON_KEY),
        ]);
        const parsed = saved ? (JSON.parse(saved) as QueuedEvent[]) : [];
        // Events tracked before the saved ones were read stay at the end
        queue = [...(Array.isArray(parsed) ? parsed : []), ...queue].slice(-MAX_QUEUED);
        anonId = anon ?? uuid();
        if (!anon) await AsyncStorage.setItem(ANON_KEY, anonId);
      } catch {
        anonId = anonId ?? uuid();
      }
    })();
  return loaded;
}

function save() {
  AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue)).catch(() => undefined);
}

function clear() {
  queue = [];
  AsyncStorage.removeItem(QUEUE_KEY).catch(() => undefined);
}

/** Turned on and off from the analytics-events flag (AnalyticsTracker). */
export function setAnalyticsEnabled(on: boolean) {
  if (on === enabled) return;
  enabled = on;
  if (on) {
    void load();
    if (!timer) timer = setInterval(() => void flushAnalytics(), FLUSH_MS);
  } else {
    if (timer) clearInterval(timer);
    timer = null;
    clear();
  }
}

export function isAnalyticsEnabled() {
  return enabled;
}

/** Records one event; a no-op while analytics is off. */
export function track<N extends AnalyticsEventName>(name: N, props: AnalyticsEvents[N]): void {
  if (!enabled) return;
  queue.push({
    eventId: uuid(),
    name,
    occurredAt: new Date().toISOString(),
    sessionId,
    props,
  });
  if (queue.length > MAX_QUEUED) queue = queue.slice(-MAX_QUEUED);
  save();
  if (queue.length >= FLUSH_AT) void flushAnalytics();
}

/**
 * The app went to the background or came back. Returns true when this is
 * a new session (more than 30 minutes away).
 */
export function onAppStateChange(active: boolean, now = Date.now()): boolean {
  if (!active) {
    backgroundAt = now;
    void flushAnalytics();
    return false;
  }
  const away = backgroundAt === null ? 0 : now - backgroundAt;
  backgroundAt = null;
  if (away > SESSION_GAP_MS) {
    sessionId = uuid();
    return true;
  }
  return false;
}

function buildInfo() {
  try {
    return {
      appVersion: Constants.expoConfig?.version,
      runtime: Updates.runtimeVersion ?? undefined,
    };
  } catch {
    return {};
  }
}

/** Sends what is queued, one batch at a time; one send at a time. */
export function flushAnalytics(): Promise<void> {
  if (!flushing)
    flushing = (async () => {
      try {
        await load();
        while (enabled && queue.length > 0) {
          const batch = queue.slice(0, BATCH);
          let res: { enabled?: boolean } | undefined;
          try {
            res = (
              await apiClient.post<{ enabled?: boolean }>('/analytics/events', {
                anonId,
                platform: Platform.OS,
                ...buildInfo(),
                events: batch,
              })
            ).data;
          } catch (error) {
            const status = (error as { response?: { status?: number } }).response?.status;
            // A refused batch (400) would be refused again: drop it.
            // Offline, 429 or 5xx: keep it for the next try.
            if (status === 400) {
              queue = queue.slice(batch.length);
              save();
              continue;
            }
            return;
          }
          if (res?.enabled === false) {
            setAnalyticsEnabled(false);
            return;
          }
          queue = queue.slice(batch.length);
          save();
        }
      } finally {
        flushing = null;
      }
    })();
  return flushing;
}

/** Tests only. */
export function __resetAnalyticsForTests() {
  if (timer) clearInterval(timer);
  timer = null;
  enabled = false;
  queue = [];
  loaded = null;
  anonId = null;
  sessionId = uuid();
  backgroundAt = null;
  flushing = null;
}

export function __queuedForTests() {
  return queue;
}
