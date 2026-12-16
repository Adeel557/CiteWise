'use client';

import { useSyncExternalStore } from 'react';
import { getHealth } from '@/lib/api';
import type { HealthResponse } from '@/lib/types';

export type HealthStatus = 'checking' | 'online' | 'offline';

export interface HealthState {
  status: HealthStatus;
  data: HealthResponse | null;
}

const INITIAL: HealthState = { status: 'checking', data: null };
let state: HealthState = INITIAL;
const listeners = new Set<() => void>();
let intervalId: number | null = null;
let started = false;
let inFlight = false;

function emit(next: HealthState) {
  if (next.status === state.status && next.data === state.data) return;
  state = next;
  listeners.forEach(listener => listener());
}

async function checkHealth() {
  if (inFlight) return;
  inFlight = true;
  try {
    const res = await getHealth();
    emit({ status: res.status === 'ok' ? 'online' : 'offline', data: res });
  } catch {
    emit({ status: 'offline', data: null });
  } finally {
    inFlight = false;
  }
}

function onFocus() {
  void checkHealth();
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  void checkHealth();
  intervalId = window.setInterval(() => {
    void checkHealth();
  }, 30000);
  window.addEventListener('focus', onFocus);
}

function stop() {
  if (!started) return;
  started = false;
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  window.removeEventListener('focus', onFocus);
}

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0) {
      stop();
      state = INITIAL;
    }
  };
}

function getSnapshot(): HealthState {
  return state;
}

function getServerSnapshot(): HealthState {
  return INITIAL;
}

/** Shared backend health poller; all components share one request loop. */
export function useHealth(): HealthState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
