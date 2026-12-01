import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CODE_STORAGE_KEY } from './storage';

const runPython = vi.hoisted(() => vi.fn());

vi.mock('@monaco-editor/react', () => ({
  default: ({
    value,
    onChange,
    language,
  }: {
    value?: string;
    onChange?: (value: string) => void;
    language?: string;
  }) => (
    <textarea
      aria-label={`Code editor ${language ?? ''}`}
      value={value ?? ''}
      onChange={(event) => onChange?.(event.target.value)}
    />
  ),
  loader: { config: () => undefined },
}));

vi.mock('monaco-editor', () => ({}));
vi.mock('./monacoEnvironment', () => ({}));
vi.mock('./pythonRunner', () => ({ runPython }));

import { CodeWorkspacePage } from './CodeWorkspacePage';

describe('Build workspace', () => {
  beforeEach(() => {
    localStorage.clear();
    runPython.mockReset();
  });

  it('loads a template, previews HTML, and keeps the project locally', async () => {
    const user = userEvent.setup();
    const first = render(<CodeWorkspacePage />);
    expect(screen.getByRole('heading', { name: 'Build' })).toBeInTheDocument();
    await user.click(screen.getByTestId('template-personal-site'));
    const editor = await screen.findByRole('textbox', { name: 'Code editor html' });
    expect((editor as HTMLTextAreaElement).value).toContain('Your name');
    expect(screen.getByTestId('preview-frame')).toHaveAttribute('srcdoc', expect.stringContaining('Your name'));
    expect(screen.getByTestId('preview-frame').getAttribute('srcdoc')).toContain('font-family');
    await user.click(screen.getByTestId('run-button'));
    await user.click(screen.getByRole('button', { name: 'Output' }));
    expect(screen.getByTestId('run-output')).toHaveTextContent('Preview updated.');
    expect(localStorage.getItem(CODE_STORAGE_KEY)).toContain('personal-site');
    first.unmount();
    render(<CodeWorkspacePage />);
    expect(await screen.findByTestId('file-index.html')).toBeInTheDocument();
  });

  it('hints in Learn mode and applies a Build draft only after accept', async () => {
    const user = userEvent.setup();
    render(<CodeWorkspacePage />);
    await user.click(screen.getByTestId('template-personal-site'));
    const chat = await screen.findByTestId('chat-input');
    await user.type(chat, 'write the code for me');
    await user.click(screen.getByTestId('chat-send'));
    expect(await screen.findByText(/what have you tried/i)).toBeInTheDocument();
    expect(screen.queryByTestId('proposal')).not.toBeInTheDocument();
    expect((screen.getByRole('textbox', { name: 'Code editor html' }) as HTMLTextAreaElement).value).not.toContain('Alex Rivera');

    await user.click(screen.getByTestId('mode-build'));
    await user.type(screen.getByTestId('chat-input'), 'draft this step');
    await user.click(screen.getByTestId('chat-send'));
    expect(await screen.findByTestId('proposal')).toHaveTextContent('Alex Rivera');
    await user.click(screen.getByTestId('accept-edits'));
    expect(screen.queryByTestId('proposal')).not.toBeInTheDocument();
    expect((screen.getByRole('textbox', { name: 'Code editor html' }) as HTMLTextAreaElement).value).toContain('Alex Rivera');
    expect(screen.getByText(/updated index.html/i)).toBeInTheDocument();
  });

  it('runs the active Python file', async () => {
    runPython.mockResolvedValue({ ok: true, stdout: 'secret 4\ntries 0\n', stderr: '', error: '' });
    const user = userEvent.setup();
    render(<CodeWorkspacePage />);
    await user.click(screen.getByTestId('template-number-guess'));
    expect((await screen.findByRole('textbox', { name: 'Code editor python' }) as HTMLTextAreaElement).value).toContain('secret = 0');
    await user.click(screen.getByTestId('run-button'));
    expect(await screen.findByTestId('run-output')).toHaveTextContent('secret 4');
    expect(runPython).toHaveBeenCalledWith(expect.stringContaining('secret = 0'));
  });

  it('rejects a draft and leaves the file unchanged', async () => {
    const user = userEvent.setup();
    render(<CodeWorkspacePage />);
    await user.click(screen.getByTestId('template-personal-site'));
    await user.click(await screen.findByTestId('mode-build'));
    await user.type(screen.getByTestId('chat-input'), 'draft this step');
    await user.click(screen.getByTestId('chat-send'));
    await screen.findByTestId('proposal');
    await user.click(screen.getByTestId('reject-edits'));
    expect(screen.queryByTestId('proposal')).not.toBeInTheDocument();
    expect(screen.getByText(/discarded/i)).toBeInTheDocument();
    expect((screen.getByRole('textbox', { name: 'Code editor html' }) as HTMLTextAreaElement).value).toContain('Your name');
  });
});
