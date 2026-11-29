import { useState } from 'react';
import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { BRAND_SUPPORT_EMAIL } from '../../brand';
import {
  SPRINT_PASS_PRICE,
  STUDENT_ADDONS,
  STUDENT_FREE_FEATURES,
  STUDENT_PLAN_PRICES,
  STUDENT_PRO_FEATURES,
  STUDENT_SPRINT_FEATURES,
} from '../../lib/studentPricing';
import { EDUCATOR_INSTITUTE_FEATURES, EDUCATOR_PLAN_PRICES, EDUCATOR_PRO_FEATURES } from '../../lib/educatorPricing';
import { detectDefaultCurrency } from '../../utils/currency';
import { SIGN_IN_HASH_PATH } from '../../utils/navigation';

type Audience = 'students' | 'educators';

function FeatureList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-4 space-y-2 text-left text-sm leading-relaxed text-[var(--landing-muted)]">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <Check
            size={14}
            strokeWidth={2.2}
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--brand, #ff7a1a)' }}
            aria-hidden
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function OutlineCta({
  to,
  onClick,
  children,
}: {
  to: string;
  onClick?: () => void;
  children: string;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-md border border-[var(--landing-border)] px-4 text-sm font-medium text-[var(--landing-fg)] no-underline transition-opacity hover:opacity-90"
    >
      {children}
    </Link>
  );
}

function BrandCta({
  to,
  onClick,
  children,
}: {
  to: string;
  onClick?: () => void;
  children: string;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 text-sm font-medium text-white no-underline transition-opacity hover:opacity-90"
      style={{ background: 'var(--brand, #ff7a1a)' }}
    >
      {children}
    </Link>
  );
}

