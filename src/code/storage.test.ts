import { describe, expect, it } from 'vitest';
import { CODE_WORKSPACE_STORAGE_KEY, emptyWorkspace, loadWorkspace, saveWorkspace } from './storage';
import { openTemplate, projectFromTemplate } from './workspaceState';
import { templateById } from './templates';

function memory(initial: string | null = null) {
  let raw = initial;
  return {
    getItem: (key: string) => (key === CODE_WORKSPACE_STORAGE_KEY ? raw : null),
    setItem: (key: string, value: string) => {
      if (key !== CODE_WORKSPACE_STORAGE_KEY) return;
      raw = value;
    },
    read: () => raw,
  };
}

describe('workspace storage', () => {
  it('round-trips the active project', () => {
    const template = templateById('todo-list')!;
    const store = memory();
    const state = openTemplate(emptyWorkspace(), template);
    expect(saveWorkspace(state, store)).toBe(true);
    const loaded = loadWorkspace(store);
    expect(loaded.activeTemplateId).toBe('todo-list');
    expect(loaded.projects[0]?.files.some((file) => file.path === 'todo.js')).toBe(true);
  });

  it('drops corrupt and unknown projects', () => {
    const store = memory('{"activeTemplateId":"missing","projects":[{"templateId":"nope"}]}');
    expect(loadWorkspace(store)).toEqual({ activeTemplateId: null, projects: [] });
    expect(loadWorkspace(memory('{'))).toEqual({ activeTemplateId: null, projects: [] });
  });

  it('reports a failed write', () => {
    const template = templateById('guessing-game')!;
    const state = { activeTemplateId: template.id, projects: [projectFromTemplate(template)] };
    expect(saveWorkspace(state, {
      setItem: () => {
        throw new Error('quota');
      },
    })).toBe(false);
  });
});
