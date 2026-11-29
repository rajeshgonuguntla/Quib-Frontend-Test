import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Sparkles } from 'lucide-react';
import {
  createOneTimeCheckout,
  createRazorpayOrder,
  createRazorpaySubscription,
  createUnlimitedCheckout,
  fetchBillingMe,
  fetchCheckoutFulfilled,
  hasPaidSubscription,
  verifyRazorpayOrder,
  verifyRazorpaySubscription,
} from '../api/billingApi';
import { BRAND_ACCENT_DARK, BRAND_NAME } from '../brand';
import { openRazorpayCheckout, RazorpayCheckoutDismissed } from '../lib/razorpayCheckout';
import { useUserProfile } from '../context/UserProfileContext';
import type { OneTimeProductId, StudentPlanId } from '../lib/studentPricing';
import { isAdminAccount } from '../utils/signInIntent';
import { detectDefaultCurrency } from '../utils/currency';
import { PageHeader } from '../shell/PageHeader';
import { StudentPricingPlans } from './StudentPricingPlans';
import { Button } from './ui/button';

const ONE_TIME_LABELS: Record<OneTimeProductId, string> = {
  sprint_pass: 'Exam Sprint Pass · 90 days',
  essay_pack: 'Essay feedback pack · 10 essays',
  mock_test: 'Extra mock test',
};

export function Upgrade() {
  const navigate = useNavigate();
  const { profile } = useUserProfile();
  const isAdmin = isAdminAccount(profile);
  const [searchParams] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alreadyUnlimited, setAlreadyUnlimited] = useState(false);
  const [monthlyTrialEligible, setMonthlyTrialEligible] = useState(true);
  const [currency] = useState(detectDefaultCurrency);
  const cancelled = searchParams.get('checkout') === 'cancelled';

  useEffect(() => {
    if (isAdmin) return;
    let mounted = true;
    fetchBillingMe()
      .then((me) => {
        if (mounted) {
          setAlreadyUnlimited(hasPaidSubscription(me));
          setMonthlyTrialEligible(me.monthlyTrialEligible ?? true);
        }
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [isAdmin]);

  const prefill = { name: profile?.displayName ?? undefined, email: profile?.email ?? undefined };

  /** Closing the Razorpay modal isn't an error; anything else is shown to the customer. */
  const runCheckout = async (checkout: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await checkout();
    } catch (err) {
      if (!(err instanceof RazorpayCheckoutDismissed)) {
        setError((err as Error)?.message || 'Checkout is unavailable. Please try again later.');
      }
      setBusy(false);
    }
  };

  // India pays in INR through Razorpay (opens in place); everyone else pays in USD through Stripe (redirect).
  const subscribe = (plan: StudentPlanId) =>
    runCheckout(async () => {
      if (currency !== 'inr') {
        window.location.href = await createUnlimitedCheckout(plan, currency);
        return;
      }
      const checkout = await createRazorpaySubscription(plan);
      const payment = await openRazorpayCheckout({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        name: BRAND_NAME,
        description: checkout.trial ? `Pro ${plan} · 7-day free trial` : `Pro ${plan}`,
        prefill,
        theme: { color: BRAND_ACCENT_DARK },
      });
      await verifyRazorpaySubscription({
        subscriptionId: checkout.subscriptionId,
        paymentId: payment.razorpay_payment_id,
        signature: payment.razorpay_signature,
      });
      navigate('/upgrade/success');
    });

  const subscribeOneTime = (product: OneTimeProductId) =>
    runCheckout(async () => {
      if (currency !== 'inr') {
        window.location.href = await createOneTimeCheckout(product, currency);
        return;
      }
      const order = await createRazorpayOrder(product);
      const payment = await openRazorpayCheckout({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: BRAND_NAME,
        description: ONE_TIME_LABELS[product],
        prefill,
        theme: { color: BRAND_ACCENT_DARK },
      });
      await verifyRazorpayOrder({
        orderId: order.orderId,
        paymentId: payment.razorpay_payment_id,
        signature: payment.razorpay_signature,
      });
      navigate(`/upgrade/success?purchase=${product}&ref=${encodeURIComponent(order.orderId)}`);
    });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        label="Plan"
        title="Student plans"
        description="Upgrade for unlimited practice, a personal tutor, and offline downloads. Student pricing only."
      />

      {cancelled && (
        <p
          className="mb-4 rounded-md border px-4 py-3 text-sm"
          style={{ borderColor: 'var(--border)', background: 'var(--fill)', color: 'var(--ink-soft)' }}
        >
          Checkout was cancelled. You can pick a plan whenever you’re ready.
        </p>
      )}
      {isAdmin ? (
        <p
          className="mb-4 rounded-md border px-4 py-3 text-sm"
          style={{ borderColor: 'var(--border)', background: 'var(--fill)', color: 'var(--ink)' }}
        >
          Platform admin accounts have full access with no payment. Checkout is not required.
        </p>
      ) : alreadyUnlimited ? (
        <p
          className="mb-4 rounded-md border px-4 py-3 text-sm"
          style={{ borderColor: 'var(--border)', background: 'var(--fill)', color: 'var(--ink)' }}
        >
          You’re already on a paid plan.{' '}
          <button
            type="button"
            className="underline"
            style={{ color: 'var(--ink)' }}
            onClick={() => navigate('/settings?tab=billing')}
          >
            Manage billing
          </button>
        </p>
      ) : null}

      {isAdmin ? null : (
        <>
          <StudentPricingPlans
            currency={currency}
            busy={busy}
            disabled={alreadyUnlimited}
            monthlyTrialEligible={monthlyTrialEligible}
            onCheckout={(plan) => void subscribe(plan)}
            onOneTimeCheckout={(product) => void subscribeOneTime(product)}
            onStayFree={() => navigate('/dashboard')}
          />

          {error && (
            <p className="mt-4 text-sm" style={{ color: 'var(--destructive, #ef4444)' }}>
              {error}
            </p>
          )}

          <div className="mt-8 space-y-2 text-xs" style={{ color: 'var(--ink-faint)' }}>
            <p>
              By continuing you agree to the{' '}
              <Link to="/terms" className="underline" style={{ color: 'var(--ink-soft)' }}>
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="underline" style={{ color: 'var(--ink-soft)' }}>
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </>
      )}
    </div>
  );
}

