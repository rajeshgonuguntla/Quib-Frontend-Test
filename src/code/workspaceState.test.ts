import { describe, expect, it } from 'vitest';
import { emptyWorkspace } from './storage';
import { templateById } from './templates';
import {
  assistantMessage,
  editFile,
  openTemplate,
  resetActiveProject,
  resolveProposal,
  selectStep,
  setMode,
} from './workspaceState';

describe('workspace edits', () => {
  it('keeps a project, accepts a proposal, and can reset', () => {
    const template = templateById('todo-list')!;
    let state = openTemplate(emptyWorkspace(), template);
    state = openTemplate(state, template);
    expect(state.projects).toHaveLength(1);

    state = selectStep(state, 1);
    state = setMode(state, 'build');
    const proposal = template.steps[1]!.proposals![0]!;
    const message = assistantMessage('change', [proposal]);
    state = {
      ...state,
      projects: state.projects.map((project) => ({ ...project, messages: [message] })),
    };
    const before = state.projects[0]!.files.find((file) => file.path === 'todo.js')!.content;
    expect(before).not.toContain('tasks.push');

    state = resolveProposal(state, message.id, 'accepted');
    const after = state.projects[0]!.files.find((file) => file.path === 'todo.js')!.content;
    expect(after).toContain('tasks.push');
    expect(state.projects[0]!.messages[0]!.proposalState).toBe('accepted');

    state = editFile(state, 'todo.js', 'const tasks = ["keep"];\n');
    state = resolveProposal(state, message.id, 'rejected');
    expect(state.projects[0]!.files.find((file) => file.path === 'todo.js')!.content).toContain('keep');

    state = resetActiveProject(state, template);
    expect(state.projects[0]!.files.find((file) => file.path === 'todo.js')!.content).not.toContain('tasks.push');
    expect(state.projects[0]!.mode).toBe('build');
    expect(state.projects[0]!.messages).toEqual([]);
  });
});
