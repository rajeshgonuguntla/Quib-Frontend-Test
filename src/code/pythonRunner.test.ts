import { describe, expect, it, vi } from 'vitest';
import { runPython, type PythonRuntime } from './pythonRunner';

function runtime(run: (out: (text: string) => void, err: (text: string) => void) => Promise<void> | void): () => Promise<PythonRuntime> {
  return async () => {
    let out: (text: string) => void = () => {};
    let err: (text: string) => void = () => {};
    return {
      setStdout({ batched }) {
        out = batched;
      },
      setStderr({ batched }) {
        err = batched;
      },
      runPythonAsync: () => Promise.resolve(run(out, err)),
    };
  };
}

describe('runPython', () => {
  it('returns stdout from the runtime', async () => {
    const result = await runPython('print(1)', runtime((out) => {
      out('secret 4\n');
    }));
    expect(result).toMatchObject({ ok: true, stdout: 'secret 4\n', error: '' });
  });

  it('keeps separate print calls on their own lines', async () => {
    const result = await runPython('print(1)', runtime((out) => {
      out('secret 0');
      out('tries 0');
    }));
    expect(result.stdout).toBe('secret 0\ntries 0\n');
  });

  it('reports a runtime failure', async () => {
    const result = await runPython('bogus', async () => {
      throw new Error('NameError: name missing');
    });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/NameError/);
  });

  it('does not call the runtime when the code asks for input()', async () => {
    const load = vi.fn();
    const result = await runPython('guess = input()', load);
    expect(load).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/input/);
  });
});
