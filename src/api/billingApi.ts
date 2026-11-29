import axios from 'axios';

export const TRIAL_EXHAUSTED = 'TRIAL_EXHAUSTED';

export type BillingPlan = 'annual' | 'monthly' | 'quarterly';
export type OneTimeProduct = 'sprint_pass' | 'essay_pack' | 'mock_test';

export type BillingStatus = {
  hasUnlimited: boolean;
  trialCoursesUsed: number;
  trialLimit: number;
  complimentaryUntil?: string | null;
  plan?: string | null;
  currency?: string | null;
  status?: string | null;
  cancelAtPeriodEnd?: boolean;
  currentPeriodEnd?: string | null;
  firstPaidAt?: string | null;
  refundEligible?: boolean;
  refundWindowDays?: number;
  sprintAccessUntil?: string | null;
  essayFeedbackCredits?: number;
  mockTestCredits?: number;
  monthlyTrialEligible?: boolean;
  refundRequested?: boolean;
  /** stripe or razorpay — decides how the plan is managed. */
  provider?: string | null;
  /** Server's own Pro check (any paid plan, trial, referral months, admin grant or Sprint Pass). */
  pro?: boolean;
  /** Where Pro comes from: admin, subscription, admin_grant, referral or sprint_pass. */
  proSource?: 'admin' | 'subscription' | 'admin_grant' | 'referral' | 'sprint_pass' | null;
};

export type ReferralStatus = {
  code: string;
  shareUrl: string;
  monthsEarned: number;
  maxMonths: number;
  referred: { displayName: string; createdAt: string; complimentaryUntil?: string | null }[];
};

const PAID_STATUSES = new Set(['active', 'trialing', 'past_due']);

/** Stripe subscription currently grants Pro — same gate as Upgrade.tsx. */
export function hasPaidSubscription(me: BillingStatus): boolean {
  return !!me.status && PAID_STATUSES.has(me.status);
}

export function hasActiveComplimentary(me: BillingStatus, now = Date.now()): boolean {
  if (!me.complimentaryUntil) return false;
  const until = Date.parse(me.complimentaryUntil);
  return Number.isFinite(until) && until > now;
}

function hasActiveSprintPass(me: BillingStatus, now = Date.now()): boolean {
  const until = me.sprintAccessUntil ? Date.parse(me.sprintAccessUntil) : NaN;
  return Number.isFinite(until) && until > now;
}

/** Trusts the server's flag; the fallback only matters for an older backend that doesn't send it. */
export function hasProAccess(me: BillingStatus): boolean {
  if (typeof me.pro === 'boolean') return me.pro;
  return hasPaidSubscription(me) || hasActiveComplimentary(me) || hasActiveSprintPass(me);
}

