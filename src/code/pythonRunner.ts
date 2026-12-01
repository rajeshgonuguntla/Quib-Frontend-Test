import type { PythonRunResult } from './types';

export type PythonRuntime = {
  setStdout: (options: { batched: (text: string) => void }) => void;
  setStderr: (options: { batched: (text: string) => void }) => void;
  runPythonAsync: (code: string) => Promise<unknown>;
};

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_INDEX = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let loading: Promise<PythonRuntime> | null = null;

async function loadFromCdn(): Promise<PythonRuntime> {
  const moduleUrl = `${PYODIDE_INDEX}pyodide.mjs`;
  const pyodideModule = (await import(/* @vite-ignore */ moduleUrl)) as {
    loadPyodide: (options: { indexURL: string }) => Promise<PythonRuntime>;
  };
  return pyodideModule.loadPyodide({ indexURL: PYODIDE_INDEX });
}

export function loadPyodideRuntime(): Promise<PythonRuntime> {
  if (!loading) {
    loading = loadFromCdn().catch((error: unknown) => {
      loading = null;
      throw error;
    });
  }
  return loading;
}

export async function runPython(
  code: string,
  load: () => Promise<PythonRuntime> = loadPyodideRuntime,
): Promise<PythonRunResult> {
  if (/\binput\s*\(/.test(code)) {
    return {
      ok: false,
      stdout: '',
      stderr: '',
      error: 'This browser runner does not prompt for input(). Store guesses in a list and loop over them.',
    };
  }
  const stdout: string[] = [];
  const stderr: string[] = [];
  try {
    const runtime = await load();
    runtime.setStdout({ batched: (text) => stdout.push(text) });
    runtime.setStderr({ batched: (text) => stderr.push(text) });
    await runtime.runPythonAsync(code);
    return {
      ok: true,
      stdout: joinChunks(stdout),
      stderr: joinChunks(stderr),
      error: '',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      stdout: joinChunks(stdout),
      stderr: joinChunks(stderr),
      error: message,
    };
  }
}

/** Pyodide's batched stdout often omits the trailing newline from print(). */
function joinChunks(chunks: string[]): string {
  return chunks.map((chunk) => (chunk.endsWith('\n') ? chunk : `${chunk}\n`)).join('');
}
