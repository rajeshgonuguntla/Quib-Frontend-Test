import { describe, expect, it } from 'vitest';
import { CODE_TEMPLATES, createProject } from './templates';

describe('code templates', () => {
  it('ships five guided projects', () => {
    expect(CODE_TEMPLATES.map((template) => template.id)).toEqual([
      'personal-site',
      'quiz-game',
      'sat-flashcards',
      'number-guess',
      'todo-list',
    ]);
    expect(CODE_TEMPLATES.filter((template) => template.kind === 'python')).toHaveLength(1);
    expect(CODE_TEMPLATES.filter((template) => template.kind === 'web')).toHaveLength(4);
  });

  it('gives every step a hint and a file change', () => {
    for (const template of CODE_TEMPLATES) {
      expect(template.steps.length).toBeGreaterThanOrEqual(4);
      const files = new Map(template.files.map((file) => [file.path, file.content]));
      for (const step of template.steps) {
        expect(step.hint.length).toBeGreaterThan(10);
        expect(step.instruction.length).toBeGreaterThan(10);
        expect(step.hint).not.toContain('Alex Rivera');
        let changed = false;
        for (const file of step.files) {
          if (files.get(file.path) !== file.content) changed = true;
          files.set(file.path, file.content);
        }
        expect(changed, `${template.id} ${step.id}`).toBe(true);
      }
    }
  });

  it('copies starter files into a new project', () => {
    const project = createProject(CODE_TEMPLATES[0]!, 'p1');
    expect(project.id).toBe('p1');
    expect(project.files[0]?.content).toContain('Your name');
    expect(project.messages[0]?.content).toMatch(/Learn mode/);
    project.files[0]!.content = 'changed';
    expect(CODE_TEMPLATES[0]!.files[0]?.content).toContain('Your name');
  });
});
