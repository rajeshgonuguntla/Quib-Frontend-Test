import type { RunResult } from './model';

/**
 * Pyodide is loaded from jsDelivr the first time a student runs Python.
 * It is not bundled: the runtime is about 10MB and only needed for Run.
 */
export const PYODIDE_VERSION = '0.26.4';
export const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

type PyodideRuntime = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (text: string) => void }) => void;
  setStderr: (options: { batched: (text: string) => void }) => void;
  setStdin: (options: { stdin: () => string | null }) => void;
};

type PyodideModule = {
  loadPyodide: (options: { indexURL: string }) => Promise<PyodideRuntime>;
};

let runtimePromise: Promise<PyodideRuntime> | null = null;

function importFromUrl(url: string): Promise<PyodideModule> {
  const importer = new Function('url', 'return import(url)') as (url: string) => Promise<PyodideModule>;
  return importer(url);
}

async function getRuntime(onStatus?: (status: string) => void): Promise<PyodideRuntime> {
  if (!runtimePromise) {
    onStatus?.('Loading Python…');
    runtimePromise = importFromUrl(`${PYODIDE_BASE}pyodide.mjs`)
      .then((mod) => mod.loadPyodide({ indexURL: PYODIDE_BASE }))
      .catch((err: unknown) => {
        runtimePromise = null;
        throw err;
      });
  } else {
    onStatus?.('Loading Python…');
  }
  return runtimePromise;
}

function asLine(text: string): string {
  return text.endsWith('\n') ? text : `${text}\n`;
}

export async function runPython(
  code: string,
  onStatus?: (status: string) => void,
): Promise<RunResult> {
  const stdout: string[] = [];
  const stderr: string[] = [];
  try {
    const pyodide = await getRuntime(onStatus);
    pyodide.setStdout({ batched: (text) => stdout.push(asLine(text)) });
    pyodide.setStderr({ batched: (text) => stderr.push(asLine(text)) });
    pyodide.setStdin({
      stdin: () => {
        if (typeof window === 'undefined' || typeof window.prompt !== 'function') return null;
        const line = window.prompt('Python input');
        return line === null ? '' : line;
      },
    });
    onStatus?.('Running…');
    await pyodide.runPythonAsync(code);
    return {
      ok: stderr.length === 0,
      stdout: stdout.join(''),
      stderr: stderr.join(''),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Python failed to run.';
    stderr.push(asLine(message));
    return { ok: false, stdout: stdout.join(''), stderr: stderr.join('') };
  }
}
