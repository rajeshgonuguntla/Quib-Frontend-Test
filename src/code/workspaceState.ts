import { applyProposals, cloneFiles, createMessageId } from './model';
import type { ChatMode, ChatMessage, CodeTemplate, FileProposal, StoredProject, StoredWorkspace } from './model';

const MESSAGE_LIMIT = 40;

export function projectFromTemplate(template: CodeTemplate): StoredProject {
  const files = cloneFiles(template.files);
  return {
    templateId: template.id,
    name: template.title,
    runtime: template.runtime,
    files,
    activePath: files[0]?.path ?? '',
    stepIndex: 0,
    mode: 'learn',
    messages: [],
  };
}

export function activeProject(state: StoredWorkspace): StoredProject | null {
  if (!state.activeTemplateId) return null;
  return state.projects.find((project) => project.templateId === state.activeTemplateId) ?? null;
}

function withActive(state: StoredWorkspace, update: (project: StoredProject) => StoredProject): StoredWorkspace {
  const current = activeProject(state);
  if (!current) return state;
  return {
    ...state,
    projects: state.projects.map((project) => (
      project.templateId === current.templateId ? update(project) : project
    )),
  };
}

export function openTemplate(state: StoredWorkspace, template: CodeTemplate): StoredWorkspace {
  const existing = state.projects.find((project) => project.templateId === template.id);
  const projects = existing ? state.projects : [...state.projects, projectFromTemplate(template)];
  return { activeTemplateId: template.id, projects };
}

export function closeProject(state: StoredWorkspace): StoredWorkspace {
  return { ...state, activeTemplateId: null };
}

export function selectFile(state: StoredWorkspace, path: string): StoredWorkspace {
  return withActive(state, (project) => ({ ...project, activePath: path }));
}

export function editFile(state: StoredWorkspace, path: string, content: string): StoredWorkspace {
  return withActive(state, (project) => ({
    ...project,
    activePath: path,
    files: project.files.map((file) => (file.path === path ? { ...file, content } : file)),
  }));
}

export function selectStep(state: StoredWorkspace, stepIndex: number): StoredWorkspace {
  return withActive(state, (project) => ({ ...project, stepIndex }));
}

export function setMode(state: StoredWorkspace, mode: ChatMode): StoredWorkspace {
  return withActive(state, (project) => ({ ...project, mode }));
}

export function appendMessage(state: StoredWorkspace, message: ChatMessage): StoredWorkspace {
  return withActive(state, (project) => ({
    ...project,
    messages: [...project.messages, message].slice(-MESSAGE_LIMIT),
  }));
}

export function userMessage(content: string): ChatMessage {
  return { id: createMessageId(), role: 'user', content };
}

export function assistantMessage(content: string, proposals?: FileProposal[]): ChatMessage {
  return {
    id: createMessageId(),
    role: 'assistant',
    content,
    proposals: proposals && proposals.length > 0 ? proposals : undefined,
    proposalState: proposals && proposals.length > 0 ? 'pending' : undefined,
  };
}

export function resolveProposal(
  state: StoredWorkspace,
  messageId: string,
  decision: 'accepted' | 'rejected',
): StoredWorkspace {
  return withActive(state, (project) => {
    const message = project.messages.find((item) => item.id === messageId);
    if (!message || message.proposalState !== 'pending' || !message.proposals) return project;
    return {
      ...project,
      files: decision === 'accepted' ? applyProposals(project.files, message.proposals) : project.files,
      messages: project.messages.map((item) => (
        item.id === messageId ? { ...item, proposalState: decision } : item
      )),
    };
  });
}

export function resetActiveProject(state: StoredWorkspace, template: CodeTemplate): StoredWorkspace {
  return withActive(state, (project) => {
    if (project.templateId !== template.id) return project;
    const fresh = projectFromTemplate(template);
    return { ...fresh, mode: project.mode };
  });
}
