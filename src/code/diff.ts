export type DiffLine = {
  kind: 'same' | 'add' | 'remove';
  text: string;
};

/** Line diff for a proposed file. Student files stay small, so a full LCS is enough. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }
  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      lines.push({ kind: 'same', text: a[i]! });
      i += 1;
      j += 1;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      lines.push({ kind: 'remove', text: a[i]! });
      i += 1;
    } else {
      lines.push({ kind: 'add', text: b[j]! });
      j += 1;
    }
  }
  while (i < a.length) lines.push({ kind: 'remove', text: a[i++]! });
  while (j < b.length) lines.push({ kind: 'add', text: b[j++]! });
  return lines;
}

/** Keep changed lines and one neighbor so a chat card does not dump the whole file. */
export function compactDiff(lines: DiffLine[], context = 1): DiffLine[] {
  const keep = new Set<number>();
  lines.forEach((line, index) => {
    if (line.kind === 'same') return;
    for (let i = Math.max(0, index - context); i <= Math.min(lines.length - 1, index + context); i += 1) {
      keep.add(i);
    }
  });
  if (keep.size === 0) return [];
  const result: DiffLine[] = [];
  let last = -1;
  for (const index of [...keep].sort((left, right) => left - right)) {
    if (last >= 0 && index > last + 1) result.push({ kind: 'same', text: '…' });
    result.push(lines[index]!);
    last = index;
  }
  return result;
}
