import { describe, expect, it } from 'vitest';
import { applyProposals, isSafeProjectPath, languageFromPath } from './model';

describe('project files', () => {
  it('maps extensions to languages', () => {
    expect(languageFromPath('main.py')).toBe('python');
    expect(languageFromPath('styles.css')).toBe('css');
    expect(languageFromPath('app.js')).toBe('javascript');
    expect(languageFromPath('index.html')).toBe('html');
  });

  it('rejects paths that could leave the project', () => {
    expect(isSafeProjectPath('../secret')).toBe(false);
    expect(isSafeProjectPath('/etc/passwd')).toBe(false);
    expect(isSafeProjectPath('src/app.js')).toBe(true);
  });

  it('applies a proposal onto the matching file and ignores unsafe paths', () => {
    const files = applyProposals(
      [{ path: 'main.py', language: 'python', content: 'print(1)\n' }],
      [
        { path: 'main.py', nextContent: 'print(2)\n' },
        { path: '../nope.py', nextContent: 'print("no")\n' },
        { path: 'extra.js', nextContent: 'console.log(1)\n' },
      ],
    );
    expect(files).toEqual([
      { path: 'main.py', language: 'python', content: 'print(2)\n' },
      { path: 'extra.js', language: 'javascript', content: 'console.log(1)\n' },
    ]);
  });
});
