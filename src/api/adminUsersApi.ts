import axios from 'axios';

export type UserRole = 'learner' | 'educator' | 'admin';

export type ProSource = 'admin' | 'subscription' | 'admin_grant' | 'complimentary' | 'sprint_pass';

export type ProPlan = 'monthly' | 'quarterly' | 'annual';

export type CreditType = 'essay_feedback' | 'mock_test';

/** Mirrors the backend's per-tier default grant length. */
export const PRO_PLANS: readonly { plan: ProPlan; label: string; days: number }[] = [
  { plan: 'monthly', label: 'Monthly', days: 30 },
  { plan: 'quarterly', label: 'Quarterly', days: 90 },
  { plan: 'annual', label: 'Annual', days: 365 },
];

export const SPRINT_PASS_DAYS = 90;

export const CREDIT_TYPES: readonly { type: CreditType; label: string }[] = [
  { type: 'essay_feedback', label: 'Essay feedback credits' },
  { type: 'mock_test', label: 'Mock test credits' },
];

export interface AdminUserRow {
  id: string;
  email: string;
  displayName: string | null;
  role: UserRole;
  createdAt: string | null;
  lastLoginAt: string | null;
  pro: boolean;
  proSource: ProSource | null;
  plan: string | null;
  subscriptionStatus: string | null;
  complimentaryUntil: string | null;
  adminProUntil: string | null;
  adminProPlan: ProPlan | null;
  adminGrantActive: boolean;
  sprintAccessUntil: string | null;
  sprintPassActive: boolean;
  paidSprintPassActive: boolean;
  essayFeedbackCredits: number;
  mockTestCredits: number;
  refundRequested: boolean;
}

export interface AdminUserList {
  users: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
}

export async function fetchAdminUsers(
  query: string,
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<AdminUserList> {
  const { data } = await axios.get<AdminUserList>('/api/admin/users', {
    params: { query: query || undefined, page, pageSize },
    signal,
  });
  return data;
}

export async function updateUserRole(userId: string, role: UserRole): Promise<AdminUserRow> {
  const { data } = await axios.patch<AdminUserRow>(`/api/admin/users/${userId}/role`, { role });
  return data;
}

export async function grantUserPro(userId: string, plan: ProPlan, days?: number): Promise<AdminUserRow> {
  const { data } = await axios.put<AdminUserRow>(`/api/admin/users/${userId}/pro-grant`, { plan, days });
  return data;
}

export async function revokeUserPro(userId: string): Promise<AdminUserRow> {
  const { data } = await axios.delete<AdminUserRow>(`/api/admin/users/${userId}/pro-grant`);
  return data;
}

export async function grantSprintPass(userId: string): Promise<AdminUserRow> {
  const { data } = await axios.post<AdminUserRow>(`/api/admin/users/${userId}/sprint-pass`);
  return data;
}

export async function revokeSprintPass(userId: string): Promise<AdminUserRow> {
  const { data } = await axios.delete<AdminUserRow>(`/api/admin/users/${userId}/sprint-pass`);
  return data;
}

export async function adjustUserCredits(userId: string, type: CreditType, delta: number): Promise<AdminUserRow> {
  const { data } = await axios.post<AdminUserRow>(`/api/admin/users/${userId}/credits`, { type, delta });
  return data;
}

/**
 * Admins can grant Pro to anyone but other admins, and can only revoke what an admin granted —
 * paid, Sprint Pass and referral access belong to billing.
 */
export interface ProControls {
  canGrant: boolean;
  canRevoke: boolean;
  note: string | null;
}

export function proControlsFor(row: AdminUserRow): ProControls {
  if (row.role === 'admin') {
    return { canGrant: false, canRevoke: false, note: 'Admins get Pro automatically.' };
  }
  const notes: Partial<Record<ProSource, string>> = {
    subscription: 'Pro through a paid subscription.',
    complimentary: 'Pro through referral months.',
    sprint_pass: 'Pro through a Sprint Pass.',
  };
  const note = row.adminGrantActive ? null : (row.proSource && notes[row.proSource]) || null;
  return { canGrant: true, canRevoke: row.adminGrantActive, note };
}

export interface SprintControls {
  canRemove: boolean;
  note: string | null;
}

export function sprintControlsFor(row: AdminUserRow): SprintControls {
  if (!row.sprintPassActive) return { canRemove: false, note: null };
  if (row.paidSprintPassActive) {
    return { canRemove: false, note: 'Paid pass — refund it through Stripe to remove it.' };
  }
  return { canRemove: true, note: null };
}

export function creditBalance(row: AdminUserRow, type: CreditType): number {
  return type === 'essay_feedback' ? row.essayFeedbackCredits : row.mockTestCredits;
}

export function proBadgeLabel(row: AdminUserRow): string {
  if (!row.pro) return 'Free';
  switch (row.proSource) {
    case 'admin':
      return 'Admin';
    case 'subscription':
      return `Pro · ${row.plan ?? 'subscription'}`;
    case 'admin_grant':
      return `Pro · ${row.adminProPlan ?? 'admin'} (granted)`;
    case 'sprint_pass':
      return 'Pro · Sprint Pass';
    default:
      return 'Pro · Referral';
  }
}

export function apiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(err)) {
    if (err.response?.status === 403) return 'Admin access required.';
    const message = err.response?.data?.message;
    if (message) return message;
  }
  return fallback;
}
