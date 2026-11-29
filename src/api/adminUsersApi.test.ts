import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  apiErrorMessage,
  creditBalance,
  proBadgeLabel,
  proControlsFor,
  sprintControlsFor,
  type AdminUserRow,
} from './adminUsersApi';

const base: AdminUserRow = {
  id: 'u1',
  email: 'learner@example.com',
  displayName: 'Learner',
  role: 'learner',
  createdAt: null,
  lastLoginAt: null,
  pro: false,
  proSource: null,
  plan: null,
  subscriptionStatus: null,
  complimentaryUntil: null,
  adminProUntil: null,
  adminProPlan: null,
  adminGrantActive: false,
  sprintAccessUntil: null,
  sprintPassActive: false,
  paidSprintPassActive: false,
  essayFeedbackCredits: 0,
  mockTestCredits: 0,
  refundRequested: false,
};

function axiosError(status: number, data: unknown): AxiosError {
  const headers = new AxiosHeaders();
  return new AxiosError('failed', String(status), { headers }, null, {
    status,
    statusText: '',
    headers,
    config: { headers },
    data,
  });
}

describe('proControlsFor', () => {
  it('lets admins grant to free users but not revoke', () => {
    expect(proControlsFor(base)).toEqual({ canGrant: true, canRevoke: false, note: null });
  });

  it('allows revoking only an active admin grant', () => {
    const granted = { ...base, pro: true, proSource: 'admin_grant' as const, adminGrantActive: true };
    expect(proControlsFor(granted)).toEqual({ canGrant: true, canRevoke: true, note: null });
  });

  it('allows revoking an admin grant that overlaps a paid subscription', () => {
    expect(proControlsFor({ ...base, pro: true, proSource: 'subscription', adminGrantActive: true }).canRevoke)
      .toBe(true);
  });

  it.each(['subscription', 'sprint_pass', 'complimentary'] as const)(
    'explains %s access and never offers to revoke it',
    (proSource) => {
      const controls = proControlsFor({ ...base, pro: true, proSource });
      expect(controls.canRevoke).toBe(false);
      expect(controls.canGrant).toBe(true);
      expect(controls.note).toBeTruthy();
    },
  );

  it('offers nothing for admins', () => {
    expect(proControlsFor({ ...base, role: 'admin', pro: true, proSource: 'admin' }))
      .toMatchObject({ canGrant: false, canRevoke: false });
  });
});

describe('sprintControlsFor', () => {
  it('has nothing to remove without an active pass', () => {
    expect(sprintControlsFor(base)).toEqual({ canRemove: false, note: null });
  });

  it('allows removing an admin-granted pass', () => {
    expect(sprintControlsFor({ ...base, sprintPassActive: true })).toEqual({ canRemove: true, note: null });
  });

  it('refuses to remove a paid pass and says why', () => {
    const controls = sprintControlsFor({ ...base, sprintPassActive: true, paidSprintPassActive: true });
    expect(controls.canRemove).toBe(false);
    expect(controls.note).toMatch(/refund/i);
  });
});

describe('creditBalance', () => {
  it('reads the balance for each credit type', () => {
    const row = { ...base, essayFeedbackCredits: 4, mockTestCredits: 2 };
    expect(creditBalance(row, 'essay_feedback')).toBe(4);
    expect(creditBalance(row, 'mock_test')).toBe(2);
  });
});

describe('proBadgeLabel', () => {
  it('labels each Pro source', () => {
    expect(proBadgeLabel(base)).toBe('Free');
    expect(proBadgeLabel({ ...base, pro: true, proSource: 'subscription', plan: 'annual' })).toBe('Pro · annual');
    expect(proBadgeLabel({ ...base, pro: true, proSource: 'admin_grant', adminProPlan: 'quarterly' }))
      .toBe('Pro · quarterly (granted)');
    expect(proBadgeLabel({ ...base, pro: true, proSource: 'complimentary' })).toBe('Pro · Referral');
  });
});

describe('apiErrorMessage', () => {
  it('maps 403 to the admin-required message', () => {
    expect(apiErrorMessage(axiosError(403, { message: 'Admin access required' }), 'x')).toBe('Admin access required.');
  });

  it('surfaces the server message for other failures', () => {
    expect(apiErrorMessage(axiosError(400, { message: 'User not found' }), 'x')).toBe('User not found');
  });

  it('falls back when there is no server message', () => {
    expect(apiErrorMessage(new Error('network'), 'Could not load users.')).toBe('Could not load users.');
  });
});
