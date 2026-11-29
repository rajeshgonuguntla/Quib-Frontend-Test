import axios from 'axios';

export type EducatorPlan = 'educator_pro' | 'educator_institute';
export type BillingInterval = 'monthly' | 'annual';

export type EducatorBillingStatus = {
  hasOrganization: boolean;
  plan?: string | null;
  billingInterval?: string | null;
  currency?: string | null;
  status?: string | null;
  cancelAtPeriodEnd?: boolean;
  currentPeriodEnd?: string | null;
  seatLimit: number;
  seatsUsed: number;
  isOwner: boolean;
};

export type OrganizationMember = {
  userId: string;
  email?: string | null;
  displayName?: string | null;
  role: string;
  invitedAt: string;
  joinedAt?: string | null;
};

const PAID_STATUSES = new Set(['active', 'trialing', 'past_due']);

export function hasActiveEducatorPlan(status: EducatorBillingStatus): boolean {
  return !!status.status && PAID_STATUSES.has(status.status);
}

export async function fetchEducatorBillingMe(): Promise<EducatorBillingStatus> {
  const { data } = await axios.get<EducatorBillingStatus>('/api/educator/billing/me');
  return data;
}

async function checkoutUrlFrom(path: string, body?: object): Promise<string> {
  const { data } = await axios.post<{ checkoutUrl?: string; portalUrl?: string }>(path, body);
  const url = data.checkoutUrl ?? data.portalUrl;
  if (!url) {
    throw new Error('Billing URL missing from server response');
  }
  return url;
}

export async function createEducatorCheckout(
  plan: EducatorPlan,
  interval: BillingInterval,
  currency: 'inr' | 'usd',
): Promise<string> {
  return checkoutUrlFrom('/api/educator/billing/checkout', { plan, interval, currency });
}

export async function createEducatorBillingPortal(): Promise<string> {
  return checkoutUrlFrom('/api/educator/billing/portal');
}

export async function fetchOrganizationMembers(): Promise<OrganizationMember[]> {
  const { data } = await axios.get<OrganizationMember[]>('/api/educator/billing/members');
  return data;
}

export async function inviteOrganizationMember(email: string): Promise<OrganizationMember[]> {
  const { data } = await axios.post<OrganizationMember[]>('/api/educator/billing/members', { email });
  return data;
}

export async function removeOrganizationMember(userId: string): Promise<OrganizationMember[]> {
  const { data } = await axios.delete<OrganizationMember[]>(`/api/educator/billing/members/${userId}`);
  return data;
}
