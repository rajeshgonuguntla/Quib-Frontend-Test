export type CodeLanguage = 'python' | 'html' | 'css' | 'javascript';

export type ProjectRuntime = 'python' | 'web';

export type ChatMode = 'learn' | 'build';

export type ProjectFile = {
  path: string;
  language: CodeLanguage;
  content: string;
};

export type FileProposal = {
  path: string;
  nextContent: string;
  /** File contents when Cubie proposed the change, so the diff stays put after accept. */
  baseContent?: string;
};

export type ProjectStep = {
  id: string;
  title: string;
  body: string;
  /** Guiding question Learn mode can say without handing over the file. */
  hint: string;
  /** Full-file writes Build mode may propose. Nothing is applied until the student accepts. */
  proposals?: FileProposal[];
};

export type CodeTemplate = {
  id: string;
  title: string;
  summary: string;
  runtime: ProjectRuntime;
  files: ProjectFile[];
  steps: ProjectStep[];
};

export type RunResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  previewHtml?: string;
};

export type ProposalState = 'pending' | 'accepted' | 'rejected';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposals?: FileProposal[];
  proposalState?: ProposalState;
};

export type StoredProject = {
  templateId: string;
  name: string;
  runtime: ProjectRuntime;
  files: ProjectFile[];
  activePath: string;
  stepIndex: number;
  mode: ChatMode;
  messages: ChatMessage[];
};

export type StoredWorkspace = {
  activeTemplateId: string | null;
  projects: StoredProject[];
};

export function languageFromPath(path: string): CodeLanguage {
  const name = path.toLowerCase();
  if (name.endsWith('.py')) return 'python';
  if (name.endsWith('.css')) return 'css';
  if (name.endsWith('.js') || name.endsWith('.mjs')) return 'javascript';
  return 'html';
}

export function monacoLanguage(language: CodeLanguage): string {
  if (language === 'python') return 'python';
  if (language === 'css') return 'css';
  if (language === 'javascript') return 'javascript';
  return 'html';
}

export function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function isSafeProjectPath(path: string): boolean {
  if (!path || path.length > 120) return false;
  if (path.startsWith('/') || path.includes('..') || path.includes('\\')) return false;
  return /^[a-zA-Z0-9._/-]+$/.test(path);
}

export function applyProposals(files: ProjectFile[], proposals: FileProposal[]): ProjectFile[] {
  const next = files.map((file) => ({ ...file }));
  for (const proposal of proposals) {
    if (!isSafeProjectPath(proposal.path)) continue;
    const existing = next.find((file) => file.path === proposal.path);
    if (existing) {
      existing.content = proposal.nextContent;
      existing.language = languageFromPath(proposal.path);
      continue;
    }
    next.push({
      path: proposal.path,
      language: languageFromPath(proposal.path),
      content: proposal.nextContent,
    });
  }
  return next;
}

export function cloneFiles(files: ProjectFile[]): ProjectFile[] {
  return files.map((file) => ({ ...file }));
}
