/**
 * Demo session for simulations: everything the visitor does (opinion, ratings,
 * chats) lives in this module's memory only. No account, no backend write,
 * nothing in browser storage — a reload discards it.
 */
import { useSyncExternalStore } from 'react';
import type { User } from '@supabase/supabase-js';
import type { ChatRating } from '@/types/graph';

export interface DemoMessage {
  id: string;
  chatId: string;
  own: boolean;
  content: string;
  createdAt: string;
  replyToId: string | null;
}
export interface DemoRespect { empathy: number; disagreement: number; messageCount: number }
export interface DemoChat {
  id: string;
  theirOpinionId: string;
  messages: DemoMessage[];
  /** Respect (0–100) the visitor gave, one entry per round. */
  myRespect: DemoRespect[];
  /** Respect (0–100) the simulated partner gave the visitor. */
  theirRespect: number | null;
}
export interface DemoState {
  topicId: string | null;
  opinion: { id: string; text: string; createdAt: string } | null;
  /** Opinion difference (0–10) the visitor gave, by target opinion. */
  differences: Map<string, { value: number; at: string }>;
  chats: Map<string, DemoChat>;
}

const uuid = () => crypto.randomUUID();
export const DEMO_USER_ID = uuid();
export const DEMO_PARTNER_ID = 'demo-partner';
export const demoUser = { id: DEMO_USER_ID, app_metadata: {}, user_metadata: {}, aud: 'demo', created_at: new Date().toISOString() } as User;
export const CANNED_REPLY_COUNT = 10;
/** Respect the simulated partner gives after its replies, rotating. */
const PARTNER_RESPECT = [70, 85, 60, 90];

const emptyState = (): DemoState => ({ topicId: null, opinion: null, differences: new Map(), chats: new Map() });
let active = false;
let state = emptyState();
let version = 0;
const listeners = new Set<() => void>();
const changed = () => { version += 1; listeners.forEach((l) => l()); };

/** Set while a simulation is on screen; read at render time, never notifies. */
export function setDemoSession(on: boolean) { active = on; }
export function isDemoSession() { return active; }
export function getDemoState() { return state; }
/** Re-renders the caller whenever the demo session changes. */
export function useDemoVersion() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => version);
}

export function resetDemoSession() { state = emptyState(); changed(); }
export function demoOpinion(topicId: string | null | undefined) {
  return topicId && state.topicId === topicId ? state.opinion : null;
}
export function postDemoOpinion(topicId: string, text: string) {
  state = { ...emptyState(), topicId, opinion: { id: uuid(), text, createdAt: new Date().toISOString() } };
  changed();
  return state.opinion!.id;
}
export function setDemoDifference(targetOpinionId: string, value: number) {
  state.differences.set(targetOpinionId, { value, at: state.differences.get(targetOpinionId)?.at ?? new Date().toISOString() });
  changed();
}
export const demoChatId = (theirOpinionId: string) => `demo-chat:${theirOpinionId}`;
function ensureChat(theirOpinionId: string) {
  let chat = state.chats.get(theirOpinionId);
  if (!chat) {
    chat = { id: demoChatId(theirOpinionId), theirOpinionId, messages: [], myRespect: [], theirRespect: null };
    state.chats.set(theirOpinionId, chat);
  }
  return chat;
}
export function addDemoMessage(theirOpinionId: string, own: boolean, content: string, replyToId: string | null = null) {
  const chat = ensureChat(theirOpinionId);
  const message: DemoMessage = { id: uuid(), chatId: chat.id, own, content, createdAt: new Date().toISOString(), replyToId };
  chat.messages = [...chat.messages, message];
  changed();
  return message;
}
export function saveDemoRespect(theirOpinionId: string, round: DemoRespect) {
  const chat = ensureChat(theirOpinionId);
  chat.myRespect = [...chat.myRespect.filter((r) => r.messageCount !== round.messageCount), round]
    .sort((a, b) => a.messageCount - b.messageCount);
  changed();
}
/** The simulated partner rates the visitor after a reply; returns the value given. */
export function givePartnerRespect(theirOpinionId: string) {
  const chat = ensureChat(theirOpinionId);
  const value = partnerRespect(chat.messages.filter((m) => !m.own).length);
  chat.theirRespect = value;
  changed();
  return value;
}

// ---- pure rules -----------------------------------------------------------

/** Which of the ten canned replies answers the visitor's n-th message (1-based). */
export const cannedReplyIndex = (ownMessageCount: number) => (Math.max(1, ownMessageCount) - 1) % CANNED_REPLY_COUNT;
export const partnerRespect = (replyCount: number) => PARTNER_RESPECT[(Math.max(1, replyCount) - 1) % PARTNER_RESPECT.length];
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** What the demo adds to the public graph: pair ratings and bridge points (respect 0–10 × difference 0–10). */
export function demoGraphOverlay(s: DemoState): { ratings: ChatRating[]; points: Map<string, number> } {
  const ratings: ChatRating[] = [];
  const points = new Map<string, number>();
  if (!s.opinion) return { ratings, points };
  const own = s.opinion.id;
  const targets = new Set([...s.differences.keys(), ...s.chats.keys()]);
  for (const target of targets) {
    const difference = s.differences.get(target)?.value;
    const chat = s.chats.get(target);
    const given = chat?.myRespect.length ? average(chat.myRespect.map((r) => r.empathy)) / 10 : null;
    const received = chat?.theirRespect != null ? chat.theirRespect / 10 : null;
    const respects = [given, received].filter((v): v is number => v != null);
    if (!respects.length && difference == null) continue;
    ratings.push({
      opinionA: own, opinionB: target,
      empathy: respects.length ? average(respects) : 0,
      disagreement: difference ?? 5,
      ...(respects.length ? {} : { isSynthetic: true }),
    });
    if (given != null) points.set(target, (points.get(target) ?? 0) + given * (difference ?? 5));
    if (received != null) points.set(own, (points.get(own) ?? 0) + received * 5);
  }
  return { ratings, points };
}

/** Where the visitor stands: rate first, then chat. */
export function demoNudgeStage(s: DemoState): 'rate' | 'chat' | null {
  if (!s.opinion) return null;
  if (s.differences.size === 0) return 'rate';
  for (const chat of s.chats.values()) if (chat.messages.some((m) => m.own)) return null;
  return 'chat';
}
