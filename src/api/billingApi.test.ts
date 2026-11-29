import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  billingErrorMessage,
  billingPlanLabel,
  hasActiveComplimentary,
  hasPaidSubscription,
  hasProAccess,
  hidesUpgradeCta,
  proBadgeDetail,
  type BillingStatus,
} from './billingApi';

const base: BillingStatus = {
  hasUnlimited: false,
  trialCoursesUsed: 0,
  trialLimit: 3,
};

describe('billingPlanLabel', () => {
  it('labels admin without calling paid status', () => {
    expect(billingPlanLabel(base, true)).toBe('Admin');
  });

  it('labels trial as Free plan', () => {
    expect(billingPlanLabel({ ...base, hasUnlimited: true, trialCoursesUsed: 1 }, false)).toBe('Free plan');
  });

  it('labels paid annual', () => {
    expect(billingPlanLabel({ ...base, status: 'active', plan: 'annual' }, false)).toBe('Pro annual');
  });

  it('hides upgrade for past_due after first payment', () => {
    const me = { ...base, status: 'past_due', plan: 'monthly' };
    expect(hasPaidSubscription(me)).toBe(true);
    expect(hidesUpgradeCta(me)).toBe(true);
  });

  it('hides upgrade while complimentary is in the future', () => {
    const me = { ...base, complimentaryUntil: new Date(Date.now() + 86_400_000).toISOString() };
    expect(hasActiveComplimentary(me)).toBe(true);
    expect(hidesUpgradeCta(me)).toBe(true);
    expect(billingPlanLabel(me, false)).toBe('Pro');
  });
});

describe('billingErrorMessage', () => {
  const headers = new AxiosHeaders();
  const axiosError = (data: unknown) =>
    new AxiosError('Request failed with status code 400', '400', { headers }, null, {
      status: 400, statusText: '', headers, config: { headers }, data,
    });

  it('shows the server reason instead of the generic axios message', () => {
    expect(billingErrorMessage(axiosError({ message: 'Your Sprint Pass is already active.' }), 'fallback'))
      .toBe('Your Sprint Pass is already active.');
  });

  it('falls back when the server gave no reason', () => {
    expect(billingErrorMessage(axiosError({}), 'Checkout is unavailable.')).toBe('Checkout is unavailable.');
  });
});

describe('Pro status', () => {
  const day = 86_400_000;
  const inDays = (n: number) => new Date(Date.now() + n * day).toISOString();

  it('trusts the server flag over the client-side fallback', () => {
    expect(hasProAccess({ ...base, pro: true })).toBe(true);
    expect(hasProAccess({ ...base, pro: false, status: 'active' })).toBe(false);
  });

  it('counts a Sprint Pass as Pro and labels it, so its holders are not asked to upgrade', () => {
    const sprint = { ...base, sprintAccessUntil: inDays(30) };
    expect(hasProAccess(sprint)).toBe(true);
    expect(hidesUpgradeCta(sprint)).toBe(true);
    expect(billingPlanLabel(sprint, false)).toBe('Pro · Sprint Pass');
    expect(proBadgeDetail(sprint)).toMatch(/^Until /);
  });

  it('free course credits are not Pro', () => {
    expect(hasProAccess({ ...base, hasUnlimited: true, pro: false })).toBe(false);
  });

  it('explains a trial or a cancelled plan, and stays quiet otherwise', () => {
    expect(proBadgeDetail({ ...base, pro: true, status: 'trialing', currentPeriodEnd: inDays(5) })).toMatch(/^Free trial · ends /);
    expect(proBadgeDetail({ ...base, pro: true, status: 'active', cancelAtPeriodEnd: true, currentPeriodEnd: inDays(9) }))
      .toMatch(/^Ends /);
    expect(proBadgeDetail({ ...base, pro: true, status: 'active', plan: 'annual' })).toBeNull();
  });
});
