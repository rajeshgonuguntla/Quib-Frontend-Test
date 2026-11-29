import { describe, expect, it } from 'vitest';
import type { BillingStatus } from '../api/billingApi';
import { billingSummary } from './billingSummary';

const DAY = 86_400_000;
const now = Date.parse('2026-12-01T00:00:00Z');
const at = (days: number) => new Date(now + days * DAY).toISOString();
const free: BillingStatus = { hasUnlimited: true, trialCoursesUsed: 1, trialLimit: 3, pro: false };
const value = (summary: ReturnType<typeof billingSummary>, label: string) =>
  summary.rows.find((r) => r.label === label)?.value;

describe('billingSummary', () => {
  it('describes a free account, its course credits and the trial on offer', () => {
    const s = billingSummary({ ...free, monthlyTrialEligible: true }, now);
    expect(s.title).toBe('Free');
    expect(s.badge.tone).toBe('muted');
    expect(value(s, 'Free course generations')).toBe('1 of 3 used');
    expect(value(s, 'Pro Monthly')).toMatch(/7-day free trial/);
  });

  it('shows price, provider, renewal and refund deadline for an active Razorpay plan', () => {
    const s = billingSummary({
      ...free, pro: true, proSource: 'subscription', provider: 'razorpay', currency: 'inr', plan: 'monthly',
      status: 'active', currentPeriodEnd: at(20), firstPaidAt: at(-3), refundEligible: true, refundWindowDays: 7,
    }, now);
    expect(s.title).toBe('Pro Monthly');
    expect(s.badge).toEqual({ text: 'Active', tone: 'active' });
    expect(value(s, 'Price')).toBe('₹999 every month (GST included)');
    expect(value(s, 'Billed through')).toBe('Razorpay (INR)');
    expect(value(s, 'Renews')).toBeTruthy();
    expect(value(s, 'Refund available until')).toBeTruthy();
    expect(value(s, 'Free course generations')).toBeUndefined();
  });

  it('explains the free trial and when the first charge happens', () => {
    const s = billingSummary({
      ...free, pro: true, proSource: 'subscription', provider: 'stripe', currency: 'usd', plan: 'monthly',
      status: 'trialing', currentPeriodEnd: at(7),
    }, now);
    expect(s.badge.text).toBe('Free trial');
    expect(value(s, 'First charge')).toMatch(/^\$11\.99 every month on /);
  });

  it('flags a cancelled plan and a failed renewal', () => {
    const base = { ...free, pro: true, proSource: 'subscription' as const, plan: 'annual', currency: 'usd', currentPeriodEnd: at(30) };
    expect(billingSummary({ ...base, status: 'active', cancelAtPeriodEnd: true }, now).badge.tone).toBe('warning');
    const failed = billingSummary({ ...base, status: 'past_due', provider: 'stripe' }, now);
    expect(failed.badge.text).toBe('Payment due');
    expect(failed.notice).toMatch(/Manage billing/);
  });

  it('names Sprint Pass and complimentary Pro instead of calling them "None"', () => {
    expect(billingSummary({ ...free, pro: true, proSource: 'sprint_pass', sprintAccessUntil: at(60) }, now).title)
      .toBe('Pro · Exam Sprint Pass');
    const gift = billingSummary({ ...free, pro: true, proSource: 'admin_grant', complimentaryUntil: at(200) }, now);
    expect(gift.title).toBe('Pro · Complimentary');
    expect(value(gift, 'Source')).toBe('Granted by the Cubit team');
    expect(value(billingSummary({ ...free, pro: true, proSource: 'referral', complimentaryUntil: at(10) }, now), 'Source'))
      .toBe('Referral reward');
  });

  it('lists a Sprint Pass alongside a paid plan, and always shows credit balances', () => {
    const s = billingSummary({
      ...free, pro: true, proSource: 'subscription', plan: 'monthly', status: 'active', currency: 'usd',
      currentPeriodEnd: at(10), sprintAccessUntil: at(40), essayFeedbackCredits: 10,
    }, now);
    expect(value(s, 'Exam Sprint Pass')).toMatch(/^Active until /);
    expect(value(s, 'Essay feedback credits')).toBe('10');
    expect(value(s, 'Extra mock tests')).toBe('0');
  });

  it('records the previous plan once a subscription has ended', () => {
    const s = billingSummary({ ...free, plan: 'quarterly', status: 'canceled', currentPeriodEnd: at(-5) }, now);
    expect(s.title).toBe('Free');
    expect(value(s, 'Previous plan')).toMatch(/^Pro Quarterly — ended /);
  });
});
