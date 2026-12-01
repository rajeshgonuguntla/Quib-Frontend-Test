import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CODE_WORKSPACE_STORAGE_KEY } from './storage';
import { CodeWorkspacePage } from './CodeWorkspacePage';

vi.mock('./MonacoPane', () => ({
  MonacoPane: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <textarea aria-label="Editor" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));

vi.mock('./runPython', () => ({
  runPython: vi.fn(async () => ({ ok: true, stdout: 'python-ok\n', stderr: '' })),
}));

describe('code workspace', () => {
  beforeEach(() => {
    localStorage.removeItem(CODE_WORKSPACE_STORAGE_KEY);
  });

  it('loads a web template, runs a preview, and accepts a Build diff', async () => {
    const user = userEvent.setup();
    render(<CodeWorkspacePage />);

    expect(screen.getAllByTestId('code-template')).toHaveLength(5);
    await user.click(screen.getByRole('button', { name: /To-do list/ }));
    expect((screen.getByRole('textbox', { name: 'Editor' }) as HTMLTextAreaElement).value).toContain('<title>To-do list</title>');

    await user.click(screen.getByTestId('code-run'));
    const preview = await screen.findByTestId('code-preview');
    expect(preview.tagName).toBe('IFRAME');
    expect(preview).toHaveAttribute('sandbox', 'allow-scripts allow-forms');
    expect(preview.getAttribute('srcdoc')).toContain('Today');
    expect(preview.getAttribute('srcdoc')).toContain('const tasks = [];');

    await user.click(screen.getByRole('button', { name: 'Learn' }));
    await user.type(screen.getByRole('textbox', { name: 'Message Cubie' }), 'write the full solution');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    const learnReply = (await screen.findAllByTestId('code-message-assistant')).at(-1)!;
    expect(learnReply).toHaveTextContent(/won't write/i);
    expect(learnReply).not.toHaveTextContent('Accept');

    await user.click(screen.getByRole('button', { name: /Add a task/ }));
    await user.click(screen.getByRole('button', { name: 'Build' }));
    await user.clear(screen.getByRole('textbox', { name: 'Message Cubie' }));
    await user.type(screen.getByRole('textbox', { name: 'Message Cubie' }), 'build this step');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByTestId('code-proposal')).toHaveTextContent('todo.js');
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    await user.click(screen.getByRole('button', { name: 'todo.js' }));
    expect((screen.getByRole('textbox', { name: 'Editor' }) as HTMLTextAreaElement).value).toContain('tasks.push');
  });

  it('runs the Python starter and keeps the saved project', async () => {
    const user = userEvent.setup();
    render(<CodeWorkspacePage />);
    await user.click(screen.getByRole('button', { name: /Number guessing game/ }));
    expect((screen.getByRole('textbox', { name: 'Editor' }) as HTMLTextAreaElement).value).toContain('random.randint');
    await user.click(screen.getByTestId('code-run'));
    expect(await screen.findByTestId('code-stdout')).toHaveTextContent('python-ok');
    expect(localStorage.getItem(CODE_WORKSPACE_STORAGE_KEY)).toContain('guessing-game');
  });
});
