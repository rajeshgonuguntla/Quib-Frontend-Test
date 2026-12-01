import type { ProjectFile } from './model';

function safeStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function safeScript(js: string): string {
  return js.replace(/<\/script/gi, '<\\/script');
}

function injectAssets(html: string, css: string, js: string): string {
  const style = css.trim() ? `<style>\n${safeStyle(css)}\n</style>` : '';
  const script = js.trim() ? `<script>\n${safeScript(js)}\n</script>` : '';
  let next = html;
  if (style) {
    if (/<\/head>/i.test(next)) next = next.replace(/<\/head>/i, `${style}\n</head>`);
    else next = `${style}\n${next}`;
  }
  if (script) {
    if (/<\/body>/i.test(next)) next = next.replace(/<\/body>/i, `${script}\n</body>`);
    else next = `${next}\n${script}`;
  }
  return next;
}

/** Inline HTML, CSS, and JS into one document for a sandboxed iframe. Python files are ignored. */
export function buildPreviewDocument(files: ProjectFile[]): string {
  const htmlFile = files.find((file) => file.language === 'html');
  const css = files.filter((file) => file.language === 'css').map((file) => file.content).join('\n');
  const js = files.filter((file) => file.language === 'javascript').map((file) => file.content).join('\n');
  const html = htmlFile?.content?.trim()
    ? htmlFile.content
    : '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Preview</title></head><body><p>Add an HTML file to preview this project.</p></body></html>';
  return injectAssets(html, css, js);
}
