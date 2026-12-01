import { describe, expect, it, vi } from 'vitest';
import { templateById } from '../templates';
import { resolveCodeAssistantMode, sendCubieMessage } from './cubieClient';
import type { CubieRequest } from './types';

function request(mode: 'learn' | 'build'): CubieRequest {
  const template = templateById('todo-list')!;
  return {
    mode,
    message: 'build this step',
    template,
    stepIndex: 1,
    activePath: 'todo.js',
    files: template.files,
    lastRun: null,
    history: [],
  };
}

describe('Cubie client', () => {
  it('uses the mock unless live mode is set', () => {
    expect(resolveCodeAssistantMode(undefined)).toBe('mock');
    expect(resolveCodeAssistantMode('mock')).toBe('mock');
    expect(resolveCodeAssistantMode('live')).toBe('live');
  });

  it('drops proposals in Learn mode even if the API returns them', async () => {
    const post = vi.fn(async () => ({
      data: {
        reply: 'Here is the whole file.',
        proposals: [{ path: 'todo.js', nextContent: 'tasks.push({ text: "done", done: false })\n' }],
      },
    }));
    const reply = await sendCubieMessage(request('learn'), { assistantMode: 'live', post });
    expect(post).toHaveBeenCalledWith('/api/code/assistant', expect.objectContaining({
      mode: 'learn',
      templateId: 'todo-list',
    }));
    expect(reply.reply).toBe('Here is the whole file.');
    expect(reply.proposals).toBeUndefined();
  });

  it('keeps safe proposals in Build mode', async () => {
    const post = vi.fn(async () => ({
      data: {
        reply: 'Proposed.',
        proposals: [
          { path: 'todo.js', nextContent: 'const tasks = [];\n' },
          { path: '../secret.js', nextContent: 'nope' },
        ],
      },
    }));
    const reply = await sendCubieMessage(request('build'), { assistantMode: 'live', post });
    expect(reply.proposals).toEqual([{ path: 'todo.js', nextContent: 'const tasks = [];\n' }]);
  });

  it('explains a live failure without throwing', async () => {
    const post = vi.fn(async () => {
      throw { response: { status: 404 } };
    });
    const reply = await sendCubieMessage(request('build'), { assistantMode: 'live', post });
    expect(reply.reply).toMatch(/404/);
    expect(reply.reply).toMatch(/VITE_CODE_ASSISTANT_MODE/);
    expect(reply.proposals).toBeUndefined();
  });
});
