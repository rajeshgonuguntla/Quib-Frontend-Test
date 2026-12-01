import { describe, expect, it } from 'vitest';
import {
  explainRunFailure,
  mockCodeAssistant,
  requestCodeAssistant,
  sanitizeEdits,
} from './assistant';
import { createProject } from './templates';
import { CODE_TEMPLATES } from './templates';
import type { AssistantRequest } from './types';

const site = CODE_TEMPLATES.find((template) => template.id === 'personal-site')!;

function request(overrides: Partial<AssistantRequest> = {}): AssistantRequest {
  const project = createProject(site, 'site-1');
  const step = site.steps[0]!;
  return {
    mode: 'learn',
    message: 'I am stuck',
    history: [],
    files: project.files.map((file) => ({ path: file.path, content: file.content })),
    activePath: project.activePath,
    projectTitle: project.title,
    templateId: project.templateId,
    step: { id: step.id, title: step.title, instruction: step.instruction, hint: step.hint },
    lastRun: null,
    ...overrides,
  };
}

describe('practice assistant', () => {
  it('gives a hint in Learn mode and does not draft the solution', () => {
    const response = mockCodeAssistant(request({ message: 'write the code for me' }));
    expect(response.edits).toEqual([]);
    expect(response.reply).toMatch(/tried/i);
    expect(response.reply).not.toContain('Alex Rivera');
  });

  it('explains a failed run without writing the fix', () => {
    const response = mockCodeAssistant(request({
      message: 'why did this fail?',
      lastRun: { ok: false, output: "NameError: name 'secret' is not defined" },
    }));
    expect(response.edits).toEqual([]);
    expect(response.reply).toMatch(/not defined/i);
    expect(response.reply).not.toContain('Alex Rivera');
  });

  it('drafts the current step in Build mode', () => {
    const response = mockCodeAssistant(request({ mode: 'build', message: 'draft this step' }));
    expect(response.edits.map((edit) => edit.path)).toEqual(['index.html']);
    expect(response.edits[0]?.content).toContain('Alex Rivera');
  });

  it('does not repeat a step that is already in the file', () => {
    const done = request({ mode: 'build' });
    done.files = done.files.map((file) => (
      file.path === 'index.html' ? { ...file, content: site.steps[0]!.files[0]!.content } : file
    ));
    const response = mockCodeAssistant(done);
    expect(response.edits).toEqual([]);
    expect(response.reply).toMatch(/already in the files/i);
  });
});

describe('assistant API', () => {
  it('drops edits when the request is in Learn mode', async () => {
    const response = await requestCodeAssistant(request(), {
      url: 'https://assistant.test/code',
      post: async () => ({
        reply: 'Look at the heading.',
        edits: [{ path: 'index.html', content: 'SECRET SOLUTION' }],
      }),
    });
    expect(response.source).toBe('api');
    expect(response.reply).toBe('Look at the heading.');
    expect(response.edits).toEqual([]);
  });

  it('keeps safe edits in Build mode', async () => {
    const response = await requestCodeAssistant(request({ mode: 'build' }), {
      url: 'https://assistant.test/code',
      post: async (_url, body) => {
        expect(body.mode).toBe('build');
        expect(body.step?.hint).toBeTruthy();
        expect(JSON.stringify(body)).not.toContain('Alex Rivera');
        return {
          reply: 'Draft ready.',
          edits: [
            { path: 'index.html', content: '<h1>Alex Rivera</h1>' },
            { path: '../secret.txt', content: 'nope' },
            { path: 'notes.py', content: 'x' },
          ],
        };
      },
    });
    expect(response.edits).toEqual([
      { path: 'index.html', content: '<h1>Alex Rivera</h1>' },
      { path: 'notes.py', content: 'x' },
    ]);
  });

  it('rejects an empty API reply', async () => {
    await expect(requestCodeAssistant(request(), {
      url: 'https://assistant.test/code',
      post: async () => ({ reply: '   ' }),
    })).rejects.toThrow(/no reply/i);
  });
});

describe('run explanations', () => {
  it('names the kind of failure', () => {
    expect(explainRunFailure('IndentationError: unexpected indent')).toMatch(/indentation/i);
    expect(explainRunFailure('SyntaxError: invalid syntax')).toMatch(/syntax/i);
    expect(explainRunFailure('This browser runner does not prompt for input().')).toMatch(/list/i);
  });
});

describe('sanitizeEdits', () => {
  it('keeps a single file name and drops paths that leave the project', () => {
    expect(sanitizeEdits([
      { path: 'game.py', content: 'print(1)' },
      { path: 'dir/game.py', content: 'print(1)' },
      { path: 'game.py', content: 1 },
      null,
    ])).toEqual([{ path: 'game.py', content: 'print(1)' }]);
  });
});
