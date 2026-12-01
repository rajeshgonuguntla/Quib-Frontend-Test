import axios from 'axios';
import { isSafeProjectPath } from '../model';
import type { FileProposal } from '../model';
import { mockCubieReply } from './mockCubie';
import type { CodeAssistantApiBody, CubieReply, CubieRequest } from './types';

export type AssistantMode = 'live' | 'mock';

export function resolveCodeAssistantMode(mode: string | undefined): AssistantMode {
  return mode === 'live' ? 'live' : 'mock';
}

export function toCodeAssistantBody(request: CubieRequest): CodeAssistantApiBody {
  const step = request.template?.steps[request.stepIndex] ?? null;
  return {
    mode: request.mode,
    message: request.message,
    templateId: request.template?.id ?? null,
    stepIndex: request.stepIndex,
    stepTitle: step?.title ?? null,
    activePath: request.activePath,
    files: request.files.map((file) => ({
      path: file.path,
      language: file.language,
      content: file.content,
    })),
    lastRun: request.lastRun
      ? { ok: request.lastRun.ok, stdout: request.lastRun.stdout, stderr: request.lastRun.stderr }
      : null,
    history: request.history,
  };
}

function sanitizeProposals(value: unknown): FileProposal[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const proposals = value.filter((item): item is FileProposal => {
    if (!item || typeof item !== 'object') return false;
    const proposal = item as FileProposal;
    return typeof proposal.path === 'string'
      && typeof proposal.nextContent === 'string'
      && isSafeProjectPath(proposal.path);
  });
  return proposals.length > 0 ? proposals : undefined;
}

function liveFailure(err: unknown): string {
  if (typeof err === 'object' && err && 'response' in err) {
    const status = (err as { response?: { status?: number } }).response?.status;
    if (status) return `the assistant returned ${status}`;
  }
  return 'the assistant did not respond';
}

export type CubiePoster = (url: string, body: CodeAssistantApiBody) => Promise<{ data: unknown }>;

/**
 * Mock unless VITE_CODE_ASSISTANT_MODE=live.
 * Live posts to /api/code/assistant on the Cubit API (rajeshgonuguntla/quibapp_backend).
 * That route still needs to be added. It should require the same session cookie as other
 * /api routes, accept the body from toCodeAssistantBody, and return
 * { reply: string, proposals?: { path: string, nextContent: string }[] }.
 * In learn mode the model must not write the solution; this client strips proposals anyway.
 */
export async function sendCubieMessage(
  request: CubieRequest,
  options?: { assistantMode?: AssistantMode; post?: CubiePoster },
): Promise<CubieReply> {
  const assistantMode = options?.assistantMode
    ?? resolveCodeAssistantMode(import.meta.env.VITE_CODE_ASSISTANT_MODE);
  if (assistantMode === 'mock') {
    const reply = mockCubieReply(request);
    return request.mode === 'learn' ? { reply: reply.reply } : reply;
  }

  const post: CubiePoster = options?.post
    ?? ((url, body) => axios.post(url, body));
  try {
    const { data } = await post('/api/code/assistant', toCodeAssistantBody(request));
    const record = data && typeof data === 'object' ? data as { reply?: unknown; proposals?: unknown } : {};
    const reply = typeof record.reply === 'string' && record.reply.trim()
      ? record.reply
      : 'Cubie did not send a reply.';
    if (request.mode === 'learn') return { reply };
    return { reply, proposals: sanitizeProposals(record.proposals) };
  } catch (err) {
    return {
      reply: `Cubie could not reach the assistant (${liveFailure(err)}). Live mode calls POST /api/code/assistant. Unset VITE_CODE_ASSISTANT_MODE to use the built-in practice replies.`,
    };
  }
}
