import type { AssistantEdit, FileLanguage, ProjectStep, WorkspaceFile } from './types';

export function languageFromPath(path: string): FileLanguage {
  if (path.endsWith('.py')) return 'python';
  if (path.endsWith('.css')) return 'css';
  if (path.endsWith('.js')) return 'javascript';
  if (path.endsWith('.html')) return 'html';
  return 'plaintext';
}

export function monacoLanguage(language: FileLanguage): string {
  if (language === 'plaintext') return 'plaintext';
  return language;
}

export function validateFileName(name: string, existing: string[]): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Name the file.';
  if (!/^[A-Za-z0-9._-]+$/.test(trimmed)) return 'Use letters, numbers, dots, and dashes.';
  if (!/\.(py|html|css|js)$/.test(trimmed)) return 'Use a .py, .html, .css, or .js file.';
  if (existing.includes(trimmed)) return 'That file is already in the project.';
  return null;
}

export function applyEdits(files: WorkspaceFile[], edits: AssistantEdit[]): WorkspaceFile[] {
  const next = files.map((file) => ({ ...file }));
  for (const edit of edits) {
    const existing = next.find((file) => file.path === edit.path);
    if (existing) {
      existing.content = edit.content;
      existing.language = languageFromPath(edit.path);
    } else {
      next.push({
        path: edit.path,
        content: edit.content,
        language: languageFromPath(edit.path),
      });
    }
  }
  return next;
}

export function stepMatches(files: WorkspaceFile[], step: ProjectStep): boolean {
  if (step.files.length === 0) return false;
  return step.files.every((target) => files.some((file) => file.path === target.path && file.content === target.content));
}

export function currentStep(steps: ProjectStep[], completedStepIds: string[]): ProjectStep | null {
  return steps.find((step) => !completedStepIds.includes(step.id)) ?? null;
}

/** Mark a leading run of steps done when their files already match. */
export function completeMatchedSteps(steps: ProjectStep[], files: WorkspaceFile[], completedStepIds: string[]): string[] {
  const completed = new Set(completedStepIds);
  for (const step of steps) {
    if (completed.has(step.id)) continue;
    if (!stepMatches(files, step)) break;
    completed.add(step.id);
  }
  return steps.filter((step) => completed.has(step.id)).map((step) => step.id);
}
