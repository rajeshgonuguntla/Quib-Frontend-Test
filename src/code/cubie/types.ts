import type { ChatMode, CodeTemplate, FileProposal, ProjectFile, RunResult } from '../model';

export type CubieHistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

export type CubieRequest = {
  mode: ChatMode;
  message: string;
  template: CodeTemplate | null;
  stepIndex: number;
  activePath: string;
  files: ProjectFile[];
  lastRun: RunResult | null;
  history: CubieHistoryItem[];
};

export type CubieReply = {
  reply: string;
  proposals?: FileProposal[];
};

/**
 * Body for POST /api/code/assistant on quibapp_backend.
 * Learn mode must not include proposals. The client drops them if it does.
 * Build mode proposals are full file contents, not a patch format.
 * Auth is the same session cookie as the rest of /api.
 */
export type CodeAssistantApiBody = {
  mode: ChatMode;
  message: string;
  templateId: string | null;
  stepIndex: number;
  stepTitle: string | null;
  activePath: string;
  files: { path: string; language: string; content: string }[];
  lastRun: { ok: boolean; stdout: string; stderr: string } | null;
  history: CubieHistoryItem[];
};
