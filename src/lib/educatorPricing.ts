/** Shared Educator pricing copy — landing + signed-in Educator Upgrade. */

export const EDUCATOR_PRO_FEATURES = [
  'Unlimited courses',
  'Full course builder (lessons, question banks, mock tests)',
  'Customize with your own logo and colours',
  'One-click deploy with a shareable course link',
  'The AI tutor trained on your course material for every student',
  'Student progress analytics',
] as const;

export const EDUCATOR_INSTITUTE_FEATURES = [
  'Everything in Pro',
  '10 teacher seats',
  'Your own domain and white-label',
  'A shared question bank across teachers',
  'Priority support',
] as const;

export type EducatorPlanId = 'educator_pro' | 'educator_institute';
export type BillingInterval = 'monthly' | 'annual';

type CurrencyPrice = { inr: number; usd: number };

export const EDUCATOR_PLAN_PRICES: Record<
  EducatorPlanId,
  { platformMonthly: CurrencyPrice; platformAnnual: CurrencyPrice; usagePerStudent: CurrencyPrice }
> = {
  educator_pro: {
    platformMonthly: { inr: 1999, usd: 24 },
    platformAnnual: { inr: 19990, usd: 240 },
    usagePerStudent: { inr: 149, usd: 2 },
  },
  educator_institute: {
    platformMonthly: { inr: 9999, usd: 119 },
    platformAnnual: { inr: 99990, usd: 1190 },
    usagePerStudent: { inr: 119, usd: 1.5 },
  },
};
