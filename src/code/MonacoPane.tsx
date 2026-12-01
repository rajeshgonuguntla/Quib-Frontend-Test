import Editor from '@monaco-editor/react';
import { useTheme } from '../components/ThemeContext';
import { monacoLanguage, type CodeLanguage } from './model';
import './monacoEnvironment';

type MonacoPaneProps = {
  path: string;
  language: CodeLanguage;
  value: string;
  onChange: (value: string) => void;
};

export function MonacoPane({ path, language, value, onChange }: MonacoPaneProps) {
  const { isDark } = useTheme();
  return (
    <Editor
      path={path}
      language={monacoLanguage(language)}
      value={value}
      theme={isDark ? 'vs-dark' : 'light'}
      onChange={(next) => onChange(next ?? '')}
      loading={(
        <div className="code-editor-loading" aria-busy="true">
          <p>Loading editor</p>
          <div className="code-editor-loading-track" aria-hidden>
            <span />
          </div>
        </div>
      )}
      options={{
        fontSize: 13,
        fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        padding: { top: 12 },
        automaticLayout: true,
        tabSize: language === 'python' ? 4 : 2,
      }}
    />
  );
}