/** Hide checkout CTAs for anyone who already has Pro, whatever the source. */
export function hidesUpgradeCta(me: BillingStatus): boolean {
  return hasProAccess(me);
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** One line of context under the Pro badge, or null when there's nothing time-sensitive to say. */
export function proBadgeDetail(me: BillingStatus): string | null {
  if (me.status === 'trialing' && me.currentPeriodEnd) return `Free trial · ends ${shortDate(me.currentPeriodEnd)}`;
  if (hasPaidSubscription(me) && me.cancelAtPeriodEnd && me.currentPeriodEnd) return `Ends ${shortDate(me.currentPeriodEnd)}`;
  if (!hasPaidSubscription(me) && hasActiveSprintPass(me) && me.sprintAccessUntil) {
    return `Until ${shortDate(me.sprintAccessUntil)}`;
  }
  return null;
}

export function billingPlanLabel(me: BillingStatus | null, isAdmin: boolean): string {
  if (isAdmin) return 'Admin';
  if (!me) return 'Free plan';
  if (hasPaidSubscription(me)) {
    if (me.plan === 'annual') return 'Pro annual';
    if (me.plan === 'quarterly') return 'Pro quarterly';
    if (me.plan === 'monthly') return 'Pro monthly';
    return 'Pro';
  }
  if (hasActiveSprintPass(me)) return 'Pro · Sprint Pass';
  if (hasProAccess(me)) return 'Pro';
  return 'Free plan';
}

export function isTrialExhausted(err: unknown): boolean {
  if (!axios.isAxiosError(err) || err.response?.status !== 402) {
    return false;
  }
  const code = (err.response.data as { code?: string } | undefined)?.code;
  return code === TRIAL_EXHAUSTED || !code;
}

/** Axios's own message is "Request failed with status code 400" — show the server's reason instead. */
export function billingErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(err)) {
    return err.response?.data?.message || fallback;
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

async function checkoutUrlFrom(path: string, body?: object): Promise<string> {
  let data: { checkoutUrl?: string; portalUrl?: string };
  try {
    ({ data } = await axios.post<{ checkoutUrl?: string; portalUrl?: string }>(path, body));
  } catch (err) {
    throw new Error(billingErrorMessage(err, 'Checkout is unavailable. Please try again later.'));
  }
  const url = data.checkoutUrl ?? data.portalUrl;
  if (!url) {
    throw new Error('Billing URL missing from server response');
  }
  return url;
}

export async function fetchBillingMe(): Promise<BillingStatus> {
  const { data } = await axios.get<BillingStatus>('/api/billing/me');
  return data;
}

export async function createUnlimitedCheckout(plan: BillingPlan, currency: 'inr' | 'usd'): Promise<string> {
  return checkoutUrlFrom('/api/billing/checkout', { plan, currency });
}

export async function createOneTimeCheckout(
  product: OneTimeProduct,
  currency: 'inr' | 'usd',
  quantity = 1,
): Promise<string> {
  return checkoutUrlFrom('/api/billing/checkout/one-time', { product, currency, quantity });
}

export async function createBillingPortal(): Promise<string> {
  return checkoutUrlFrom('/api/billing/portal');
}

export async function requestRefund(): Promise<{ status: string; reason?: string | null }> {
  const { data } = await axios.post<{ status: string; reason?: string | null }>('/api/billing/refund-requests');
  return data;
}

export type RazorpaySubscriptionCheckout = { subscriptionId: string; keyId: string; plan: string; trial: boolean };
export type RazorpayOrderCheckout = { orderId: string; amount: number; currency: string; keyId: string; product: string };

async function billingCall<T>(request: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    return (await request()).data;
  } catch (err) {
    throw new Error(billingErrorMessage(err, fallback));
  }
}

export function createRazorpaySubscription(plan: BillingPlan): Promise<RazorpaySubscriptionCheckout> {
  return billingCall(() => axios.post('/api/billing/razorpay/subscriptions', { plan }), 'Checkout is unavailable. Please try again later.');
}

export function verifyRazorpaySubscription(payload: {
  subscriptionId: string;
  paymentId: string;
  signature: string;
}): Promise<void> {
  return billingCall(
    () => axios.post('/api/billing/razorpay/subscriptions/verify', payload),
    'We could not confirm your payment. If you were charged, contact support — nothing will be charged twice.',
  );
}

export function cancelRazorpaySubscription(): Promise<void> {
  return billingCall(() => axios.post('/api/billing/razorpay/subscription/cancel'), 'Could not cancel your plan.');
}

export function createRazorpayOrder(product: OneTimeProduct, quantity = 1): Promise<RazorpayOrderCheckout> {
  return billingCall(() => axios.post('/api/billing/razorpay/orders', { product, quantity }), 'Checkout is unavailable. Please try again later.');
}

export function verifyRazorpayOrder(payload: { orderId: string; paymentId: string; signature: string }): Promise<void> {
  return billingCall(
    () => axios.post('/api/billing/razorpay/orders/verify', payload),
    'We could not confirm your payment. If you were charged, contact support — nothing will be charged twice.',
  );
}

/** {@code reference} is a Stripe Checkout Session id or a Razorpay order id. */
export async function fetchCheckoutFulfilled(sessionId: string): Promise<boolean> {
  const { data } = await axios.get<{ fulfilled: boolean }>(
    `/api/billing/checkout-sessions/${encodeURIComponent(sessionId)}/fulfilled`,
  );
  return data.fulfilled;
}

export async function fetchReferrals(): Promise<ReferralStatus> {
  const { data } = await axios.get<ReferralStatus>('/api/billing/referrals');
  return data;
}
