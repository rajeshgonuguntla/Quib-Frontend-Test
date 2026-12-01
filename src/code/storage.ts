import { cloneFiles } from './model';
import type { ChatMessage, ProjectFile, StoredProject, StoredWorkspace } from './model';
import { templateById } from './templates';

export const CODE_WORKSPACE_STORAGE_KEY = 'cubit.code.workspace.v1';
const MESSAGE_LIMIT = 40;

function isFile(value: unknown): value is ProjectFile {
  if (!value || typeof value !== 'object') return false;
  const file = value as ProjectFile;
  return typeof file.path === 'string'
    && typeof file.content === 'string'
    && (file.language === 'python' || file.language === 'html' || file.language === 'css' || file.language === 'javascript');
}

function isMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as ChatMessage;
  return (message.role === 'user' || message.role === 'assistant') && typeof message.content === 'string';
}

function isProject(value: unknown): value is StoredProject {
  if (!value || typeof value !== 'object') return false;
  const project = value as StoredProject;
  if (!templateById(project.templateId)) return false;
  if (project.runtime !== 'python' && project.runtime !== 'web') return false;
  if (!Array.isArray(project.files) || project.files.length === 0 || !project.files.every(isFile)) return false;
  if (typeof project.activePath !== 'string') return false;
  if (typeof project.stepIndex !== 'number') return false;
  if (project.mode !== 'learn' && project.mode !== 'build') return false;
  if (!Array.isArray(project.messages) || !project.messages.every(isMessage)) return false;
  return true;
}

export function emptyWorkspace(): StoredWorkspace {
  return { activeTemplateId: null, projects: [] };
}

export function loadWorkspace(storage: Pick<Storage, 'getItem'> = localStorage): StoredWorkspace {
  try {
    const raw = storage.getItem(CODE_WORKSPACE_STORAGE_KEY);
    if (!raw) return emptyWorkspace();
    const parsed = JSON.parse(raw) as Partial<StoredWorkspace>;
    const projects = Array.isArray(parsed.projects) ? parsed.projects.filter(isProject) : [];
    const activeTemplateId = typeof parsed.activeTemplateId === 'string'
      && projects.some((project) => project.templateId === parsed.activeTemplateId)
      ? parsed.activeTemplateId
      : null;
    return { activeTemplateId, projects };
  } catch {
    return emptyWorkspace();
  }
}

export function saveWorkspace(state: StoredWorkspace, storage: Pick<Storage, 'setItem'> = localStorage): boolean {
  try {
    const trimmed: StoredWorkspace = {
      activeTemplateId: state.activeTemplateId,
      projects: state.projects.map((project) => ({
        ...project,
        files: cloneFiles(project.files),
        messages: project.messages.slice(-MESSAGE_LIMIT),
      })),
    };
    storage.setItem(CODE_WORKSPACE_STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}
