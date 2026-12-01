export type PreviewFile = { path: string; content: string };

function safeStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function safeScript(js: string): string {
  return js.replace(/<\/script/gi, '<\\/script');
}

/** Combine HTML, CSS, and JS into one document for a sandboxed iframe. */
export function buildPreviewDocument(files: PreviewFile[]): string | null {
  const htmlFile = files.find((file) => file.path.endsWith('.html'));
  if (!htmlFile) return null;
  const css = files.filter((file) => file.path.endsWith('.css')).map((file) => file.content).join('\n');
  const js = files.filter((file) => file.path.endsWith('.js')).map((file) => file.content).join('\n');
  let html = htmlFile.content.trim()
    ? htmlFile.content
    : '<!DOCTYPE html><html><head><title>Preview</title></head><body><p>This HTML file is empty.</p></body></html>';
  const styleTag = `<style>\n${safeStyle(css)}\n</style>`;
  const scriptTag = `<script>\n${safeScript(js)}\n</script>`;
  if (html.includes('</head>')) {
    html = html.replace('</head>', `${styleTag}\n</head>`);
  } else {
    html = `${styleTag}\n${html}`;
  }
  if (html.includes('</body>')) {
    html = html.replace('</body>', `${scriptTag}\n</body>`);
  } else {
    html = `${html}\n${scriptTag}`;
  }
  return html;
}
