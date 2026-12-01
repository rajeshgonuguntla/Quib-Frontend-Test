import { describe, expect, it } from 'vitest';
import { CODE_STORAGE_KEY, loadWorkspace, saveWorkspace, workspaceWithProject } from './storage';

function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe('code workspace storage', () => {
  it('saves and loads projects', () => {
    const storage = memory();
    const state = workspaceWithProject({ activeProjectId: null, projects: [] }, 'number-guess', 'guess-1');
    saveWorkspace(state, storage);
    expect(storage.getItem(CODE_STORAGE_KEY)).toContain('number-guess');
    const loaded = loadWorkspace(storage);
    expect(loaded.activeProjectId).toBe('guess-1');
    expect(loaded.projects[0]?.files[0]?.path).toBe('game.py');
  });

  it('returns an empty workspace when the saved value is corrupt', () => {
    const storage = memory();
    storage.setItem(CODE_STORAGE_KEY, '{');
    expect(loadWorkspace(storage)).toEqual({ activeProjectId: null, projects: [] });
  });

  it('drops a project that does not match the shape', () => {
    const storage = memory();
    storage.setItem(CODE_STORAGE_KEY, JSON.stringify({
      activeProjectId: 'nope',
      projects: [{ id: 'nope' }, { id: 'ok' }],
    }));
    expect(loadWorkspace(storage).projects).toEqual([]);
  });
});
