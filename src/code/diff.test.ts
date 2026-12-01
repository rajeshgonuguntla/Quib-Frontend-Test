import { describe, expect, it } from 'vitest';
import { diffHasChanges, diffLines } from './diff';

describe('diffLines', () => {
  it('marks added and removed lines', () => {
    const lines = diffLines('a\nb\nc', 'a\nB\nc\nd');
    expect(lines).toEqual([
      { type: 'context', text: 'a' },
      { type: 'remove', text: 'b' },
      { type: 'add', text: 'B' },
      { type: 'context', text: 'c' },
      { type: 'add', text: 'd' },
    ]);
    expect(diffHasChanges(lines)).toBe(true);
  });

  it('reports no changes for the same text', () => {
    const lines = diffLines('same\n', 'same\n');
    expect(diffHasChanges(lines)).toBe(false);
  });
});