function price(amount: number, currency: 'inr' | 'usd'): string {
  return currency === 'inr' ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`;
}

function percentOff(listPrice: number, actualPrice: number): string {
  return `About ${Math.round((1 - actualPrice / listPrice) * 100)}% off`;
}

export function LandingPricingContent({ onGetStarted }: { onGetStarted?: () => void }) {
  const [audience, setAudience] = useState<Audience>('students');
  const [currency] = useState(detectDefaultCurrency);
  const signIn = SIGN_IN_HASH_PATH;
  const talkToUs = `mailto:${BRAND_SUPPORT_EMAIL}`;
  const monthly = STUDENT_PLAN_PRICES.monthly[currency];
  const quarterly = STUDENT_PLAN_PRICES.quarterly[currency];
  const annual = STUDENT_PLAN_PRICES.annual[currency];
  const sprint = SPRINT_PASS_PRICE[currency];
  const annualMonthlyEquivalent = currency === 'inr' ? Math.round(annual / 12) : Number((annual / 12).toFixed(2));

  return (
    <div className="mx-auto max-w-6xl pb-8 text-center">
      <p className="landing-mono-label mb-3">Pricing</p>
      {audience === 'students' ? (
        <>
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--landing-fg)] md:text-4xl">
            A personal tutor from about {price(currency === 'inr' ? Math.round(annual / 365) : Number((annual / 365).toFixed(2)), currency)} a day
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--landing-muted)] md:text-base">
            SAT and GRE prep, with a tutor for each student.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--landing-fg)] md:text-4xl">
            Build your course. Every student gets a tutor.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[var(--landing-muted)] md:text-base">
            Create, customize and deploy your own courses on Cubit. Each of your students gets Cubit’s AI personal tutor on that course.
          </p>
        </>
      )}

      <div
        className="mx-auto mt-6 inline-flex rounded-full border border-[var(--landing-border)] bg-[var(--landing-card)] p-1"
        role="tablist"
        aria-label="Pricing audience"
      >
        {(['students', 'educators'] as const).map((id) => {
          const active = audience === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setAudience(id)}
              className="inline-flex min-h-11 min-w-[7.5rem] items-center justify-center rounded-full px-4 text-sm transition-colors"
              style={{
                fontWeight: active ? 600 : 400,
                color: active ? 'var(--landing-fg)' : 'var(--landing-muted)',
                background: active ? 'var(--landing-bg)' : 'transparent',
              }}
            >
              {id === 'students' ? 'Students' : 'Educators'}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[12px] text-[var(--landing-muted)]">
        {audience === 'students' && currency === 'inr' ? 'Prices include GST for India.' : null}
      </p>

      {audience === 'students' ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_minmax(0,0.9fr)] lg:items-stretch">
            <article className="flex flex-col rounded-xl border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 text-left">
              <h3 className="text-lg font-semibold text-[var(--landing-fg)]">Free</h3>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--landing-fg)]">{price(0, currency)}</p>
              <FeatureList items={STUDENT_FREE_FEATURES} />
              <OutlineCta to={signIn} onClick={onGetStarted}>
                Start free
              </OutlineCta>
            </article>

            <article className="flex flex-col rounded-xl border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 text-left">
              <h3 className="text-lg font-semibold text-[var(--landing-fg)]">Pro</h3>
              <FeatureList items={STUDENT_PRO_FEATURES} />
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="flex flex-col rounded-lg border border-[var(--landing-border)] p-3">
                  <p className="text-sm font-medium text-[var(--landing-fg)]">Monthly</p>
                  <p className="mt-1 text-xl font-semibold text-[var(--landing-fg)]">{price(monthly, currency)}</p>
                  <p className="mb-3 text-[12px] text-[var(--landing-muted)]">7-day free trial</p>
                  <OutlineCta to={signIn} onClick={onGetStarted}>
                    Start 7-day trial
                  </OutlineCta>
                </div>
                <div className="flex flex-col rounded-lg border border-[var(--landing-border)] p-3">
                  <p className="text-sm font-medium text-[var(--landing-fg)]">Quarterly</p>
                  <p className="mt-1 text-xl font-semibold text-[var(--landing-fg)]">{price(quarterly, currency)}</p>
                  <p className="mb-3 text-[12px] text-[var(--landing-muted)]">{percentOff(monthly * 3, quarterly)}</p>
                  <OutlineCta to={signIn} onClick={onGetStarted}>
                    Start Pro
                  </OutlineCta>
                </div>
                <div
                  className="flex flex-col rounded-lg border p-3"
                  style={{
                    borderColor: 'var(--brand, #ff7a1a)',
                    background: 'color-mix(in srgb, var(--brand, #ff7a1a) 12%, transparent)',
                  }}
                >
                  <p className="text-[11px] font-medium" style={{ color: 'var(--brand, #ff7a1a)' }}>
                    Best value
                  </p>
                  <p className="text-sm font-medium text-[var(--landing-fg)]">Annual</p>
                  <p className="mt-1 text-xl font-semibold text-[var(--landing-fg)]">{price(annual, currency)}</p>
                  <p className="text-[12px] text-[var(--landing-muted)]">{price(annualMonthlyEquivalent, currency)} a month</p>
                  <p className="text-[12px] text-[var(--landing-muted)]">{percentOff(monthly * 12, annual)}</p>
                  <p className="mb-3 mt-2 text-[12px] leading-relaxed text-[var(--landing-muted)]">
                    2 full-length mock tests a month, with detailed analysis
                  </p>
                  <BrandCta to={signIn} onClick={onGetStarted}>
                    Start Pro
                  </BrandCta>
                </div>
              </div>
            </article>

            <article className="flex flex-col rounded-xl border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 text-left">
              <h3 className="text-lg font-semibold text-[var(--landing-fg)]">Exam Sprint Pass</h3>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--landing-fg)]">{price(sprint, currency)}</p>
              <p className="text-sm text-[var(--landing-muted)]">One-time, for 90 days</p>
              <FeatureList items={STUDENT_SPRINT_FEATURES} />
              <OutlineCta to={signIn} onClick={onGetStarted}>
                Get the Sprint Pass
              </OutlineCta>
            </article>
          </div>

          <h3 className="mt-10 text-sm font-semibold text-[var(--landing-fg)]">Add-ons</h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STUDENT_ADDONS.map((addon) => (
              <article
                key={addon.title}
                className="rounded-xl border border-[var(--landing-border)] bg-[var(--landing-card)] px-4 py-4 text-left"
              >
                <p className="text-sm font-medium text-[var(--landing-fg)]">{addon.title}</p>
                <p className="mt-1 text-sm text-[var(--landing-muted)]">
                  {addon.purchasable ? `${price(addon.price[currency], currency)} ${addon.unit}` : addon.label}
                </p>
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2 md:items-stretch">
            <article
              className="flex flex-col rounded-xl border p-5 text-left"
              style={{
                borderColor: 'var(--brand, #ff7a1a)',
                background: 'color-mix(in srgb, var(--brand, #ff7a1a) 12%, transparent)',
              }}
            >
              <p className="text-[11px] font-medium" style={{ color: 'var(--brand, #ff7a1a)' }}>
                Most popular
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--landing-fg)]">Educator Pro</h3>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--landing-fg)]">
                {price(EDUCATOR_PLAN_PRICES.educator_pro.platformMonthly[currency], currency)}
              </p>
              <p className="text-sm text-[var(--landing-muted)]">a month</p>
              <p className="mt-1 text-sm text-[var(--landing-muted)]">
                + {price(EDUCATOR_PLAN_PRICES.educator_pro.usagePerStudent[currency], currency)} per active student a month
              </p>
              <p className="text-sm text-[var(--landing-muted)]">
                {price(EDUCATOR_PLAN_PRICES.educator_pro.platformAnnual[currency], currency)} a year · 2 months free
              </p>
              <FeatureList items={EDUCATOR_PRO_FEATURES} />
              <BrandCta to={signIn} onClick={onGetStarted}>
                Start 14-day trial
              </BrandCta>
            </article>

            <article className="flex flex-col rounded-xl border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 text-left">
              <h3 className="text-lg font-semibold text-[var(--landing-fg)]">Institute</h3>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--landing-fg)]">
                {price(EDUCATOR_PLAN_PRICES.educator_institute.platformMonthly[currency], currency)}
              </p>
              <p className="text-sm text-[var(--landing-muted)]">a month</p>
              <p className="mt-1 text-sm text-[var(--landing-muted)]">
                + {price(EDUCATOR_PLAN_PRICES.educator_institute.usagePerStudent[currency], currency)} per active student a month
              </p>
              <p className="text-sm text-[var(--landing-muted)]">
                {price(EDUCATOR_PLAN_PRICES.educator_institute.platformAnnual[currency], currency)} a year · 2 months free
              </p>
              <FeatureList items={EDUCATOR_INSTITUTE_FEATURES} />
              <OutlineCta to={signIn} onClick={onGetStarted}>
                Start 14-day trial
              </OutlineCta>
              <a
                href={talkToUs}
                className="mt-2 inline-flex min-h-9 w-full items-center justify-center text-sm font-medium text-[var(--landing-muted)] underline"
              >
                Or talk to us
              </a>
            </article>
          </div>
          <p className="mx-auto mt-8 max-w-xl text-[12px] leading-relaxed text-[var(--landing-muted)]">
            Annual billing: 2 months free on the platform fee.
            <br />
            An active student is anyone who used the course that month. You’re never charged for inactive students.
          </p>
        </>
      )}
    </div>
  );
}
