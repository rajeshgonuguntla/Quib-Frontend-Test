import type { AssistantEdit, AssistantRequest, AssistantResponse } from './types';
import { templateById } from './templates';

/**
 * Cubie for the Build workspace.
 *
 * Leave `VITE_CODE_ASSISTANT_URL` empty to use the in-browser practice assistant.
 * Set it to a same-origin path such as `/api/code/assistant` when
 * rajeshgonuguntla/quibapp_backend ships the route. Do not put an API key in
 * this env var. The Vite bundle is public. Auth stays on the session cookie,
 * the same way course chat calls `/api/courses/:id/chat`.
 *
 * POST body: AssistantRequest, without solution code.
 * Response JSON: `{ reply: string, edits?: { path: string, content: string }[] }`
 * Learn mode replies with a hint and no full solution. The client drops edits
 * in Learn mode even if a response includes them.
 * Build mode edits are full file contents, not patches. The student accepts
 * or rejects them. Paths are a single file name (`[A-Za-z0-9._-]+`).
 */

const WANTS_SOLUTION = /\b(write|give|show|paste)\b[\s\S]{0,48}\b(code|solution|answer)\b|\bjust (do|write|build) it\b|\bdo it for me\b|\bwrite it for me\b/i;
const ASKS_ABOUT_ERROR = /error|fail|why|broke|wrong|stuck|traceback/i;

export function codeAssistantUrl(envUrl: string | undefined = import.meta.env.VITE_CODE_ASSISTANT_URL): string {
  return (envUrl ?? '').trim();
}

export function sanitizeEdits(edits: unknown): AssistantEdit[] {
  if (!Array.isArray(edits)) return [];
  const clean: AssistantEdit[] = [];
  for (const edit of edits) {
    if (!edit || typeof edit !== 'object') continue;
    const path = (edit as { path?: unknown }).path;
    const content = (edit as { content?: unknown }).content;
    if (typeof path !== 'string' || typeof content !== 'string') continue;
    if (!/^[A-Za-z0-9._-]+$/.test(path)) continue;
    if (content.length > 100_000) continue;
    clean.push({ path, content });
  }
  return clean;
}

export function explainRunFailure(output: string): string {
  const text = output || '';
  if (/IndentationError/.test(text)) {
    return 'Python cares about indentation. Lines inside a loop or if need to line up with each other. Which line does the message point to?';
  }
  if (/NameError/.test(text)) {
    return 'A name in that line is not defined yet. Check the spelling, and that you assign it before you use it. What is the name in the error?';
  }
  if (/TypeError/.test(text)) {
    return 'A value has a different type than the operation expects. What did you pass, and what did that line expect?';
  }
  if (/ReferenceError/.test(text)) {
    return 'JavaScript cannot find that name. Check the spelling and that you declared it with const or let before using it.';
  }
  if (/SyntaxError|Unexpected token/.test(text)) {
    return 'The file stopped on a syntax error. Check quotes, colons, and brackets on the line the message names. What is on that line?';
  }
  if (/does not prompt for input/.test(text)) {
    return 'This runner cannot wait for typed input. Put the tries in a list and loop over them. Which values do you want to try?';
  }
  return 'Read the last line of the output. What is the error name, and which line does it point to?';
}

export function mockCodeAssistant(request: AssistantRequest): AssistantResponse {
  const step = request.step;
  if (request.mode === 'learn') {
    return { reply: learnReply(request), edits: [], source: 'mock' };
  }

  const template = templateById(request.templateId);
  const templateStep = template?.steps.find((item) => item.id === step?.id) ?? null;
  if (!templateStep) {
    return {
      reply: 'The guide steps are already in the files. This practice assistant drafts those steps. A connected tutor can draft a new change from your message.',
      edits: [],
      source: 'mock',
    };
  }

  const edits = templateStep.files.filter((target) => {
    const current = request.files.find((file) => file.path === target.path);
    return !current || current.content !== target.content;
  });
  if (edits.length === 0) {
    return {
      reply: `“${templateStep.title}” is already in the files. Mark the step done, or ask about the next one.`,
      edits: [],
      source: 'mock',
    };
  }
  return {
    reply: `Here is a draft for “${templateStep.title}”. Read the diff, then accept or reject it. This practice assistant follows the guide step. A connected tutor can draft the exact change you describe.`,
    edits,
    source: 'mock',
  };
}

function learnReply(request: AssistantRequest): string {
  const hint = request.step?.hint;
  if (WANTS_SOLUTION.test(request.message)) {
    const lead = hint ? `${hint} ` : '';
    return `${lead}I will not write the step for you in Learn mode. What have you tried so far?`;
  }
  if (request.lastRun && !request.lastRun.ok && ASKS_ABOUT_ERROR.test(request.message)) {
    return explainRunFailure(request.lastRun.output);
  }
  if (hint) {
    return `${hint} What will you change first for “${request.step?.title}”?`;
  }
  return 'Say which part you are stuck on, and what you expected to happen.';
}

export async function requestCodeAssistant(
  request: AssistantRequest,
  options?: {
    url?: string;
    post?: (url: string, body: AssistantRequest) => Promise<unknown>;
  },
): Promise<AssistantResponse> {
  const url = (options?.url ?? codeAssistantUrl()).trim();
  const response = url
    ? parseAssistantPayload(await (options?.post ?? defaultPost)(url, request))
    : mockCodeAssistant(request);
  if (request.mode === 'learn') {
    return { ...response, edits: [] };
  }
  return response;
}

async function defaultPost(url: string, body: AssistantRequest): Promise<unknown> {
  const { default: axios } = await import('axios');
  const res = await axios.post(url, body);
  return res.data;
}

function parseAssistantPayload(data: unknown): AssistantResponse {
  if (!data || typeof data !== 'object') {
    throw new Error('The assistant returned an empty response.');
  }
  const reply = (data as { reply?: unknown }).reply;
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error('The assistant returned no reply.');
  }
  return {
    reply: reply.trim(),
    edits: sanitizeEdits((data as { edits?: unknown }).edits),
    source: 'api',
  };
}
