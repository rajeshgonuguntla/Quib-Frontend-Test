import { hasPaidSubscription, hasProAccess, type BillingStatus } from '../api/billingApi';
import { STUDENT_PLAN_PRICES, type StudentPlanId } from './studentPricing';

export type BadgeTone = 'active' | 'trial' | 'warning' | 'muted';

export type SummaryRow = { label: string; value: string };

export type BillingSummary = {
  title: string;
  badge: { text: string; tone: BadgeTone };
  rows: SummaryRow[];
  /** Something the user should act on, e.g. a failed renewal. */
  notice: string | null;
};

const PLAN_NAMES: Record<StudentPlanId, string> = {
  monthly: 'Pro Monthly',
  quarterly: 'Pro Quarterly',
  annual: 'Pro Annual',
};

const PERIODS: Record<StudentPlanId, string> = {
  monthly: 'month',
  quarterly: '3 months',
  annual: 'year',
};

function isPlan(plan: string | null | undefined): plan is StudentPlanId {
  return plan === 'monthly' || plan === 'quarterly' || plan === 'annual';
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function isFuture(iso: string | null | undefined, now: number): boolean {
  const time = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(time) && time > now;
}

function planPrice(plan: StudentPlanId, currency: string | null | undefined): string {
  const inr = currency === 'inr';
  const amount = STUDENT_PLAN_PRICES[plan][inr ? 'inr' : 'usd'];
  const formatted = inr ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`;
  return `${formatted} every ${PERIODS[plan]}${inr ? ' (GST included)' : ''}`;
}

function provider(me: BillingStatus): string {
  return me.provider === 'razorpay' ? 'Razorpay (INR)' : 'Stripe (USD)';
}

/** Everything the billing tab says about the user's plan, in display order. */
export function billingSummary(me: BillingStatus, now = Date.now()): BillingSummary {
  const rows: SummaryRow[] = [];
  let notice: string | null = null;
  const subscribed = hasPaidSubscription(me) && isPlan(me.plan);
  const sprintActive = isFuture(me.sprintAccessUntil, now);
  const complimentaryActive = isFuture(me.complimentaryUntil, now);

  let title = 'Free';
  let badge: BillingSummary['badge'] = { text: 'Free plan', tone: 'muted' };

  if (subscribed && isPlan(me.plan)) {
    title = PLAN_NAMES[me.plan];
    rows.push({ label: 'Price', value: planPrice(me.plan, me.currency) });
    rows.push({ label: 'Billed through', value: provider(me) });
    if (me.firstPaidAt) rows.push({ label: 'Member since', value: formatDate(me.firstPaidAt) });

    if (me.status === 'trialing') {
      badge = { text: 'Free trial', tone: 'trial' };
      rows.push({ label: 'Free trial ends', value: formatDate(me.currentPeriodEnd) });
      rows.push({
        label: 'First charge',
        value: me.cancelAtPeriodEnd ? 'None — cancelled' : `${planPrice(me.plan, me.currency)} on ${formatDate(me.currentPeriodEnd)}`,
      });
    } else if (me.status === 'past_due') {
      badge = { text: 'Payment due', tone: 'warning' };
      rows.push({ label: 'Payment was due', value: formatDate(me.currentPeriodEnd) });
      notice = me.provider === 'razorpay'
        ? 'Your last renewal didn’t go through. Razorpay will retry automatically — keep your payment method active to stay on Pro.'
        : 'Your last renewal didn’t go through. Update your card from Manage billing to stay on Pro.';
    } else if (me.cancelAtPeriodEnd) {
      badge = { text: `Ends ${formatDate(me.currentPeriodEnd)}`, tone: 'warning' };
      rows.push({ label: 'Pro ends', value: `${formatDate(me.currentPeriodEnd)} — won’t renew` });
    } else {
      badge = { text: 'Active', tone: 'active' };
      rows.push({ label: 'Renews', value: formatDate(me.currentPeriodEnd) });
    }

    if (me.refundRequested) {
      rows.push({ label: 'Refund', value: 'Requested — our team is reviewing it' });
    } else if (me.refundEligible && me.firstPaidAt && me.refundWindowDays) {
      const deadline = Date.parse(me.firstPaidAt) + me.refundWindowDays * 86_400_000;
      rows.push({ label: 'Refund available until', value: formatDate(new Date(deadline).toISOString()) });
    }
  } else if (sprintActive && me.proSource === 'sprint_pass') {
    title = 'Pro · Exam Sprint Pass';
    badge = { text: 'Active', tone: 'active' };
    rows.push({ label: 'Pro until', value: `${formatDate(me.sprintAccessUntil)} — one-time pass, no renewal` });
  } else if (complimentaryActive || me.proSource === 'admin_grant' || me.proSource === 'referral') {
    title = 'Pro · Complimentary';
    badge = { text: 'Active', tone: 'active' };
    rows.push({ label: 'Pro until', value: formatDate(me.complimentaryUntil) });
    rows.push({
      label: 'Source',
      value: me.proSource === 'referral' ? 'Referral reward' : 'Granted by the Cubit team',
    });
  } else if (hasProAccess(me)) {
    title = 'Pro';
    badge = { text: 'Active', tone: 'active' };
  } else if (isPlan(me.plan) && me.status === 'canceled') {
    rows.push({ label: 'Previous plan', value: `${PLAN_NAMES[me.plan]} — ended ${formatDate(me.currentPeriodEnd)}` });
  }

  // Extra access layered on top of the main plan.
  if (sprintActive && title !== 'Pro · Exam Sprint Pass') {
    rows.push({ label: 'Exam Sprint Pass', value: `Active until ${formatDate(me.sprintAccessUntil)}` });
  }
  if (complimentaryActive && title !== 'Pro · Complimentary') {
    rows.push({ label: 'Complimentary Pro', value: `Until ${formatDate(me.complimentaryUntil)}` });
  }

  rows.push({ label: 'Essay feedback credits', value: String(me.essayFeedbackCredits ?? 0) });
  rows.push({ label: 'Extra mock tests', value: String(me.mockTestCredits ?? 0) });

  if (!hasProAccess(me)) {
    rows.push({ label: 'Free course generations', value: `${me.trialCoursesUsed} of ${me.trialLimit} used` });
    if (me.monthlyTrialEligible) rows.push({ label: 'Pro Monthly', value: 'Starts with a 7-day free trial' });
  }

  return { title, badge, rows, notice };
}
