import { describe, expect, it } from 'vitest';
import { buildPreviewDocument } from './previewHtml';

describe('preview document', () => {
  it('inlines css and js into the html file', () => {
    const html = buildPreviewDocument([
      {
        path: 'index.html',
        language: 'html',
        content: '<!DOCTYPE html><html><head><title>Hi</title></head><body><h1>Today</h1></body></html>',
      },
      { path: 'styles.css', language: 'css', content: 'h1 { color: #0a0a0a; }' },
      { path: 'todo.js', language: 'javascript', content: 'const tasks = [];' },
      { path: 'main.py', language: 'python', content: 'print("skip me")' },
    ]);
    expect(html).toContain('h1 { color: #0a0a0a; }');
    expect(html).toContain('const tasks = [];');
    expect(html).toContain('<h1>Today</h1>');
    expect(html).not.toContain('print("skip me")');
    expect(html.indexOf('<style>')).toBeLessThan(html.indexOf('</head>'));
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('</body>'));
  });

  it('does not let a script string close the preview script early', () => {
    const html = buildPreviewDocument([
      {
        path: 'index.html',
        language: 'html',
        content: '<!DOCTYPE html><html><head></head><body></body></html>',
      },
      {
        path: 'app.js',
        language: 'javascript',
        content: 'const sample = "</script><script>alert(1)</script>";',
      },
    ]);
    expect(html).not.toContain('</script><script>alert');
    expect(html).toContain('<\\/script>');
  });
});
