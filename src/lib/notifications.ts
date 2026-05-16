// ============================================================
// Global notifications store — feeds the Errors and Suggestions
// dropdowns in the app header. Uses a tiny pub/sub pattern so
// any module (network layer, validators, generators) can push
// errors/suggestions and any component can subscribe via
// useNotifications().
// ============================================================

import { useSyncExternalStore } from 'react';

export type Severity = 'error' | 'warning' | 'suggestion';

export interface Notification {
  id        : string;
  kind      : 'error' | 'suggestion';
  severity  : Severity;
  title     : string;
  /** Detail message — what happened */
  detail    : string;
  /** Optional fix hint — how to resolve it */
  fix       : string;
  /** Optional callable that performs the fix (e.g. retries an API call) */
  fixAction?: () => void | Promise<void>;
  createdAt : number;
}

let _notifications: Notification[] = [];
const _listeners = new Set<() => void>();

function emit() {
  for (const l of _listeners) l();
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ── Public API ───────────────────────────────────────────────────────────────

export function pushError(args: {
  title    : string;
  detail   : string;
  fix?     : string;
  fixAction?: () => void | Promise<void>;
  severity?: 'error' | 'warning';
}): string {
  const n: Notification = {
    id        : uid(),
    kind      : 'error',
    severity  : args.severity ?? 'error',
    title     : args.title,
    detail    : args.detail,
    fix       : args.fix ?? '',
    fixAction : args.fixAction,
    createdAt : Date.now(),
  };
  _notifications = [n, ..._notifications].slice(0, 50);
  emit();
  return n.id;
}

export function pushSuggestion(args: {
  id?      : string;        // stable id to dedupe re-emitted suggestions
  title    : string;
  detail   : string;
  fix?     : string;
  fixAction?: () => void | Promise<void>;
}): string {
  // Dedupe by stable id when provided
  if (args.id && _notifications.some((n) => n.id === args.id)) return args.id;

  const n: Notification = {
    id        : args.id ?? uid(),
    kind      : 'suggestion',
    severity  : 'suggestion',
    title     : args.title,
    detail    : args.detail,
    fix       : args.fix ?? '',
    fixAction : args.fixAction,
    createdAt : Date.now(),
  };
  _notifications = [n, ..._notifications].slice(0, 50);
  emit();
  return n.id;
}

export function dismissNotification(id: string): void {
  const before = _notifications.length;
  _notifications = _notifications.filter((n) => n.id !== id);
  if (_notifications.length !== before) emit();
}

export function dismissAll(kind?: 'error' | 'suggestion'): void {
  if (kind) _notifications = _notifications.filter((n) => n.kind !== kind);
  else _notifications = [];
  emit();
}

export function getNotifications(): Notification[] {
  return _notifications;
}

function subscribe(cb: () => void) {
  _listeners.add(cb);
  return () => _listeners.delete(cb);
}

function getSnapshot() { return _notifications; }

// ── React hook ───────────────────────────────────────────────────────────────

export function useNotifications(): Notification[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useErrors(): Notification[] {
  return useNotifications().filter((n) => n.kind === 'error');
}

export function useSuggestions(): Notification[] {
  return useNotifications().filter((n) => n.kind === 'suggestion');
}
