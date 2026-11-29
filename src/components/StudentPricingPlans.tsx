import { Check } from 'lucide-react';
import { BRAND_SUPPORT_EMAIL } from '../brand';
import {
  SPRINT_PASS_PRICE,
  STUDENT_ADDONS,
  STUDENT_FREE_FEATURES,
  STUDENT_PLAN_PRICES,
  STUDENT_PRO_FEATURES,
  STUDENT_SPRINT_FEATURES,
  type OneTimeProductId,
  type StudentPlanId,
} from '../lib/studentPricing';
import type { Currency } from '../utils/currency';
import { Button } from './ui/button';

type Props = {
  currency: Currency;
  busy?: boolean;
  /** The user already has Pro: plans and the Sprint Pass are disabled, add-ons stay purchasable. */
  disabled?: boolean;
  /** Only accounts that have never subscribed get the monthly free trial. */
  monthlyTrialEligible?: boolean;
  onCheckout?: (plan: StudentPlanId) => void;
  onOneTimeCheckout?: (product: OneTimeProductId) => void;
  onStayFree?: () => void;
};

function FeatureList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-4 space-y-2 text-left text-sm leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <Check
            size={14}
            strokeWidth={2.2}
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--accent)' }}
            aria-hidden
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function price(amount: number, currency: Currency): string {
  return currency === 'inr' ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`;
}

function percentOff(listPrice: number, actualPrice: number): string {
  const pct = Math.round((1 - actualPrice / listPrice) * 100);
  return `About ${pct}% off`;
}

export function StudentPricingPlans({
  currency,
  busy = false,
  disabled = false,
  monthlyTrialEligible = true,
  onCheckout,
  onOneTimeCheckout,
  onStayFree,
}: Props) {
  const supportMailto = `mailto:${BRAND_SUPPORT_EMAIL}?subject=${encodeURIComponent('Student plan inquiry')}`;
  const monthly = STUDENT_PLAN_PRICES.monthly[currency];
  const quarterly = STUDENT_PLAN_PRICES.quarterly[currency];
  const annual = STUDENT_PLAN_PRICES.annual[currency];
  const sprint = SPRINT_PASS_PRICE[currency];
  const annualMonthlyEquivalent = currency === 'inr' ? Math.round(annual / 12) : (annual / 12).toFixed(2);

  return (
    <div className="mx-auto max-w-6xl pb-2 text-left">
      <p className="text-center text-[12px]" style={{ color: 'var(--ink-faint)' }}>
        {currency === 'inr' ? 'Prices include GST for India.' : 'Student plans, billed in USD.'}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_minmax(0,0.9fr)] lg:items-stretch">
        <article
          className="flex flex-col rounded-xl border p-5"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          <h3 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>
            Free
          </h3>
          <p className="mt-1 text-3xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
            {price(0, currency)}
          </p>
          <FeatureList items={STUDENT_FREE_FEATURES} />
          <Button
            type="button"
            variant="outline"
            className="mt-auto min-h-11 w-full"
            disabled={disabled}
            onClick={onStayFree}
          >
            Stay on Free
          </Button>
        </article>

        <article
          className="flex flex-col rounded-xl border p-5"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          <h3 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>
            Pro
          </h3>
          <FeatureList items={STUDENT_PRO_FEATURES} />
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="flex flex-col rounded-lg border p-3" style={{ borderColor: 'var(--border)' }}>
              <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Monthly
              </p>
              <p className="mt-1 text-xl font-semibold" style={{ color: 'var(--ink)' }}>
                {price(monthly, currency)}
              </p>
              <p className="mb-3 text-[12px]" style={{ color: 'var(--ink-soft)' }}>
                {monthlyTrialEligible ? '7-day free trial' : 'Billed monthly'}
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-auto min-h-11 w-full"
                disabled={busy || disabled}
                onClick={() => onCheckout?.('monthly')}
              >
                {busy ? 'Redirecting…' : monthlyTrialEligible ? 'Start 7-day trial' : 'Choose monthly'}
              </Button>
            </div>
            <div className="flex flex-col rounded-lg border p-3" style={{ borderColor: 'var(--border)' }}>
              <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Quarterly
              </p>
              <p className="mt-1 text-xl font-semibold" style={{ color: 'var(--ink)' }}>
                {price(quarterly, currency)}
              </p>
              <p className="mb-3 text-[12px]" style={{ color: 'var(--ink-soft)' }}>
                {percentOff(monthly * 3, quarterly)}
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-auto min-h-11 w-full"
                disabled={busy || disabled}
                onClick={() => onCheckout?.('quarterly')}
              >
                {busy ? 'Redirecting…' : 'Start Pro'}
              </Button>
            </div>
            <div
              className="flex flex-col rounded-lg border p-3"
              style={{
                borderColor: 'var(--accent)',
                background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
              }}
            >
              <p className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
                Best value
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Annual
              </p>
              <p className="mt-1 text-xl font-semibold" style={{ color: 'var(--ink)' }}>
                {price(annual, currency)}
              </p>
              <p className="text-[12px]" style={{ color: 'var(--ink-soft)' }}>
                {price(Number(annualMonthlyEquivalent), currency)} a month
              </p>
              <p className="mb-3 mt-1 text-[12px]" style={{ color: 'var(--ink-soft)' }}>
                {percentOff(monthly * 12, annual)}
              </p>
              <Button
                type="button"
                className="mt-auto min-h-11 w-full"
                disabled={busy || disabled}
                onClick={() => onCheckout?.('annual')}
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                {busy ? 'Redirecting…' : 'Start Pro'}
              </Button>
            </div>
          </div>
        </article>

        <article
          className="flex flex-col rounded-xl border p-5"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          <h3 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>
            Exam Sprint Pass
          </h3>
          <p className="mt-1 text-3xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
            {price(sprint, currency)}
          </p>
          <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
            One-time, for 90 days
          </p>
          <FeatureList items={STUDENT_SPRINT_FEATURES} />
          <Button
            type="button"
            variant="outline"
            className="mt-auto min-h-11 w-full"
            disabled={busy || disabled}
            onClick={() => onOneTimeCheckout?.('sprint_pass')}
          >
            {busy ? 'Redirecting…' : 'Get the Sprint Pass'}
          </Button>
        </article>
      </div>

      <h3 className="mt-10 text-center text-sm font-semibold" style={{ color: 'var(--ink)' }}>
        Add-ons
      </h3>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {STUDENT_ADDONS.map((addon) => (
          <article
            key={addon.title}
            className="flex flex-col rounded-xl border px-4 py-4"
            style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
          >
            <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
              {addon.title}
            </p>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-soft)' }}>
              {addon.purchasable ? `${price(addon.price[currency], currency)} ${addon.unit}` : addon.label}
            </p>
            {addon.purchasable && addon.id ? (
              <Button
                type="button"
                variant="outline"
                className="mt-3 min-h-9 w-full"
                disabled={busy}
                onClick={() => onOneTimeCheckout?.(addon.id as OneTimeProductId)}
              >
                {busy ? 'Redirecting…' : 'Buy'}
              </Button>
            ) : (
              <Button asChild variant="outline" className="mt-3 min-h-9 w-full">
                <a href={supportMailto}>Ask about this</a>
              </Button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
