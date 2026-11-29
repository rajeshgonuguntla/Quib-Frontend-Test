import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Search, Shield, SlidersHorizontal } from 'lucide-react';
import {
  apiErrorMessage,
  fetchAdminUsers,
  proBadgeLabel,
  updateUserRole,
  type AdminUserRow,
  type UserRole,
} from '../api/adminUsersApi';
import { PageHeader } from '../shell/PageHeader';
import { useRequireAdmin } from '../hooks/useRequireAdmin';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { AdminUserAccessDialog } from './AdminUserAccessDialog';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const },
};

const ROLES: UserRole[] = ['learner', 'educator', 'admin'];
const PAGE_SIZE = 25;
const SEARCH_DEBOUNCE_MS = 300;

function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : '—';
}

export function AdminUsers() {
  useRequireAdmin();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(0);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());
  const [rowErrors, setRowErrors] = useState<Readonly<Record<string, string>>>({});
  const [manageId, setManageId] = useState<string | null>(null);

  useEffect(() => {
    const next = query.trim();
    if (next === debouncedQuery) return;
    const handle = setTimeout(() => {
      setDebouncedQuery(next);
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [query, debouncedQuery]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchAdminUsers(debouncedQuery, page, PAGE_SIZE, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setUsers(data.users);
        setTotal(data.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(apiErrorMessage(err, 'Could not load users. Please try again.'));
        setUsers([]);
        setTotal(0);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedQuery, page]);

  const runRowAction = async (rowId: string, action: () => Promise<AdminUserRow>, fallback: string) => {
    setBusyIds((prev) => new Set(prev).add(rowId));
    setRowErrors(({ [rowId]: _cleared, ...rest }) => rest);
    try {
      const updated = await action();
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setRowErrors((prev) => ({ ...prev, [rowId]: apiErrorMessage(err, fallback) }));
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(rowId);
        return next;
      });
    }
  };

  const handleRoleChange = (row: AdminUserRow, role: UserRole) => {
    if (role === row.role) return;
    void runRowAction(row.id, () => updateUserRole(row.id, role), 'Could not update role.');
  };

  const managedRow = manageId ? users.find((u) => u.id === manageId) : undefined;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const initialLoad = loading && users.length === 0 && !error;

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="User management"
        description="Assign roles and grant Pro plans, Sprint Passes and credits — admin only."
      />

      <motion.div {...fadeUp} className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email…"
          aria-label="Search users"
          className="pl-9"
        />
      </motion.div>

      <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.04 }}>
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {initialLoad ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Loading users…
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <Shield className="mx-auto mb-3 size-9 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{error}</p>
              </div>
            ) : users.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No users match that search.</p>
            ) : (
              <div
                className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}
                aria-busy={loading}
              >
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 text-left text-[0.65rem] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">User</th>
                      <th className="px-3 py-2.5 font-medium">Role</th>
                      <th className="px-3 py-2.5 font-medium">Access</th>
                      <th className="px-3 py-2.5 font-medium">Joined</th>
                      <th className="px-4 py-2.5"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((row) => (
                      <UserRow
                        key={row.id}
                        row={row}
                        busy={busyIds.has(row.id)}
                        error={rowErrors[row.id]}
                        onRoleChange={handleRoleChange}
                        onManage={() => setManageId(row.id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {!error && total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {page + 1} of {totalPages} · {total} users
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={loading || page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={loading || page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
      {managedRow && (
        <AdminUserAccessDialog
          key={managedRow.id}
          row={managedRow}
          busy={busyIds.has(managedRow.id)}
          error={rowErrors[managedRow.id]}
          onClose={() => setManageId(null)}
          onAction={(rowId, action, fallback) => void runRowAction(rowId, action, fallback)}
        />
      )}
    </div>
  );
}

function UserRow({
  row,
  busy,
  error,
  onRoleChange,
  onManage,
}: {
  row: AdminUserRow;
  busy: boolean;
  error?: string;
  onRoleChange: (row: AdminUserRow, role: UserRole) => void;
  onManage: () => void;
}) {
  const credits = [
    row.essayFeedbackCredits > 0 && `${row.essayFeedbackCredits} essay`,
    row.mockTestCredits > 0 && `${row.mockTestCredits} mock`,
  ].filter(Boolean);

  return (
    <tr className="border-t border-border/40 align-top">
      <td className="px-4 py-3">
        <p className="font-medium">{row.displayName ?? '—'}</p>
        <p className="text-xs text-muted-foreground">{row.email}</p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {error}
          </p>
        )}
      </td>
      <td className="px-3 py-3">
        <select
          value={row.role}
          disabled={busy}
          aria-label={`Role for ${row.email}`}
          onChange={(e) => onRoleChange(row, e.target.value as UserRole)}
          className="h-8 rounded-md border border-input bg-input-background px-2 text-sm capitalize outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={row.pro ? 'default' : 'outline'} className="text-[0.65rem]">
            {proBadgeLabel(row)}
          </Badge>
          {row.refundRequested && (
            <Badge variant="destructive" className="text-[0.65rem]">Refund requested</Badge>
          )}
          {row.sprintPassActive && row.proSource !== 'sprint_pass' && (
            <Badge variant="secondary" className="text-[0.65rem]">Sprint Pass</Badge>
          )}
          {credits.length > 0 && (
            <span className="text-[0.65rem] text-muted-foreground">{credits.join(' · ')} credits</span>
          )}
        </div>
      </td>
      <td className="px-3 py-3 text-xs text-muted-foreground">{formatDate(row.createdAt)}</td>
      <td className="px-4 py-3 text-right">
        <Button size="sm" variant="outline" disabled={busy} onClick={onManage}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <SlidersHorizontal className="size-3.5" />}
          Manage access
        </Button>
      </td>
    </tr>
  );
}
