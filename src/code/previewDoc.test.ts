import { describe, expect, it } from 'vitest';
import { buildPreviewDocument } from './previewDoc';

describe('buildPreviewDocument', () => {
  it('injects css and js into the html file', () => {
    const doc = buildPreviewDocument([
      { path: 'index.html', content: '<html><head><title>Hi</title></head><body><h1>Your name</h1></body></html>' },
      { path: 'styles.css', content: 'h1 { color: black; }' },
      { path: 'script.js', content: 'console.log(1)' },
      { path: 'game.py', content: 'print(1)' },
    ]);
    expect(doc).toContain('Your name');
    expect(doc).toContain('h1 { color: black; }');
    expect(doc).toContain('console.log(1)');
    expect(doc).not.toContain('print(1)');
  });

  it('keeps a closing script tag in student code from ending the injected script', () => {
    const doc = buildPreviewDocument([
      { path: 'index.html', content: '<html><head></head><body></body></html>' },
      { path: 'script.js', content: 'const example = "</script>";' },
    ]);
    expect(doc).toContain('<\\/script>');
    expect(doc?.match(/<\/script>/gi)).toHaveLength(1);
  });

  it('returns null when the project has no html file', () => {
    expect(buildPreviewDocument([{ path: 'game.py', content: 'print(1)' }])).toBeNull();
  });
});
