import { useEffect, useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { Check, ChevronLeft, ChevronRight, Moon, Play, Plus, Send, Sun, Trash2 } from 'lucide-react';
import { useTheme } from '../components/ThemeContext';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { cn } from '../components/ui/utils';
import { codeAssistantUrl, requestCodeAssistant } from './assistant';
import { diffLines } from './diff';
import './monacoEnvironment';
import { buildPreviewDocument } from './previewDoc';
import {
  applyEdits,
  completeMatchedSteps,
  currentStep,
  languageFromPath,
  monacoLanguage,
  validateFileName,
} from './project';
import { runPython } from './pythonRunner';
import { loadWorkspace, saveWorkspace, workspaceWithProject } from './storage';
import { CODE_TEMPLATES, templateById } from './templates';
import type { AssistantEdit, AssistantMode, CodeProject, CodeTemplate, StoredWorkspace } from './types';

loader.config({ monaco });

type PhonePane = 'files' | 'editor' | 'output' | 'chat';

function usePhone(): boolean {
  const [phone, setPhone] = useState(() => (
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 767px)').matches
      : false
  ));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(max-width: 767px)');
    const apply = () => setPhone(query.matches);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);
  return phone;
}

export function CodeWorkspacePage() {
  const { isDark, toggleTheme } = useTheme();
  const phone = usePhone();
  const [workspace, setWorkspace] = useState<StoredWorkspace>(() => loadWorkspace());
  const [proposal, setProposal] = useState<AssistantEdit[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);
  const [runFailed, setRunFailed] = useState(false);
  const [lastRun, setLastRun] = useState<{ ok: boolean; output: string } | null>(null);
  const [pane, setPane] = useState<PhonePane>('editor');
  const [filesOpen, setFilesOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [outputTab, setOutputTab] = useState<'output' | 'preview'>('preview');
  const [previewNonce, setPreviewNonce] = useState(0);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileError, setNewFileError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sendSeq = useRef(0);

  const project = workspace.projects.find((item) => item.id === workspace.activeProjectId) ?? null;
  const template = templateById(project?.templateId);
  const steps = template?.steps ?? [];
  const step = project ? currentStep(steps, project.completedStepIds) : null;
  const activeFile = project?.files.find((file) => file.path === project.activePath) ?? project?.files[0] ?? null;
  const preview = project ? buildPreviewDocument(project.files) : null;
  const connected = Boolean(codeAssistantUrl());

  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  function updateProject(projectId: string, recipe: (current: CodeProject) => CodeProject) {
    setWorkspace((state) => ({
      ...state,
      projects: state.projects.map((item) => (item.id === projectId ? recipe(item) : item)),
    }));
  }

  function startTemplate(templateId: string) {
    setWorkspace((state) => workspaceWithProject(state, templateId));
    setProposal(null);
    setTemplatesOpen(false);
    setPane('editor');
    setLastRun(null);
    setOutput('');
    setRunFailed(false);
    setOutputTab(templateById(templateId)?.kind === 'python' ? 'output' : 'preview');
    setConfirmReset(false);
    setConfirmDelete(false);
  }

  function selectProject(projectId: string) {
    setWorkspace((state) => ({ ...state, activeProjectId: projectId }));
    setProposal(null);
    setLastRun(null);
    setOutput('');
    setRunFailed(false);
    const next = workspace.projects.find((item) => item.id === projectId);
    setOutputTab(templateById(next?.templateId)?.kind === 'python' ? 'output' : 'preview');
  }

  async function onRun() {
    if (!project || !activeFile || running) return;
    if (activeFile.language === 'python') {
      setOutputTab('output');
      setPane('output');
      setRunning(true);
      setOutput('Loading Python…');
      setRunFailed(false);
      const result = await runPython(activeFile.content);
      const text = [result.stdout, result.stderr, result.error].filter(Boolean).join('\n').trim();
      const shown = text || '(no output)';
      setOutput(shown);
      setRunFailed(!result.ok);
      setLastRun({ ok: result.ok, output: shown });
      setRunning(false);
      return;
    }
    setPreviewNonce((value) => value + 1);
    setOutput('Preview updated.');
    setRunFailed(false);
    setLastRun({ ok: true, output: 'Preview updated.' });
    setOutputTab('preview');
    setPane('output');
  }

  async function send(text: string, mode: AssistantMode = project?.mode ?? 'learn') {
    const message = text.trim();
    if (!message || !project || sending) return;
    const projectId = project.id;
    const seq = sendSeq.current + 1;
    sendSeq.current = seq;
    setDraft('');
    setSending(true);
    setChatError(null);
    setPane('chat');
    const history = project.messages.slice(-12);
    updateProject(projectId, (current) => ({
      ...current,
      messages: [...current.messages, { role: 'user', content: message }],
    }));
    try {
      const response = await requestCodeAssistant({
        mode,
        message,
        history,
        files: project.files.map((file) => ({ path: file.path, content: file.content })),
        activePath: project.activePath,
        projectTitle: project.title,
        templateId: project.templateId,
        step: step
          ? { id: step.id, title: step.title, instruction: step.instruction, hint: step.hint }
          : null,
        lastRun,
      });
      if (sendSeq.current !== seq) return;
      updateProject(projectId, (current) => ({
        ...current,
        messages: [...current.messages, { role: 'assistant', content: response.reply }],
      }));
      setProposal(response.edits.length > 0 ? response.edits : null);
    } catch (error) {
      if (sendSeq.current !== seq) return;
      setChatError(error instanceof Error ? error.message : 'Cubie could not reply.');
    } finally {
      if (sendSeq.current === seq) setSending(false);
    }
  }

  function acceptProposal() {
    if (!project || !proposal?.length) return;
    const edits = proposal;
    updateProject(project.id, (current) => {
      const files = applyEdits(current.files, edits);
      return {
        ...current,
        files,
        activePath: edits[0]?.path ?? current.activePath,
        completedStepIds: completeMatchedSteps(steps, files, current.completedStepIds),
        messages: [...current.messages, { role: 'assistant', content: `Updated ${edits.map((edit) => edit.path).join(', ')}.` }],
      };
    });
    setProposal(null);
    setPane('editor');
  }

  function rejectProposal() {
    if (!project || !proposal) return;
    updateProject(project.id, (current) => ({
      ...current,
      messages: [...current.messages, { role: 'assistant', content: 'Draft discarded. The files are unchanged.' }],
    }));
    setProposal(null);
  }

  function markStepDone() {
    if (!project || !step) return;
    updateProject(project.id, (current) => ({
      ...current,
      completedStepIds: current.completedStepIds.includes(step.id)
        ? current.completedStepIds
        : [...current.completedStepIds, step.id],
    }));
  }

  function addFile() {
    if (!project) return;
    const error = validateFileName(newFileName, project.files.map((file) => file.path));
    setNewFileError(error);
    if (error) return;
    const path = newFileName.trim();
    updateProject(project.id, (current) => ({
      ...current,
      activePath: path,
      files: [...current.files, { path, content: '', language: languageFromPath(path) }],
    }));
    setNewFileName('');
    setNewFileOpen(false);
    setNewFileError(null);
    setPane('editor');
  }

  function removeFile(path: string) {
    if (!project || project.files.length < 2) return;
    updateProject(project.id, (current) => {
      const files = current.files.filter((file) => file.path !== path);
      return {
        ...current,
        files,
        activePath: current.activePath === path ? files[0]!.path : current.activePath,
      };
    });
  }

  function resetFiles() {
    if (!project || !template) return;
    updateProject(project.id, (current) => ({
      ...current,
      files: template.files.map((file) => ({ ...file })),
      activePath: template.files[0]?.path ?? current.activePath,
      completedStepIds: [],
    }));
    setProposal(null);
    setConfirmReset(false);
    setOutput('');
    setLastRun(null);
  }

  function deleteProject() {
    if (!project) return;
    const projectId = project.id;
    setWorkspace((state) => {
      const projects = state.projects.filter((item) => item.id !== projectId);
      return { projects, activeProjectId: projects[0]?.id ?? null };
    });
    setProposal(null);
    setConfirmDelete(false);
  }

  const runLabel = activeFile?.language === 'python' ? 'Run Python' : 'Run preview';

  return (
    <div className="cuib-app flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <p className="text-sm text-[var(--ink-soft)]">Separate from your courses</p>
        <button
          type="button"
          onClick={toggleTheme}
          className="flex size-11 items-center justify-center rounded-lg text-[var(--ink-soft)]"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
      <div className="min-h-0 flex-1 p-3 md:p-4">
    <div
      data-testid="code-workspace"
      className="flex h-[calc(100dvh-5.5rem)] min-h-[520px] flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] max-md:h-[calc(100dvh-5rem)] max-md:min-h-0"
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] px-3 py-2">
        <div className="mr-auto min-w-[140px]">
          <h1 className="text-[18px] font-bold tracking-[-0.015em] text-[var(--ink)]">Build</h1>
          <p className="text-[13px] text-[var(--ink-soft)]">Learn to build with AI</p>
        </div>
        {project ? (
          <label className="min-w-0 text-[13px] text-[var(--ink-soft)]">
            <span className="sr-only">Project</span>
            <select
              aria-label="Project"
              value={project.id}
              onChange={(event) => selectProject(event.target.value)}
              className="h-11 max-w-[220px] rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-base text-[var(--ink)] md:text-sm"
            >
              {workspace.projects.map((item) => (
                <option key={item.id} value={item.id}>{item.title}</option>
              ))}
            </select>
          </label>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="min-h-11 border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--fill)]"
          onClick={() => setTemplatesOpen(true)}
        >
          Templates
        </Button>
        {project ? (
          <div className="flex rounded-lg border border-[var(--border)] p-0.5" role="group" aria-label="Cubie mode">
            {(['learn', 'build'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                data-testid={`mode-${mode}`}
                aria-pressed={project.mode === mode}
                onClick={() => updateProject(project.id, (current) => ({ ...current, mode }))}
                className={cn(
                  'min-h-11 rounded-md px-3 text-sm',
                  project.mode === mode ? 'bg-[var(--fill)] font-semibold text-[var(--ink)]' : 'text-[var(--ink-soft)]',
                )}
              >
                {mode === 'learn' ? 'Learn' : 'Build'}
              </button>
            ))}
          </div>
        ) : null}
        <Button
          type="button"
          data-testid="run-button"
          disabled={!project || running}
          onClick={() => void onRun()}
          className="min-h-11 bg-[var(--accent)] text-white hover:bg-[var(--accent)] hover:opacity-90"
        >
          <Play size={14} />
          {running ? 'Running' : runLabel}
        </Button>
      </header>

      {project && step ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] px-3 py-2">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-faint)]">
              Step {steps.findIndex((item) => item.id === step.id) + 1} of {steps.length}
              {' · '}
              {step.title}
            </p>
            <p className="mt-1 text-sm text-[var(--ink)]">{step.instruction}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            data-testid="mark-step-done"
            onClick={markStepDone}
            className="min-h-11 border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--fill)]"
          >
            Mark step done
          </Button>
        </div>
      ) : null}
      {project && !step ? (
        <p className="border-b border-[var(--border)] px-3 py-2 text-sm text-[var(--ink-soft)]">
          Guide finished. Keep editing, or start another project.
        </p>
      ) : null}

      {!project ? (
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <p className="mb-3 text-sm text-[var(--ink-soft)]">Pick a project. Files stay in this browser.</p>
          <TemplateList onStart={startTemplate} />
        </div>
      ) : phone ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="grid grid-cols-4 border-b border-[var(--border)]" role="tablist" aria-label="Workspace">
            {([
              ['files', 'Files'],
              ['editor', 'Editor'],
              ['output', 'Output'],
              ['chat', 'Cubie'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={pane === id}
                onClick={() => setPane(id)}
                className={cn(
                  'min-h-11 text-sm',
                  pane === id ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-soft)]',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">
            {pane === 'files' ? (
              <FileColumn
                project={project}
                steps={steps}
                onSelect={(path) => {
                  updateProject(project.id, (current) => ({ ...current, activePath: path }));
                  setPane('editor');
                }}
                onRemove={removeFile}
                newFileOpen={newFileOpen}
                newFileName={newFileName}
                newFileError={newFileError}
                onNewFileName={setNewFileName}
                onToggleNewFile={() => {
                  setNewFileOpen((open) => !open);
                  setNewFileError(null);
                }}
                onAddFile={addFile}
                confirmReset={confirmReset}
                onToggleReset={() => setConfirmReset((value) => !value)}
                onReset={resetFiles}
                confirmDelete={confirmDelete}
                onToggleDelete={() => setConfirmDelete((value) => !value)}
                onDelete={deleteProject}
              />
            ) : null}
            {pane === 'editor' && activeFile ? (
              <EditorPane
                path={activeFile.path}
                language={monacoLanguage(activeFile.language)}
                value={activeFile.content}
                dark={isDark}
                fontSize={16}
                onChange={(value) => {
                  if (value == null) return;
                  const path = activeFile.path;
                  updateProject(project.id, (current) => ({
                    ...current,
                    files: current.files.map((file) => (file.path === path ? { ...file, content: value } : file)),
                  }));
                }}
              />
            ) : null}
            {pane === 'output' ? (
              <OutputPane
                tab={outputTab}
                onTab={setOutputTab}
                output={output}
                failed={runFailed}
                running={running}
                preview={preview}
                previewKey={`${project.id}:${previewNonce}:${preview ?? ''}`}
                onExplain={runFailed ? () => void send('Why did this fail?', 'learn') : undefined}
              />
            ) : null}
            {pane === 'chat' ? (
              <ChatColumn
                project={project}
                proposal={proposal}
                draft={draft}
                sending={sending}
                error={chatError}
                connected={connected}
                onDraft={setDraft}
                onSend={() => void send(draft)}
                onAccept={acceptProposal}
                onReject={rejectProposal}
              />
            ) : null}
          </div>
        </div>
      ) : (
        <div className="relative hidden min-h-0 flex-1 md:flex">
          <div
            id="code-files"
            className={cn(
              'min-h-0 shrink-0 border-r border-[var(--border)]',
              filesOpen ? 'w-[232px]' : 'w-0 overflow-hidden border-r-0',
            )}
          >
            {filesOpen ? (
              <FileColumn
                project={project}
                steps={steps}
                onSelect={(path) => updateProject(project.id, (current) => ({ ...current, activePath: path }))}
                onRemove={removeFile}
                newFileOpen={newFileOpen}
                newFileName={newFileName}
                newFileError={newFileError}
                onNewFileName={setNewFileName}
                onToggleNewFile={() => {
                  setNewFileOpen((open) => !open);
                  setNewFileError(null);
                }}
                onAddFile={addFile}
                confirmReset={confirmReset}
                onToggleReset={() => setConfirmReset((value) => !value)}
                onReset={resetFiles}
                confirmDelete={confirmDelete}
                onToggleDelete={() => setConfirmDelete((value) => !value)}
                onDelete={deleteProject}
              />
            ) : null}
          </div>
          <button
            type="button"
            className="cuib-edge-toggle cuib-edge-toggle--vertical"
            aria-expanded={filesOpen}
            aria-controls="code-files"
            aria-label={filesOpen ? 'Collapse files' : 'Expand files'}
            onClick={() => setFilesOpen((open) => !open)}
            style={filesOpen
              ? { left: 232, right: 'auto', transform: 'translateX(-50%)' }
              : { left: 0, right: 'auto', transform: 'none' }}
          >
            {filesOpen ? <ChevronLeft size={14} strokeWidth={2.2} /> : <ChevronRight size={14} strokeWidth={2.2} />}
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="min-h-0 flex-1">
              {activeFile ? (
                <EditorPane
                  path={activeFile.path}
                  language={monacoLanguage(activeFile.language)}
                  value={activeFile.content}
                  dark={isDark}
                  fontSize={13}
                  onChange={(value) => {
                    if (value == null) return;
                    const path = activeFile.path;
                    updateProject(project.id, (current) => ({
                      ...current,
                      files: current.files.map((file) => (file.path === path ? { ...file, content: value } : file)),
                    }));
                  }}
                />
              ) : null}
            </div>
            <div className="h-[200px] shrink-0 border-t border-[var(--border)]">
              <OutputPane
                tab={outputTab}
                onTab={setOutputTab}
                output={output}
                failed={runFailed}
                running={running}
                preview={preview}
                previewKey={`${project.id}:${previewNonce}`}
                onExplain={runFailed ? () => void send('Why did this fail?', 'learn') : undefined}
              />
            </div>
          </div>
          <div
            id="code-chat"
            className={cn(
              'min-h-0 shrink-0 border-l border-[var(--border)]',
              chatOpen ? 'w-[320px]' : 'w-0 overflow-hidden border-l-0',
            )}
          >
            {chatOpen ? (
              <ChatColumn
                project={project}
                proposal={proposal}
                draft={draft}
                sending={sending}
                error={chatError}
                connected={connected}
                onDraft={setDraft}
                onSend={() => void send(draft)}
                onAccept={acceptProposal}
                onReject={rejectProposal}
              />
            ) : null}
          </div>
          <button
            type="button"
            className="cuib-edge-toggle cuib-edge-toggle--vertical"
            aria-expanded={chatOpen}
            aria-controls="code-chat"
            aria-label={chatOpen ? 'Collapse chat' : 'Expand chat'}
            onClick={() => setChatOpen((open) => !open)}
            style={chatOpen
              ? { right: 320, left: 'auto', transform: 'translateX(50%)' }
              : { right: 0, left: 'auto', transform: 'none' }}
          >
            {chatOpen ? <ChevronRight size={14} strokeWidth={2.2} /> : <ChevronLeft size={14} strokeWidth={2.2} />}
          </button>
        </div>
      )}

      <Dialog open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <DialogContent className="cuib-app max-h-[85dvh] overflow-auto border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Project templates</DialogTitle>
            <DialogDescription>Start a guided project. Files you already have stay in this browser.</DialogDescription>
          </DialogHeader>
          <TemplateList onStart={startTemplate} />
        </DialogContent>
      </Dialog>
    </div>
      </div>
    </div>
  );
}

function TemplateList({ onStart }: { onStart: (templateId: string) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {CODE_TEMPLATES.map((template) => (
        <li key={template.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] px-3 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--ink)]">{template.title}</p>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">{template.summary}</p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-faint)]">
              {template.kind === 'python' ? 'Python' : 'HTML, CSS, JS'}
            </p>
          </div>
          <Button
            type="button"
            data-testid={`template-${template.id}`}
            onClick={() => onStart(template.id)}
            className="min-h-11 bg-[var(--accent)] text-white hover:bg-[var(--accent)] hover:opacity-90"
          >
            Start
          </Button>
        </li>
      ))}
    </ul>
  );
}

