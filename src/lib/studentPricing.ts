/** Shared Student pricing copy — landing + signed-in Upgrade. */

export const STUDENT_FREE_FEATURES = [
  'Limited daily practice questions',
  'Saved explanations',
  '3 tutor chats a week',
  'Basic progress view',
] as const;

export const STUDENT_PRO_FEATURES = [
  'Unlimited practice questions',
  'A daily study plan',
  'The full personal tutor',
  'The mistake notebook + Cubit Notes',
] as const;

export const STUDENT_SPRINT_FEATURES = [
  'Full Pro for 90 days',
  'No subscription',
  'Built around a test date',
  'Target your weak areas',
  'Build on your strengths',
  'Track your practice',
] as const;

export type StudentPlanId = 'monthly' | 'quarterly' | 'annual';
export type OneTimeProductId = 'sprint_pass' | 'essay_pack' | 'mock_test';

/**
 * Marketing prices, per the India/Global pricing decisions: India is locked INR, everywhere
 * else is USD (Stripe's actual charge — $11.99/$99.99 for monthly/annual, matching
 * BillingRules.MONTHLY_CENTS/ANNUAL_CENTS on the backend). Quarterly/Sprint USD figures are
 * list-price placeholders until a USD Stripe Price exists for them.
 */
export const STUDENT_PLAN_PRICES: Record<StudentPlanId, { inr: number; usd: number }> = {
  monthly: { inr: 999, usd: 11.99 },
  quarterly: { inr: 2699, usd: 31.99 },
  annual: { inr: 8999, usd: 99.99 },
};

export const SPRINT_PASS_PRICE = { inr: 3499, usd: 39.99 };

export const STUDENT_ADDONS = [
  {
    id: 'essay_pack' as const,
    title: 'GRE essay feedback pack',
    price: { inr: 299, usd: 4.99 },
    unit: 'for 10 essays',
    purchasable: true,
  },
  {
    id: 'mock_test' as const,
    title: 'Extra mock test with analysis',
    price: { inr: 199, usd: 2.99 },
    unit: 'each',
    purchasable: true,
  },
  { id: null, title: 'Sibling or friend discount', label: '20% off', purchasable: false },
] as const;

/** All Student plans/products go through real Stripe checkout now. */
export function studentCheckoutPlan(id: string): StudentPlanId | null {
  return id === 'monthly' || id === 'quarterly' || id === 'annual' ? id : null;
}
