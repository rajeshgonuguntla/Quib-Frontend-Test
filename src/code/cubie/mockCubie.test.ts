import { describe, expect, it } from 'vitest';
import { templateById } from '../templates';
import { explainRunError, mockCubieReply } from './mockCubie';
import type { CubieRequest } from './types';

function request(overrides: Partial<CubieRequest> = {}): CubieRequest {
  const template = templateById('guessing-game');
  return {
    mode: 'learn',
    message: 'help',
    template,
    stepIndex: 0,
    activePath: 'main.py',
    files: template?.files ?? [],
    lastRun: null,
    history: [],
    ...overrides,
  };
}

describe('mock Cubie', () => {
  it('explains a NameError without assigning the name', () => {
    const reply = explainRunError("NameError: name 'score' is not defined");
    expect(reply).toContain('score');
    expect(reply).toContain('?');
    expect(reply).not.toMatch(/score\s*=/);
  });

  it('refuses a full solution in Learn mode', () => {
    const template = templateById('todo-list')!;
    const reply = mockCubieReply(request({
      template,
      files: template.files,
      stepIndex: 1,
      message: 'write the full solution',
    }));
    expect(reply.proposals).toBeUndefined();
    expect(reply.reply).toMatch(/won't write/i);
    expect(reply.reply).not.toContain('tasks.push');
  });

  it('explains a failed run when the student asks why', () => {
    const reply = mockCubieReply(request({
      message: 'why did this fail?',
      lastRun: { ok: false, stdout: '', stderr: "NameError: name 'secret' is not defined\n" },
    }));
    expect(reply.proposals).toBeUndefined();
    expect(reply.reply).toContain('secret');
    expect(reply.reply).toContain('?');
  });

  it('proposes a diff in Build mode and does not apply it', () => {
    const template = templateById('todo-list')!;
    const reply = mockCubieReply(request({
      mode: 'build',
      template,
      files: template.files,
      stepIndex: 1,
      message: 'build this step',
    }));
    expect(reply.proposals?.[0]?.path).toBe('todo.js');
    expect(reply.proposals?.[0]?.nextContent).toContain('tasks.push');
    expect(template.files.find((file) => file.path === 'todo.js')?.content).not.toContain('tasks.push');
  });

  it('does not propose code for a step that has no scaffold', () => {
    const template = templateById('todo-list')!;
    const reply = mockCubieReply(request({
      mode: 'build',
      template,
      files: template.files,
      stepIndex: 0,
      message: 'build this step',
    }));
    expect(reply.proposals).toBeUndefined();
    expect(reply.reply).toMatch(/yours to try/i);
  });
});
