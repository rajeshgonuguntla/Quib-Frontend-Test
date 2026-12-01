import { describe, expect, it } from 'vitest';
import { isSafeProjectPath } from './model';
import { CODE_TEMPLATES } from './templates';

function braceBalance(source: string): boolean {
  let count = 0;
  for (const char of source) {
    if (char === '{') count += 1;
    if (char === '}') count -= 1;
    if (count < 0) return false;
  }
  return count === 0;
}

describe('guided projects', () => {
  it('ships five runnable templates', () => {
    expect(CODE_TEMPLATES.map((template) => template.id)).toEqual([
      'personal-site',
      'quiz-game',
      'sat-flashcards',
      'guessing-game',
      'todo-list',
    ]);
    const python = CODE_TEMPLATES.find((template) => template.id === 'guessing-game');
    expect(python?.runtime).toBe('python');
    expect(python?.files.some((file) => file.language === 'python')).toBe(true);
    for (const template of CODE_TEMPLATES.filter((item) => item.runtime === 'web')) {
      expect(template.files.some((file) => file.language === 'html')).toBe(true);
      expect(template.files.some((file) => file.language === 'javascript')).toBe(true);
    }
  });

  it('gives every template steps, and keeps proposal paths inside the project', () => {
    for (const template of CODE_TEMPLATES) {
      expect(template.steps.length).toBeGreaterThanOrEqual(3);
      expect(template.summary.length).toBeGreaterThan(10);
      for (const step of template.steps) {
        expect(step.title.length).toBeGreaterThan(0);
        expect(step.hint.endsWith('?')).toBe(true);
        for (const proposal of step.proposals ?? []) {
          expect(isSafeProjectPath(proposal.path)).toBe(true);
          expect(proposal.nextContent.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('proposes a real next step for the quiz, the to-do list, and the guessing game', () => {
    const quiz = CODE_TEMPLATES.find((template) => template.id === 'quiz-game')!;
    const todo = CODE_TEMPLATES.find((template) => template.id === 'todo-list')!;
    const guess = CODE_TEMPLATES.find((template) => template.id === 'guessing-game')!;
    expect(quiz.steps[3]?.proposals?.[0]?.nextContent).toContain('Finished');
    expect(todo.steps[3]?.proposals?.[0]?.nextContent).toContain('Delete');
    expect(guess.steps[3]?.proposals?.[0]?.nextContent).toContain('while True');
  });

  it('keeps starter and proposed JavaScript and CSS syntactically balanced', () => {
    for (const template of CODE_TEMPLATES) {
      const sources = [
        ...template.files,
        ...template.steps.flatMap((step) => (step.proposals ?? []).map((proposal) => ({
          path: proposal.path,
          content: proposal.nextContent,
        }))),
      ];
      for (const source of sources) {
        if (source.path.endsWith('.js')) {
          expect(() => new Function(source.content), source.path).not.toThrow();
        }
        if (source.path.endsWith('.css') || source.path.endsWith('.js')) {
          expect(braceBalance(source.content), source.path).toBe(true);
        }
      }
    }
  });
});
