import { describe, expect, it } from 'vitest';
import {
  MAX_HISTORY_DEPTH,
  createHistoryState,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
} from '../src/lib/redactionHistory';
import type { RedactionBox } from '../src/types/redaction';

function makeBox(id: string): RedactionBox {
  return {
    id,
    pageIndex: 0,
    x: 0.1,
    y: 0.1,
    w: 0.2,
    h: 0.05,
    category: 'manual',
    maskedPreview: 'manual area',
    enabled: true,
  };
}

describe('redactionHistory', () => {
  it('supports atomic push, undo, redo, and clears redo stack on new edits', () => {
    const initialBox = makeBox('b1');
    const secondBox = makeBox('b2');
    const branchBox = makeBox('b3');

    let state = createHistoryState({ 0: [initialBox] });
    expect(state.past).toHaveLength(0);
    expect(state.future).toHaveLength(0);

    state = pushHistorySnapshot(state, (prev) => ({
      ...prev,
      0: [...(prev[0] ?? []), secondBox],
    }));
    expect(state.past).toHaveLength(1);
    expect(state.present[0]).toHaveLength(2);

    state = undoHistory(state);
    expect(state.past).toHaveLength(0);
    expect(state.present[0]).toHaveLength(1);
    expect(state.future).toHaveLength(1);

    state = redoHistory(state);
    expect(state.past).toHaveLength(1);
    expect(state.present[0]).toHaveLength(2);
    expect(state.future).toHaveLength(0);

    state = undoHistory(state);
    state = pushHistorySnapshot(state, () => ({ 0: [branchBox] }));
    expect(state.future).toHaveLength(0);
    expect(state.present[0][0].id).toBe('b3');
  });

  it('caps past snapshots at MAX_HISTORY_DEPTH and treats empty undo/redo as no-ops', () => {
    let state = createHistoryState({});
    expect(undoHistory(state)).toBe(state);
    expect(redoHistory(state)).toBe(state);

    for (let i = 0; i < MAX_HISTORY_DEPTH + 10; i += 1) {
      state = pushHistorySnapshot(state, () => ({ 0: [makeBox(`b-${i}`)] }));
    }
    expect(state.past).toHaveLength(MAX_HISTORY_DEPTH);
    expect(state.present[0][0].id).toBe(`b-${MAX_HISTORY_DEPTH + 9}`);
  });
});
