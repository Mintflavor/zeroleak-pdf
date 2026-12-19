import type { RedactionBox } from '../types/redaction';

export const MAX_HISTORY_DEPTH = 25;

export interface RedactionHistoryState {
  past: Array<Record<number, RedactionBox[]>>;
  present: Record<number, RedactionBox[]>;
  future: Array<Record<number, RedactionBox[]>>;
}

export function createHistoryState(
  initial: Record<number, RedactionBox[]> = {},
): RedactionHistoryState {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushHistorySnapshot(
  state: RedactionHistoryState,
  updater: (prev: Record<number, RedactionBox[]>) => Record<number, RedactionBox[]>,
): RedactionHistoryState {
  const nextPresent = updater(state.present);
  return {
    past: [...state.past, state.present].slice(-MAX_HISTORY_DEPTH),
    present: nextPresent,
    future: [],
  };
}

export function undoHistory(state: RedactionHistoryState): RedactionHistoryState {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory(state: RedactionHistoryState): RedactionHistoryState {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, state.present].slice(-MAX_HISTORY_DEPTH),
    present: next,
    future: state.future.slice(1),
  };
}
