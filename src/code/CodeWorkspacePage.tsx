import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { compactDiff, lineDiff } from './diff';
import { MonacoPane } from './MonacoPane';
import { runProject } from './runProject';
import { loadWorkspace, saveWorkspace } from './storage';
import { CODE_TEMPLATES, templateById } from './templates';
import { sendCubieMessage } from './cubie/cubieClient';
import type { ChatMessage, FileProposal, ProjectFile, RunResult, StoredWorkspace } from './model';
import {
  activeProject,
  appendMessage,
  assistantMessage,
  closeProject,
  editFile,
  openTemplate,
  resetActiveProject,
  resolveProposal,
  selectFile,
  selectStep,
  setMode,
  userMessage,
} from './workspaceState';
import './code-workspace.css';

type Panel = 'files' | 'editor' | 'output' | 'chat';

function proposalsWithBase(files: ProjectFile[], proposals: FileProposal[] | undefined): FileProposal[] | undefined {
  if (!proposals || proposals.length === 0) return undefined;
  return proposals.map((proposal) => ({
    ...proposal,
    baseContent: proposal.baseContent ?? files.find((file) => file.path === proposal.path)?.content ?? '',
  }));
}

function runtimeLabel(runtime: 'python' | 'web'): string {
  return runtime === 'python' ? 'Python' : 'HTML, CSS, JavaScript';
}

