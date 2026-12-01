import { createProject, templateById } from './templates';
import type { AssistantMode, CodeProject, StoredWorkspace, WorkspaceFile } from './types';
import { languageFromPath } from './project';

export const CODE_STORAGE_KEY = 'cubit.code.workspace.v1';

const EMPTY: StoredWorkspace = { activeProjectId: null, projects: [] };

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function isMode(value: unknown): value is AssistantMode {
  return value === 'learn' || value === 'build';
}

function isFile(value: unknown): value is WorkspaceFile {
  if (!value || typeof value !== 'object') return false;
  const file = value as WorkspaceFile;
  return typeof file.path === 'string' && typeof file.content === 'string' && typeof file.language === 'string';
}

function isProject(value: unknown): value is CodeProject {
  if (!value || typeof value !== 'object') return false;
  const project = value as CodeProject;
  return typeof project.id === 'string'
    && typeof project.templateId === 'string'
    && typeof project.title === 'string'
    && Array.isArray(project.files)
    && project.files.every(isFile)
    && typeof project.activePath === 'string'
    && Array.isArray(project.completedStepIds)
    && isMode(project.mode)
    && Array.isArray(project.messages);
}

export function emptyWorkspace(): StoredWorkspace {
  return { activeProjectId: null, projects: [] };
}

export function loadWorkspace(storage: StorageLike = localStorage): StoredWorkspace {
  try {
    const raw = storage.getItem(CODE_STORAGE_KEY);
    if (!raw) return emptyWorkspace();
    const parsed = JSON.parse(raw) as StoredWorkspace;
    if (!parsed || !Array.isArray(parsed.projects)) return emptyWorkspace();
    const projects = parsed.projects.filter(isProject).map((project) => ({
      ...project,
      files: project.files.map((file) => ({ ...file, language: languageFromPath(file.path) })),
      messages: project.messages.filter((message) => (
        message
        && (message.role === 'user' || message.role === 'assistant')
        && typeof message.content === 'string'
      )),
    }));
    const activeProjectId = projects.some((project) => project.id === parsed.activeProjectId)
      ? parsed.activeProjectId
      : projects[0]?.id ?? null;
    return { activeProjectId, projects };
  } catch {
    return emptyWorkspace();
  }
}

export function saveWorkspace(state: StoredWorkspace, storage: StorageLike = localStorage): void {
  storage.setItem(CODE_STORAGE_KEY, JSON.stringify(state));
}

export function workspaceWithProject(state: StoredWorkspace, templateId: string, projectId?: string): StoredWorkspace {
  const template = templateById(templateId);
  if (!template) return state;
  const project = createProject(template, projectId);
  return {
    activeProjectId: project.id,
    projects: [...state.projects, project],
  };
}

export { EMPTY as EMPTY_WORKSPACE };
