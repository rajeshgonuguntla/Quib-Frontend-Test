export type AssistantMode = 'learn' | 'build';

export type FileLanguage = 'python' | 'html' | 'css' | 'javascript' | 'plaintext';

export type WorkspaceFile = {
  path: string;
  content: string;
  language: FileLanguage;
};

export type AssistantMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type AssistantEdit = {
  path: string;
  content: string;
};

export type ProjectStep = {
  id: string;
  title: string;
  instruction: string;
  /** Learn mode only. Keep solution code out of this string. */
  hint: string;
  /** Full contents of each file this step changes. Used by Build mode. */
  files: { path: string; content: string }[];
};

export type CodeTemplate = {
  id: string;
  title: string;
  summary: string;
  kind: 'python' | 'web';
  intro: string;
  files: WorkspaceFile[];
  steps: ProjectStep[];
};

export type CodeProject = {
  id: string;
  templateId: string;
  title: string;
  files: WorkspaceFile[];
  activePath: string;
  completedStepIds: string[];
  mode: AssistantMode;
  messages: AssistantMessage[];
};

export type StoredWorkspace = {
  activeProjectId: string | null;
  projects: CodeProject[];
};

export type AssistantStepContext = {
  id: string;
  title: string;
  instruction: string;
  hint: string;
};

export type AssistantRequest = {
  mode: AssistantMode;
  message: string;
  history: AssistantMessage[];
  files: { path: string; content: string }[];
  activePath: string;
  projectTitle: string;
  templateId: string | null;
  step: AssistantStepContext | null;
  lastRun: { ok: boolean; output: string } | null;
};

export type AssistantResponse = {
  reply: string;
  edits: AssistantEdit[];
  source: 'mock' | 'api';
};

export type PythonRunResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  error: string;
};
