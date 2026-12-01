import { describe, expect, it } from 'vitest';
import { applyEdits, completeMatchedSteps, validateFileName } from './project';
import { CODE_TEMPLATES } from './templates';

describe('project files', () => {
  it('validates a new file name', () => {
    expect(validateFileName('notes.py', [])).toBeNull();
    expect(validateFileName('notes.py', ['notes.py'])).toMatch(/already/);
    expect(validateFileName('../x.py', [])).toMatch(/letters/);
    expect(validateFileName('notes.txt', [])).toMatch(/\.py/);
  });

  it('applies an edit and can mark the matching step done', () => {
    const template = CODE_TEMPLATES[0]!;
    const step = template.steps[0]!;
    const files = applyEdits(template.files, step.files);
    expect(files.find((file) => file.path === 'index.html')?.content).toContain('Alex Rivera');
    expect(completeMatchedSteps(template.steps, files, [])).toEqual(['name']);
  });
});
