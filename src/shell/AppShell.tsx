import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { AnimatePresence } from 'framer-motion';
import { AppSidebar } from './AppSidebar';
import { AppTopbar } from './AppTopbar';
import { PageTransition } from './motion';
import { ShellProvider } from './ShellContext';
import { isCodeWorkspaceRoute } from '../code/route';
import { isCourseEditorRoute, isEducatorWorkspaceRoute, isStudioV2Route } from '../utils/editorWorkspace';
import { cn } from '../components/ui/utils';
import { useUserProfile } from '../context/UserProfileContext';
import { isAdminAccount } from '../utils/signInIntent';
import { billingPlanLabel, hidesUpgradeCta } from '../api/billingApi';
import { useShell } from './ShellContext';
import { resolveUserPlace } from '../utils/userLocation';

/** Mobile-only — desktop Upgrade sits on the sidebar account row. */
function MobileUpgradeFab() {
  const navigate = useNavigate();
  const { profile } = useUserProfile();
  const { billing } = useShell();
  if (!profile || isAdminAccount(profile)) return null;
  if (billing && hidesUpgradeCta(billing)) return null;

  return (
    <div className="cuib-upgrade-fab">
      <span className="text-[12.5px] font-semibold text-[var(--ink-soft)]">
        {billingPlanLabel(billing, false)}
      </span>
      <button
        type="button"
        onClick={() => navigate('/upgrade')}
        className="rounded-full bg-[var(--accent)] px-4 py-[9px] text-[12.5px] font-bold text-white transition-opacity hover:opacity-[0.88] active:scale-95"
      >
        Upgrade
      </button>
    </div>
  );
}

function RememberUserPlace() {
  const { profile } = useUserProfile();
  useEffect(() => {
    if (!profile) return;
    void resolveUserPlace();
  }, [profile]);
  return null;
}

function AppShellLayout() {
  const location = useLocation();
  const { sidebarCollapsed, setSidebarCollapsed } = useShell();
  const { profile } = useUserProfile();
  const educatorWorkspace = isEducatorWorkspaceRoute(location.pathname);
  const courseEditor = isCourseEditorRoute(location.pathname);
  const codeWorkspace = isCodeWorkspaceRoute(location.pathname);

  if (courseEditor || isStudioV2Route(location.pathname, profile)) {
    return (
      <div className="cuib-app flex h-dvh flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('cuib-app min-h-screen', codeWorkspace && 'cuib-app--code')}>
      <header className="cuib-topnav sticky top-0 z-50" data-testid="app-topbar">
        <AppTopbar />
      </header>

      <div
        className={cn(
          'cuib-shell',
          codeWorkspace && 'cuib-shell--code',
          educatorWorkspace && '!grid-cols-1',
          !educatorWorkspace && sidebarCollapsed && 'cuib-shell--sidebar-collapsed',
        )}
      >
        {!educatorWorkspace && (
          <aside className="cuib-sidebar" data-testid="app-sidebar">
            <AppSidebar pathname={location.pathname} search={location.search} />
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="cuib-edge-toggle cuib-edge-toggle--vertical"
              aria-expanded={!sidebarCollapsed}
              aria-controls="cuib-sidebar-nav"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronRight size={14} strokeWidth={2.6} />
              ) : (
                <ChevronLeft size={14} strokeWidth={2.6} />
              )}
            </button>
          </aside>
        )}
        <main className="cuib-main">
          {codeWorkspace ? (
            <Outlet />
          ) : (
            <AnimatePresence mode="wait">
              <PageTransition key={location.pathname}>
                <Outlet />
              </PageTransition>
            </AnimatePresence>
          )}
        </main>
      </div>

      {!educatorWorkspace && !codeWorkspace && <MobileUpgradeFab />}
      <RememberUserPlace />
    </div>
  );
}

export function AppShell() {
  return (
    <ShellProvider>
      <AppShellLayout />
    </ShellProvider>
  );
}
