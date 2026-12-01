export function isCodeWorkspaceRoute(pathname: string): boolean {
  return pathname === '/code' || pathname.startsWith('/code/');
}