export function CodeWorkspacePage() {
  const [workspace, setWorkspace] = useState<StoredWorkspace>(() => loadWorkspace());
  const [saveError, setSaveError] = useState(false);
  const [panel, setPanel] = useState<Panel>('editor');
  const [filesOpen, setFilesOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [lastRun, setLastRun] = useState<RunResult | null>(null);
  const [runId, setRunId] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);

  useEffect(() => {
    setSaveError(!saveWorkspace(workspace));
  }, [workspace]);

  const project = activeProject(workspace);
  const template = templateById(project?.templateId);
  const activeFile = project?.files.find((file) => file.path === project.activePath) ?? project?.files[0];
  const step = template?.steps[project?.stepIndex ?? 0];

  async function send(text: string) {
    const message = text.trim();
    if (!message || !project || sending) return;
    const snapshot = project;
    const snapshotTemplate = template;
    setDraft('');
    setSending(true);
    setPanel('chat');
    setWorkspace((current) => appendMessage(current, userMessage(message)));
    try {
      const reply = await sendCubieMessage({
        mode: snapshot.mode,
        message,
        template: snapshotTemplate,
        stepIndex: snapshot.stepIndex,
        activePath: snapshot.activePath,
        files: snapshot.files,
        lastRun,
        history: snapshot.messages.slice(-12).map((item) => ({ role: item.role, content: item.content })),
      });
      setWorkspace((current) => appendMessage(
        current,
        assistantMessage(
          reply.reply,
          snapshot.mode === 'build' ? proposalsWithBase(snapshot.files, reply.proposals) : undefined,
        ),
      ));
    } finally {
      setSending(false);
    }
  }

  async function run() {
    if (!project || running) return;
    setRunning(true);
    setStatus(project.runtime === 'python' ? 'Loading Python…' : 'Updating preview…');
    setPanel('output');
    try {
      const result = await runProject(project, setStatus);
      setLastRun(result);
      setRunId((id) => id + 1);
    } finally {
      setRunning(false);
      setStatus('');
    }
  }

  function askAboutStep() {
    if (!project || !step) return;
    const text = project.mode === 'build'
      ? `Build this step: ${step.title}`
      : `I'm on this step: ${step.title}. Give me a hint.`;
    void send(text);
  }

  return (
    <div
      className={[
        'code-workspace',
        project ? '' : 'is-gallery',
        filesOpen ? 'is-files-open' : '',
        chatOpen ? 'is-chat-open' : '',
      ].filter(Boolean).join(' ')}
      data-panel={panel}
      data-testid="code-workspace"
    >
      <header className="code-toolbar">
        <div>
          <p className="code-kicker">Build</p>
          <h1 className="code-title">{project?.name ?? 'Build with Cubie'}</h1>
        </div>
        <div className="code-toolbar-spacer" />
        <div className="code-toolbar-actions">
          {project && (
            <button type="button" className="code-btn code-btn-ghost" onClick={() => { setWorkspace(closeProject); setResetArmed(false); }}>
              Projects
            </button>
          )}
          {project && template && (
            resetArmed ? (
              <>
                <span className="code-muted">Reset this project?</span>
                <button
                  type="button"
                  className="code-btn"
                  onClick={() => {
                    setWorkspace((current) => resetActiveProject(current, template));
                    setLastRun(null);
                    setResetArmed(false);
                  }}
                >
                  Reset files
                </button>
                <button type="button" className="code-btn code-btn-ghost" onClick={() => setResetArmed(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="code-btn code-btn-ghost" onClick={() => setResetArmed(true)}>
                Reset
              </button>
            )
          )}
          {project && (
            <button type="button" className="code-btn code-btn-primary" data-testid="code-run" onClick={() => void run()} disabled={running}>
              {running ? 'Running…' : 'Run'}
            </button>
          )}
        </div>
      </header>

      {saveError && (
        <p className="code-banner" role="status">Could not save this project in the browser. Your edits are still on screen.</p>
      )}

      {!project && (
        <section className="code-gallery" aria-label="Project templates">
          <p>Learn to build with AI. Pick a project, run it in the browser, and ask Cubie for a hint or a change you can accept.</p>
          <ul className="code-gallery-list">
            {CODE_TEMPLATES.map((item) => {
              const saved = workspace.projects.some((entry) => entry.templateId === item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="code-template"
                    data-testid="code-template"
                    onClick={() => {
                      setWorkspace((current) => openTemplate(current, item));
                      setLastRun(null);
                      setStatus('');
                    }}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.summary}</span>
                    <span className="code-file-meta">{runtimeLabel(item.runtime)} · {saved ? 'Continue' : 'Start'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {project && template && activeFile && (
        <>
          <nav className="code-switcher" aria-label="Workspace panels">
            {([
              ['files', 'Files'],
              ['editor', 'Editor'],
              ['output', 'Output'],
              ['chat', 'Cubie'],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)}>
                {label}
              </button>
            ))}
          </nav>
          <div className="code-body">
            <aside className="code-files" aria-label="Files and steps">
              <div className="code-scroll">
                <p className="code-section-label">Files</p>
                {project.files.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    className="code-file"
                    aria-current={file.path === activeFile.path}
                    onClick={() => { setWorkspace((current) => selectFile(current, file.path)); setPanel('editor'); }}
                  >
                    {file.path}
                  </button>
                ))}
                <p className="code-section-label">Steps</p>
                {template.steps.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className="code-step"
                    aria-current={index === project.stepIndex ? 'step' : undefined}
                    onClick={() => setWorkspace((current) => selectStep(current, index))}
                  >
                    <strong>{index + 1}. {item.title}</strong>
                    {index === project.stepIndex && <p>{item.body}</p>}
                  </button>
                ))}
                <button type="button" className="code-btn" onClick={askAboutStep} disabled={sending}>
                  Ask Cubie about this step
                </button>
              </div>
            </aside>

            <section className="code-center" aria-label="Editor">
              <button
                type="button"
                className="cuib-edge-toggle cuib-edge-toggle--vertical code-edge-toggle code-toggle-files"
                aria-expanded={filesOpen}
                aria-label={filesOpen ? 'Hide files' : 'Show files'}
                onClick={() => setFilesOpen((open) => !open)}
              >
                {filesOpen ? <ChevronLeft size={14} strokeWidth={2.2} /> : <ChevronRight size={14} strokeWidth={2.2} />}
              </button>
              <button
                type="button"
                className="cuib-edge-toggle cuib-edge-toggle--vertical code-edge-toggle code-toggle-chat"
                aria-expanded={chatOpen}
                aria-label={chatOpen ? 'Hide Cubie' : 'Show Cubie'}
                onClick={() => setChatOpen((open) => !open)}
              >
                {chatOpen ? <ChevronRight size={14} strokeWidth={2.2} /> : <ChevronLeft size={14} strokeWidth={2.2} />}
              </button>
              <div className="code-editor">
                <MonacoPane
                  path={activeFile.path}
                  language={activeFile.language}
                  value={activeFile.content}
                  onChange={(value) => {
                    if (value !== activeFile.content) {
                      setWorkspace((current) => editFile(current, activeFile.path, value));
                    }
                  }}
                />
              </div>
              <OutputPane projectRuntime={project.runtime} status={status} result={lastRun} runId={runId} />
            </section>

            <CubiePanel
              mode={project.mode}
              messages={project.messages}
              files={project.files}
              draft={draft}
              sending={sending}
              onMode={(mode) => setWorkspace((current) => setMode(current, mode))}
              onDraft={setDraft}
              onSend={() => void send(draft)}
              onResolve={(messageId, decision) => setWorkspace((current) => resolveProposal(current, messageId, decision))}
            />
          </div>
        </>
      )}
    </div>
  );
}

function OutputPane({
  projectRuntime,
  status,
  result,
  runId,
}: {
  projectRuntime: 'python' | 'web';
  status: string;
  result: RunResult | null;
  runId: number;
}) {
  return (
    <section className="code-output" data-testid="code-output" aria-label="Output">
      <div className="code-output-bar">
        <span>{projectRuntime === 'python' ? 'Python output' : 'Preview'}</span>
        {status && <span role="status">{status}</span>}
      </div>
      {result?.previewHtml && (
        <iframe
          title="Preview"
          sandbox="allow-scripts allow-forms"
          referrerPolicy="no-referrer"
          key={runId}
          srcDoc={result.previewHtml}
          data-testid="code-preview"
        />
      )}
      {result?.stdout && !result.previewHtml && <pre data-testid="code-stdout">{result.stdout}</pre>}
      {result?.stderr && <pre className="code-stderr" data-testid="code-stderr">{result.stderr}</pre>}
      {!result && !status && (
        <p className="code-muted" style={{ padding: '0 12px 12px' }}>
          {projectRuntime === 'python'
            ? 'Run prints here. An infinite loop can freeze this tab. input() asks you for a line.'
            : 'Run opens a preview of this page in a sandbox.'}
        </p>
      )}
    </section>
  );
}

function CubiePanel({
  mode,
  messages,
  files,
  draft,
  sending,
  onMode,
  onDraft,
  onSend,
  onResolve,
}: {
  mode: 'learn' | 'build';
  messages: ChatMessage[];
  files: { path: string; content: string }[];
  draft: string;
  sending: boolean;
  onMode: (mode: 'learn' | 'build') => void;
  onDraft: (value: string) => void;
  onSend: () => void;
  onResolve: (messageId: string, decision: 'accepted' | 'rejected') => void;
}) {
  return (
    <aside className="code-chat" data-testid="code-chat" aria-label="Cubie">
      <div className="code-chat-head">
        <div>
          <p className="code-kicker">Cubie</p>
          <p className="code-muted">{mode === 'learn' ? 'Hints only. No full solution.' : 'Proposes a diff you accept or reject.'}</p>
        </div>
        <div className="code-mode" role="group" aria-label="Cubie mode">
          <button type="button" aria-pressed={mode === 'learn'} onClick={() => onMode('learn')}>Learn</button>
          <button type="button" aria-pressed={mode === 'build'} onClick={() => onMode('build')}>Build</button>
        </div>
      </div>
      <div className="code-messages">
        {messages.length === 0 && (
          <p className="code-muted">Ask about the step you are on, or press Ask Cubie about this step.</p>
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={message.role === 'user' ? 'code-message code-message-user' : 'code-message code-message-assistant'}
            data-testid={message.role === 'assistant' ? 'code-message-assistant' : 'code-message-user'}
          >
            {message.content}
            {message.proposals && message.proposals.length > 0 && (
              <ProposalList message={message} files={files} onResolve={onResolve} />
            )}
          </article>
        ))}
        {sending && <p className="code-muted" role="status">Cubie is thinking</p>}
      </div>
      <form
        className="code-composer"
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <textarea
          aria-label="Message Cubie"
          value={draft}
          placeholder={mode === 'learn' ? 'Ask for a hint' : 'Ask Cubie to build this step'}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
        />
        <button type="submit" className="code-btn code-btn-primary" disabled={sending || draft.trim().length === 0}>
          Send
        </button>
      </form>
    </aside>
  );
}

function ProposalList({
  message,
  files,
  onResolve,
}: {
  message: ChatMessage;
  files: { path: string; content: string }[];
  onResolve: (messageId: string, decision: 'accepted' | 'rejected') => void;
}) {
  return (
    <div data-testid="code-proposal">
      {message.proposals?.map((proposal) => {
        const before = proposal.baseContent ?? files.find((file) => file.path === proposal.path)?.content ?? '';
        const lines = compactDiff(lineDiff(before, proposal.nextContent));
        return (
          <div key={proposal.path}>
            <p className="code-diff-path">{proposal.path}</p>
            <pre className="code-diff">
              {lines.length === 0 && <div>No text changes.</div>}
              {lines.map((line, index) => (
                <div key={`${proposal.path}-${index}`} className={line.kind === 'same' ? undefined : `code-diff-${line.kind}`}>
                  {line.kind === 'add' ? '+ ' : line.kind === 'remove' ? '- ' : '  '}
                  {line.text}
                </div>
              ))}
            </pre>
          </div>
        );
      })}
      {message.proposalState === 'pending' && (
        <div className="code-proposal-actions">
          <button type="button" className="code-btn code-btn-primary" onClick={() => onResolve(message.id, 'accepted')}>
            Accept
          </button>
          <button type="button" className="code-btn" onClick={() => onResolve(message.id, 'rejected')}>
            Reject
          </button>
        </div>
      )}
      {message.proposalState === 'accepted' && <p className="code-muted">Accepted. The file is updated.</p>}
      {message.proposalState === 'rejected' && <p className="code-muted">Rejected. Your files stayed as they were.</p>}
    </div>
  );
}
