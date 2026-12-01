import type { ProjectFile, ProjectRuntime, RunResult } from './model';
import { buildPreviewDocument } from './previewHtml';
import { runPython } from './runPython';

export type RunnableProject = {
  runtime: ProjectRuntime;
  files: ProjectFile[];
  activePath: string;
};

export async function runProject(
  project: RunnableProject,
  onStatus?: (status: string) => void,
  python: typeof runPython = runPython,
): Promise<RunResult> {
  if (project.runtime === 'web') {
    onStatus?.('Updating preview…');
    return {
      ok: true,
      stdout: 'Preview updated.',
      stderr: '',
      previewHtml: buildPreviewDocument(project.files),
    };
  }
  const active = project.files.find((file) => file.path === project.activePath && file.language === 'python');
  const file = active ?? project.files.find((item) => item.language === 'python');
  if (!file) {
    return { ok: false, stdout: '', stderr: 'This project has no Python file to run.\n' };
  }
  return python(file.content, onStatus);
}