function FileColumn({
  project,
  steps,
  onSelect,
  onRemove,
  newFileOpen,
  newFileName,
  newFileError,
  onNewFileName,
  onToggleNewFile,
  onAddFile,
  confirmReset,
  onToggleReset,
  onReset,
  confirmDelete,
  onToggleDelete,
  onDelete,
}: {
  project: CodeProject;
  steps: CodeTemplate['steps'];
  onSelect: (path: string) => void;
  onRemove: (path: string) => void;
  newFileOpen: boolean;
  newFileName: string;
  newFileError: string | null;
  onNewFileName: (value: string) => void;
  onToggleNewFile: () => void;
  onAddFile: () => void;
  confirmReset: boolean;
  onToggleReset: () => void;
  onReset: () => void;
  confirmDelete: boolean;
  onToggleDelete: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-faint)]">Files</p>
        <button type="button" onClick={onToggleNewFile} className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--ink)]">
          <Plus size={14} />
          New
        </button>
      </div>
      {newFileOpen ? (
        <form
          className="flex flex-col gap-2 px-3 pb-2"
          onSubmit={(event) => {
            event.preventDefault();
            onAddFile();
          }}
        >
          <Input
            aria-label="New file name"
            value={newFileName}
            onChange={(event) => onNewFileName(event.target.value)}
            placeholder="notes.py"
            className="border-[var(--border)] bg-[var(--bg)] text-base text-[var(--ink)] md:text-sm"
          />
          {newFileError ? <p className="text-sm text-[var(--ink-soft)]">{newFileError}</p> : null}
          <Button type="submit" variant="outline" className="min-h-11 border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]">
            Add file
          </Button>
        </form>
      ) : null}
      <ul className="min-h-0 flex-1 overflow-auto px-2">
        {project.files.map((file) => {
          const active = file.path === project.activePath;
          return (
            <li key={file.path} className="flex items-center">
              <button
                type="button"
                data-testid={`file-${file.path}`}
                onClick={() => onSelect(file.path)}
                className={cn(
                  'min-h-11 flex-1 truncate rounded-md px-2 text-left font-mono text-[13px]',
                  active ? 'bg-[var(--fill)] font-semibold text-[var(--ink)]' : 'text-[var(--ink-soft)]',
                )}
              >
                {file.path}
              </button>
              {project.files.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remove ${file.path}`}
                  onClick={() => onRemove(file.path)}
                  className="inline-flex size-11 items-center justify-center text-[var(--ink-faint)]"
                >
                  <Trash2 size={14} />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="max-h-[46%] overflow-auto border-t border-[var(--border)] px-3 py-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-faint)]">Steps</p>
        <ol className="mt-2 flex flex-col gap-2">
          {steps.map((item, index) => {
            const done = project.completedStepIds.includes(item.id);
            return (
              <li key={item.id} className="text-sm text-[var(--ink)]">
                <span className="flex items-start gap-2">
                  {done ? <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" /> : (
                    <span className="mt-0.5 w-3.5 shrink-0 font-mono text-[11px] text-[var(--ink-faint)]">{index + 1}</span>
                  )}
                  <span className={done ? 'text-[var(--ink-soft)]' : ''}>{item.title}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-col gap-1">
          <button type="button" onClick={onToggleReset} className="min-h-11 text-left text-sm text-[var(--ink-soft)]">
            {confirmReset ? 'Reset files to the template' : 'Reset files'}
          </button>
          {confirmReset ? (
            <Button type="button" variant="outline" onClick={onReset} className="min-h-11 border-[var(--border)] text-[var(--ink)]">
              Reset
            </Button>
          ) : null}
          <button type="button" onClick={onToggleDelete} className="min-h-11 text-left text-sm text-[var(--ink-soft)]">
            {confirmDelete ? 'Delete this project' : 'Delete project'}
          </button>
          {confirmDelete ? (
            <Button type="button" variant="outline" onClick={onDelete} className="min-h-11 border-[var(--border)] text-[var(--ink)]">
              Delete
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function EditorPane({
  path,
  language,
  value,
  dark,
  fontSize,
  onChange,
}: {
  path: string;
  language: string;
  value: string;
  dark: boolean;
  fontSize: number;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <div className="h-full min-h-0">
      <Editor
        height="100%"
        key={path}
        path={path}
        language={language}
        theme={dark ? 'vs-dark' : 'vs'}
        value={value}
        onChange={onChange}
        options={{
          fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
          fontSize,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          tabSize: 2,
          automaticLayout: true,
          wordWrap: 'on',
          padding: { top: 12 },
        }}
      />
    </div>
  );
}

function OutputPane({
  tab,
  onTab,
  output,
  failed,
  running,
  preview,
  previewKey,
  onExplain,
}: {
  tab: 'output' | 'preview';
  onTab: (tab: 'output' | 'preview') => void;
  output: string;
  failed: boolean;
  running: boolean;
  preview: string | null;
  previewKey: string;
  onExplain?: () => void;
}) {
  return (
    <div className="flex h-full min-h-[200px] flex-col">
      <div className="flex items-center gap-1 border-b border-[var(--border)] px-2">
        {(['output', 'preview'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => onTab(id)}
            className={cn(
              'min-h-11 px-3 text-sm',
              tab === id ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-soft)]',
            )}
          >
            {id === 'output' ? 'Output' : 'Preview'}
          </button>
        ))}
        {onExplain ? (
          <button type="button" onClick={onExplain} className="ml-auto min-h-11 px-3 text-sm text-[var(--accent)]">
            Explain this error
          </button>
        ) : null}
      </div>
      {tab === 'output' ? (
        <pre
          data-testid="run-output"
          className={cn(
            'min-h-0 flex-1 overflow-auto whitespace-pre-wrap px-3 py-2 font-mono text-[13px]',
            failed ? 'text-[#ef4444]' : 'text-[var(--ink)]',
          )}
        >
          {running ? output || 'Loading Python…' : output || 'Run to see output here.'}
        </pre>
      ) : preview ? (
        <iframe
          key={previewKey}
          title="Preview"
          data-testid="preview-frame"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          srcDoc={preview}
          className="min-h-0 w-full flex-1 border-0 bg-white"
        />
      ) : (
        <p className="px-3 py-2 text-sm text-[var(--ink-soft)]">Add an HTML file to preview this project.</p>
      )}
    </div>
  );
}

function ChatColumn({
  project,
  proposal,
  draft,
  sending,
  error,
  connected,
  onDraft,
  onSend,
  onAccept,
  onReject,
}: {
  project: CodeProject;
  proposal: AssistantEdit[] | null;
  draft: string;
  sending: boolean;
  error: string | null;
  connected: boolean;
  onDraft: (value: string) => void;
  onSend: () => void;
  onAccept: () => void;
  onReject: () => void;
}) {
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = logRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [project.messages.length, proposal, sending, error]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-[var(--border)] px-3 py-2">
        <p className="text-sm font-semibold text-[var(--ink)]">Cubie</p>
        <p className="text-[12px] text-[var(--ink-soft)]">
          {project.mode === 'learn'
            ? 'Hints and questions. No full solution.'
            : 'Drafts a change you can accept or reject.'}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-faint)]">
          {connected ? 'Connected tutor' : 'Practice assistant'}
        </p>
      </div>
      <div ref={logRef} role="log" aria-live="polite" data-testid="chat-log" className="min-h-0 flex-1 space-y-3 overflow-auto px-3 py-3">
        {project.messages.map((message, index) => (
          <p
            key={`${message.role}-${index}`}
            className={cn('text-sm leading-relaxed', message.role === 'user' ? 'text-[var(--ink)]' : 'text-[var(--ink-soft)]')}
          >
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-faint)]">
              {message.role === 'user' ? 'You' : 'Cubie'}
            </span>
            {message.content}
          </p>
        ))}
        {sending ? <p className="text-sm text-[var(--ink-soft)]">Thinking…</p> : null}
        {error ? <p className="text-sm text-[var(--ink)]">{error}</p> : null}
        {proposal?.map((edit) => {
          const current = project.files.find((file) => file.path === edit.path)?.content ?? '';
          const lines = diffLines(current, edit.content);
          return (
            <div key={edit.path} data-testid="proposal" className="rounded-lg border border-[var(--border)]">
              <p className="border-b border-[var(--border)] px-2 py-1 font-mono text-[12px] text-[var(--ink)]">{edit.path}</p>
              <pre className="max-h-48 overflow-auto px-2 py-1 font-mono text-[12px] leading-5">
                {lines.map((line, index) => (
                  <div
                    key={`${edit.path}-${index}`}
                    className={cn(
                      line.type === 'add' && 'bg-[var(--accent-soft)]',
                      line.type === 'remove' && 'text-[var(--ink-faint)] line-through',
                    )}
                  >
                    {line.type === 'add' ? '+ ' : line.type === 'remove' ? '- ' : '  '}
                    {line.text || ' '}
                  </div>
                ))}
              </pre>
            </div>
          );
        })}
        {proposal && proposal.length > 0 ? (
          <div className="flex gap-2">
            <Button type="button" data-testid="accept-edits" onClick={onAccept} className="min-h-11 bg-[var(--accent)] text-white hover:bg-[var(--accent)] hover:opacity-90">
              Accept
            </Button>
            <Button type="button" data-testid="reject-edits" variant="outline" onClick={onReject} className="min-h-11 border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]">
              Reject
            </Button>
          </div>
        ) : null}
      </div>
      <form
        className="flex items-end gap-2 border-t border-[var(--border)] p-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <textarea
          aria-label={project.mode === 'learn' ? 'Ask for a hint' : 'Ask Cubie to draft a change'}
          data-testid="chat-input"
          value={draft}
          rows={2}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder={project.mode === 'learn' ? 'Ask for a hint' : 'Ask Cubie to draft this step'}
          className="min-h-11 flex-1 resize-none rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--ink)] outline-none md:text-sm"
        />
        <Button
          type="submit"
          data-testid="chat-send"
          disabled={sending || !draft.trim()}
          aria-label="Send"
          className="min-h-11 min-w-11 bg-[var(--accent)] text-white hover:bg-[var(--accent)] hover:opacity-90"
        >
          <Send size={14} />
        </Button>
      </form>
    </div>
  );
}
