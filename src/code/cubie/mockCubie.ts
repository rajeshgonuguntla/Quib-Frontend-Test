import type { CodeTemplate, FileProposal, ProjectStep } from '../model';
import type { CubieRequest, CubieReply } from './types';

const SOLUTION_ASK = /full solution|write the (code|solution|program|file)|write it for me|just (do|write|give)|give me the (answer|code|solution)|complete (it|the|this)|solve it|do it for me/i;
const ERROR_ASK = /error|fail|why|broke|wrong|crash|exception|traceback/i;
const BUILD_ASK = /build this|this step|scaffold|write (it|this|the)|implement|do this|apply|go ahead|make (the|this) change/i;

export function explainRunError(stderr: string): string {
  const nameError = stderr.match(/NameError: name '([^']+)' is not defined/);
  if (nameError) {
    const name = nameError[1];
    return `Python raised a NameError because \`${name}\` is used before it has a value. Find the line that mentions \`${name}\`. What should create it before that line uses it?`;
  }
  const referenceError = stderr.match(/ReferenceError:\s*([A-Za-z_$][\w$]*)/);
  if (referenceError) {
    const name = referenceError[1];
    return `The browser raised a ReferenceError for \`${name}\`. That name is not defined yet. Where should you create \`${name}\` before you use it?`;
  }
  if (/IndentationError/.test(stderr)) {
    return 'Python raised an IndentationError. Spaces at the start of a line show what sits inside a loop or if. How many spaces does the line just above use?';
  }
  if (/SyntaxError/.test(stderr)) {
    return 'This is a SyntaxError, so one line is not valid yet. Check the line number for a missing colon, quote, or parenthesis. Which character looks unfinished?';
  }
  if (/TypeError/.test(stderr)) {
    return 'This is a TypeError: a value has the wrong kind for that operation. What did you expect that value to be, and what does the line actually give you?';
  }
  if (/ValueError/.test(stderr)) {
    return 'This is a ValueError. The program got a value it cannot use, often text where a number is required. What should be typed, and what does int(...) need?';
  }
  const firstLine = stderr.trim().split('\n').find((line) => line.trim()) ?? 'The program stopped.';
  return `The run stopped: ${firstLine} Read that once, then point at the line you think it means. What is that line trying to do?`;
}

function stepFromMessage(template: CodeTemplate | null, message: string, stepIndex: number): ProjectStep | null {
  if (!template) return null;
  const numbered = message.match(/step\s+(\d+)/i);
  if (numbered) {
    const index = Number(numbered[1]) - 1;
    if (template.steps[index]) return template.steps[index]!;
  }
  const lowered = message.toLowerCase();
  const byTitle = template.steps.find((step) => lowered.includes(step.title.toLowerCase()));
  if (byTitle) return byTitle;
  return template.steps[stepIndex] ?? null;
}

function usableProposals(step: ProjectStep | null): FileProposal[] {
  return (step?.proposals ?? []).filter((proposal) => proposal.path && proposal.nextContent.trim().length > 0);
}

/** Local Cubie. Learn mode never returns file writes. Build mode only proposes them. */
export function mockCubieReply(request: CubieRequest): CubieReply {
  const step = stepFromMessage(request.template, request.message, request.stepIndex);
  const trimmed = request.message.trim();

  if (request.mode === 'learn') {
    if (SOLUTION_ASK.test(trimmed)) {
      return {
        reply: step
          ? `I won't write this step for you. ${step.hint}`
          : 'I won\'t write the whole program. What is the next small piece you want to try yourself?',
      };
    }
    if (request.lastRun && !request.lastRun.ok && request.lastRun.stderr && ERROR_ASK.test(trimmed)) {
      return { reply: explainRunError(request.lastRun.stderr) };
    }
    if (step) {
      return { reply: `${step.hint} What will you try first?` };
    }
    return { reply: 'Open a project step, then tell me what you expected to happen.' };
  }

  const proposals = usableProposals(step);
  const askedToBuild = BUILD_ASK.test(trimmed) || /step\s+\d+/i.test(trimmed);
  if (askedToBuild && proposals.length > 0 && step) {
    return {
      reply: `Here is a change for “${step.title}”. Accept it to update your files, or reject it and keep what you wrote.`,
      proposals,
    };
  }
  if (askedToBuild && step && proposals.length === 0) {
    return { reply: `“${step.title}” is yours to try. ${step.hint}` };
  }
  return {
    reply: 'Say “build this step” when you want a change. I will show a diff, and nothing updates until you accept it.',
  };
}
