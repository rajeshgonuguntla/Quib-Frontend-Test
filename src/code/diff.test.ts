import { describe, expect, it } from 'vitest';
import { compactDiff, lineDiff } from './diff';

describe('line diff', () => {
  it('marks added and removed lines', () => {
    expect(lineDiff('a\nb\nc', 'a\nB\nc')).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'remove', text: 'b' },
      { kind: 'add', text: 'B' },
      { kind: 'same', text: 'c' },
    ]);
  });

  it('keeps one line of context around a change', () => {
    const lines = lineDiff('one\ntwo\nthree\nfour', 'one\ntwo\nTHREE\nfour');
    expect(compactDiff(lines)).toEqual([
      { kind: 'same', text: 'two' },
      { kind: 'remove', text: 'three' },
      { kind: 'add', text: 'THREE' },
      { kind: 'same', text: 'four' },
    ]);
  });

  it('returns nothing when the files match', () => {
    expect(compactDiff(lineDiff('same\n', 'same\n'))).toEqual([]);
  });
});
