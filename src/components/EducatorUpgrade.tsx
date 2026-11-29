import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Check, Sparkles } from 'lucide-react';
import {
  createEducatorCheckout,
  fetchEducatorBillingMe,
  hasActiveEducatorPlan,
  type BillingInterval,
  type EducatorPlan,
} from '../api/educatorBillingApi';
import { EDUCATOR_INSTITUTE_FEATURES, EDUCATOR_PLAN_PRICES, EDUCATOR_PRO_FEATURES } from '../lib/educatorPricing';
import { detectDefaultCurrency } from '../utils/currency';
import { PageHeader } from '../shell/PageHeader';
import { Button } from './ui/button';

function price(amount: number, currency: 'inr' | 'usd'): string {
  return currency === 'inr' ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`;
}

function FeatureList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-4 space-y-2 text-left text-sm leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <Check size={14} strokeWidth={2.2} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function PlanCard({
  plan,
  title,
  features,
  busy,
  disabled,
  currency,
  onSubscribe,
}: {
  plan: EducatorPlan;
  title: string;
  features: readonly string[];
  busy: boolean;
  disabled: boolean;
  currency: 'inr' | 'usd';
  onSubscribe: (plan: EducatorPlan, interval: BillingInterval) => void;
}) {
  const [interval, setInterval_] = useState<BillingInterval>('monthly');
  const prices = EDUCATOR_PLAN_PRICES[plan];
  const platformPrice = interval === 'monthly' ? prices.platformMonthly[currency] : prices.platformAnnual[currency];

  return (
    <article
      className="flex flex-col rounded-xl border p-5 text-left"
      style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
    >
      <h3 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>
        {title}
      </h3>
      <div
        className="mt-3 inline-flex rounded-full border p-1"
        style={{ borderColor: 'var(--border)', background: 'var(--fill)' }}
        role="tablist"
        aria-label={`${title} billing interval`}
      >
        {(['monthly', 'annual'] as const).map((id) => {
          const active = interval === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setInterval_(id)}
              className="inline-flex min-h-8 min-w-[5.5rem] items-center justify-center rounded-full px-3 text-sm transition-colors"
              style={{
                fontWeight: active ? 600 : 400,
                color: active ? 'var(--ink)' : 'var(--ink-soft)',
                background: active ? 'var(--surface)' : 'transparent',
              }}
            >
              {id === 'monthly' ? 'Monthly' : 'Annual'}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
        {price(platformPrice, currency)}
      </p>
      <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
        {interval === 'monthly' ? 'a month' : 'a year · 2 months free'}
      </p>
      <p className="mt-1 text-sm" style={{ color: 'var(--ink-soft)' }}>
        + {price(prices.usagePerStudent[currency], currency)} per active student a month
      </p>
      <FeatureList items={features} />
      <Button
        type="button"
        className="mt-auto min-h-11 w-full"
        disabled={busy || disabled}
        onClick={() => onSubscribe(plan, interval)}
        style={{ background: 'var(--accent)', color: '#fff' }}
      >
        {busy ? 'Redirecting…' : 'Start 14-day trial'}
      </Button>
    </article>
  );
}

export function EducatorUpgrade() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alreadyActive, setAlreadyActive] = useState(false);
  const [currency] = useState(detectDefaultCurrency);
  const cancelled = searchParams.get('checkout') === 'cancelled';

  useEffect(() => {
    let mounted = true;
    fetchEducatorBillingMe()
      .then((status) => {
        if (mounted) {
          setAlreadyActive(hasActiveEducatorPlan(status));
        }
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  // Educator plans bill through Stripe for everyone; Indian educators pay in INR.
  const subscribe = async (plan: EducatorPlan, interval: BillingInterval) => {
    setBusy(true);
    setError(null);
    try {
      window.location.href = await createEducatorCheckout(plan, interval, currency);
    } catch (err) {
      setError((err as Error)?.message || 'Checkout is unavailable. Please try again later.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        label="Plan"
        title="Educator plans"
        description="Build and publish courses with a personal AI tutor for every student."
      />

      {cancelled && (
        <p
          className="mb-4 rounded-md border px-4 py-3 text-sm"
          style={{ borderColor: 'var(--border)', background: 'var(--fill)', color: 'var(--ink-soft)' }}
        >
          Checkout was cancelled. You can pick a plan whenever you’re ready.
        </p>
      )}
      {alreadyActive && (
        <p
          className="mb-4 rounded-md border px-4 py-3 text-sm"
          style={{ borderColor: 'var(--border)', background: 'var(--fill)', color: 'var(--ink)' }}
        >
          You’re already on an Educator plan.{' '}
          <button
            type="button"
            className="underline"
            style={{ color: 'var(--ink)' }}
            onClick={() => navigate('/settings?tab=team')}
          >
            Manage billing
          </button>
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <PlanCard
          plan="educator_pro"
          title="Educator Pro"
          features={EDUCATOR_PRO_FEATURES}
          busy={busy}
          disabled={alreadyActive}
          currency={currency}
          onSubscribe={(plan, interval) => void subscribe(plan, interval)}
        />
        <PlanCard
          plan="educator_institute"
          title="Institute"
          features={EDUCATOR_INSTITUTE_FEATURES}
          busy={busy}
          disabled={alreadyActive}
          currency={currency}
          onSubscribe={(plan, interval) => void subscribe(plan, interval)}
        />
      </div>

      {error && (
        <p className="mt-4 text-sm" style={{ color: 'var(--destructive, #ef4444)' }}>
          {error}
        </p>
      )}

      <p className="mx-auto mt-6 max-w-xl text-[12px] leading-relaxed" style={{ color: 'var(--ink-faint)' }}>
        An active student is anyone who used your course that month. You’re never charged for inactive students.
      </p>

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
    </div>
  );
}

export function EducatorUpgradeSuccess() {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Confirming your subscription…');

  useEffect(() => {
    let n = 0;
    let cancelled = false;
    const tick = async () => {
      try {
        const status = await fetchEducatorBillingMe();
        if (cancelled) return;
        if (hasActiveEducatorPlan(status)) {
          setMessage('Your Educator plan is active.');
          return;
        }
      } catch {
        /* webhook may still be in flight */
      }
      n += 1;
      if (n > 20) {
        setMessage(
          'Payment received — access can take a few seconds. Check Settings → Team if it isn’t showing yet.',
        );
        return;
      }
      window.setTimeout(() => void tick(), 1500);
    };
    void tick();
    return () => {
      cancelled = true;
    };
  }, []);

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
        <Button onClick={() => navigate('/educator-studio')}>Back to Studio</Button>
        <Button variant="outline" onClick={() => navigate('/settings')}>
          Settings
        </Button>
      </div>
    </div>
  );
}
