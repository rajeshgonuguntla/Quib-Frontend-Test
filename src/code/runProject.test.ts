import { describe, expect, it, vi } from 'vitest';
import { runProject } from './runProject';
import { templateById } from './templates';

describe('runProject', () => {
  it('builds a preview for a web project without calling Python', async () => {
    const template = templateById('todo-list')!;
    const python = vi.fn();
    const result = await runProject({
      runtime: template.runtime,
      files: template.files,
      activePath: 'index.html',
    }, undefined, python);
    expect(python).not.toHaveBeenCalled();
    expect(result.ok).toBe(true);
    expect(result.previewHtml).toContain('Today');
    expect(result.previewHtml).toContain('const tasks = [];');
  });

  it('runs the active Python file', async () => {
    const template = templateById('guessing-game')!;
    const python = vi.fn(async () => ({ ok: true, stdout: 'python-ok\n', stderr: '' }));
    const result = await runProject({
      runtime: 'python',
      files: template.files,
      activePath: 'main.py',
    }, undefined, python);
    expect(python).toHaveBeenCalledWith(template.files[0]!.content, undefined);
    expect(result.stdout).toBe('python-ok\n');
  });

  it('reports a python project with no python file', async () => {
    const result = await runProject({
      runtime: 'python',
      files: [{ path: 'index.html', language: 'html', content: '<p>Hi</p>' }],
      activePath: 'index.html',
    });
    expect(result.ok).toBe(false);
    expect(result.stderr).toMatch(/no Python file/i);
  });
});