const PURCHASE_CONFIRMED: Record<OneTimeProductId, string> = {
  sprint_pass: 'Your Sprint Pass is active.',
  essay_pack: 'Your essay feedback credits have been added.',
  mock_test: 'Your mock test credit has been added.',
};

function isOneTimeProduct(value: string | null): value is OneTimeProductId {
  return value === 'sprint_pass' || value === 'essay_pack' || value === 'mock_test';
}

export function UpgradeSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const purchaseParam = searchParams.get('purchase');
  const purchase = isOneTimeProduct(purchaseParam) ? purchaseParam : null;
  // Stripe returns session_id on its redirect; Razorpay purchases pass the order id as ref.
  const sessionId = searchParams.get('session_id') ?? searchParams.get('ref');
  const [message, setMessage] = useState(purchase ? 'Confirming your purchase…' : 'Confirming your subscription…');

  useEffect(() => {
    let attempts = 0;
    let cancelled = false;
    let timer: number | undefined;
    const isConfirmed = async () => {
      if (purchase && sessionId) return fetchCheckoutFulfilled(sessionId);
      const me = await fetchBillingMe();
      return me.hasUnlimited && !!me.status && ['active', 'trialing', 'past_due'].includes(me.status);
    };
    const tick = async () => {
      try {
        if (await isConfirmed()) {
          if (!cancelled) setMessage(purchase ? PURCHASE_CONFIRMED[purchase] : 'Your Student plan is active.');
          return;
        }
      } catch {
        /* webhook may still be in flight */
      }
      if (cancelled) return;
      attempts += 1;
      if (attempts > 20) {
        setMessage(
          'Payment received — it can take a few minutes to appear (longer for UPI or bank payments). '
            + 'Check Settings → Billing.',
        );
        return;
      }
      timer = window.setTimeout(() => void tick(), 1500);
    };
    void tick();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [purchase, sessionId]);

  return (
    <div className="mx-auto max-w-lg py-8 text-center">
      <Sparkles className="mx-auto mb-4" style={{ color: 'var(--accent)' }} />
      <h1 className="text-2xl font-semibold" style={{ color: 'var(--ink)' }}>
        Thank you
      </h1>
      <p className="mt-3 text-sm" style={{ color: 'var(--ink-soft)' }}>
        {message}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={() => navigate('/dashboard')}>Back to Home</Button>
        <Button variant="outline" onClick={() => navigate('/settings')}>
          Settings
        </Button>
      </div>
    </div>
  );
}
