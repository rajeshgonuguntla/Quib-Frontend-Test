import { useEffect, useMemo, useState } from 'react';
import { Crown } from 'lucide-react';
import { billingSummary } from '../lib/billingSummary';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useUserProfile } from '../context/UserProfileContext';
import { isAdminAccount, isEducatorAccount, clearSignInIntent } from '../utils/signInIntent';
import { SIGN_IN_PATH } from '../utils/navigation';
import { updateUserProfile } from '../api/userApi';
import { getDisplayName } from '../utils/userDisplay';
import { UserAvatar } from './UserAvatar';
import type { UserProfile } from '../types/userProfile';
import { useShell } from '../shell/ShellContext';
import { clearToken } from '../auth';
import { BRAND_SUPPORT_EMAIL } from '../brand';
import { resolveUserPlace, type UserPlace } from '../utils/userLocation';
import {
  billingPlanLabel,
  createBillingPortal,
  fetchBillingMe,
  fetchReferrals,
  hidesUpgradeCta,
  requestRefund,
  billingErrorMessage,
  cancelRazorpaySubscription,
  hasPaidSubscription,
  type BillingStatus,
  type ReferralStatus,
} from '../api/billingApi';
import {
  createEducatorBillingPortal,
  fetchEducatorBillingMe,
  fetchOrganizationMembers,
  hasActiveEducatorPlan,
  inviteOrganizationMember,
  removeOrganizationMember,
  type EducatorBillingStatus,
  type OrganizationMember,
} from '../api/educatorBillingApi';

export function Settings() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const extra = searchParams.get('tab');
  const { profile, error, refreshProfile, setProfile } = useUserProfile();
  const { billing, refreshBilling } = useShell();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', bio: '' });
  const [place, setPlace] = useState<UserPlace | null>(null);

  useEffect(() => {
    let active = true;
    void resolveUserPlace().then((next) => {
      if (active) setPlace(next);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    setForm({
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      email: profile.email ?? '',
      bio: profile.bio ?? '',
    });
  }, [profile]);

  const isDirty = useMemo(() => {
    if (!profile) return false;
    return (
      (form.firstName.trim() || '') !== (profile.firstName ?? '')
      || (form.lastName.trim() || '') !== (profile.lastName ?? '')
      || (form.bio.trim() || '') !== (profile.bio ?? '')
    );
  }, [form, profile]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const payload: UserProfile = {
        ...profile,
        firstName: form.firstName.trim() || undefined,
        lastName: form.lastName.trim() || undefined,
        bio: form.bio.trim() || undefined,
      };
      const updated = await updateUserProfile(payload);
      setProfile(updated);
      setStatusMessage('Profile saved.');
      setEditing(false);
    } catch {
      setStatusMessage('Could not save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    clearToken();
    clearSignInIntent();
    setProfile(null);
    navigate(SIGN_IN_PATH);
  };

  const displayName = getDisplayName(profile);
  const isAdmin = isAdminAccount(profile);
  const isEducator = isEducatorAccount(profile);
  const planLabel = billingPlanLabel(billing, isAdmin);
  const showUpgrade = !!profile && !isAdmin && !(billing && hidesUpgradeCta(billing));

  return (
    <section className="browse-hero">
      <div className="eyebrow eyebrow-heading">Settings</div>
      <div className="card-divider" />

      <div className="settings-section">
        <div className="settings-section-title">Profile</div>
        {error && !profile ? (
          <div className="settings-row">
            <p className="settings-row-sub">{error}</p>
            <button type="button" className="settings-btn" onClick={() => void refreshProfile()}>Retry</button>
          </div>
        ) : !profile ? (
          <p className="settings-row-sub">Loading profile…</p>
        ) : (
          <>
            <div className="settings-row">
              <div className="settings-row-left">
                <UserAvatar
                  profile={profile}
                  size="md"
                  variant="mono"
                  className="settings-avatar"
                  style={{ width: 40, height: 40 }}
                />
                <div className="user-info">
                  <div className="uname">{displayName || 'Account'}</div>
                  <div className="plan-free">{profile.email}</div>
                </div>
              </div>
              <button type="button" className="settings-btn" onClick={() => setEditing((v) => !v)}>
                {editing ? 'Close' : 'Edit profile'}
              </button>
            </div>
            {editing && (
              <div className="settings-edit">
                <div>
                  <label htmlFor="firstName">First name</label>
                  <input id="firstName" value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} />
                </div>
                <div>
                  <label htmlFor="lastName">Last name</label>
                  <input id="lastName" value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} />
                </div>
                <div>
                  <label htmlFor="email">Email</label>
                  <input id="email" type="email" value={form.email} readOnly />
                </div>
                <div>
                  <label htmlFor="bio">Bio</label>
                  <input id="bio" value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} />
                </div>
                {statusMessage && <p className="settings-row-sub">{statusMessage}</p>}
                <div className="settings-edit-actions">
                  <button type="button" className="settings-btn" onClick={() => setEditing(false)} disabled={saving}>Cancel</button>
                  <button type="button" className="settings-btn" onClick={() => void handleSave()} disabled={saving || !isDirty}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="card-divider" />

      <div className="settings-section">
        <div className="settings-section-title">Plan</div>
        <div className="settings-row">
          <div className="settings-row-left">
            <div className="settings-row-text">
              <div className="settings-row-label">{planLabel}</div>
              <div className="settings-row-sub">
                {showUpgrade
                  ? 'Upgrade for unlimited courses and offline downloads'
                  : isAdmin
                    ? 'Platform admin — Pro with no payment restrictions.'
                    : 'Your plan is active.'}
              </div>
            </div>
          </div>
          {showUpgrade && (
            <button type="button" className="upgrade-fab-cta" onClick={() => navigate('/upgrade')}>
              Upgrade
            </button>
          )}
        </div>
      </div>

      {isEducator && (
        <>
          <div className="card-divider" />
          <EducatorPlanSection />
        </>
      )}

      <div className="card-divider" />

      <div className="settings-section">
        <div className="settings-section-title">Account</div>
        <div className="settings-row">
          <div className="settings-row-left">
            <div className="settings-row-text">
              <div className="settings-row-label">Location</div>
              <div className="settings-row-sub">
                {place
                  ? `${place.label} · ${place.source === 'browser' ? 'from this browser' : place.source === 'network' ? 'from your network' : 'from your time zone'}`
                  : 'Finding your location…'}
              </div>
            </div>
          </div>
        </div>
        <button type="button" className="settings-link" onClick={handleSignOut}>Sign out</button>
      </div>

      <div className="card-divider" />

      <div className="settings-section">
        <div className="settings-section-title">Help</div>
        <a className="settings-link" href={`mailto:${BRAND_SUPPORT_EMAIL}`}>{BRAND_SUPPORT_EMAIL}</a>
        <Link className="settings-link" to="/discover?tab=courses">Browse courses</Link>
      </div>

      {extra === 'billing' && (
        <>
          <div className="card-divider" />
          <BillingPanel onChanged={refreshBilling} />
        </>
      )}
      {extra === 'referrals' && (
        <>
          <div className="card-divider" />
          <ReferralsPanel />
        </>
      )}
      {extra === 'team' && (
        <>
          <div className="card-divider" />
          <TeamPanel />
        </>
      )}
    </section>
  );
}

function EducatorPlanSection() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<EducatorBillingStatus | null>(null);

  useEffect(() => {
    fetchEducatorBillingMe().then(setStatus).catch(() => undefined);
  }, []);

  const active = status ? hasActiveEducatorPlan(status) : false;
  const planLabel = active
    ? status?.plan === 'educator_institute' ? 'Institute' : 'Educator Pro'
    : 'No Educator plan';

  return (
    <div className="settings-section">
      <div className="settings-section-title">Educator plan</div>
      <div className="settings-row">
        <div className="settings-row-left">
          <div className="settings-row-text">
            <div className="settings-row-label">{planLabel}</div>
            <div className="settings-row-sub">
              {active
                ? `${status?.seatsUsed ?? 1}/${status?.seatLimit ?? 1} seats used${status?.status ? ` · ${status.status}` : ''}`
                : 'Upgrade to publish courses with metered per-student billing.'}
            </div>
          </div>
        </div>
        {active ? (
          <button type="button" className="settings-btn" onClick={() => navigate('/settings?tab=team')}>
            Manage team
          </button>
        ) : (
          <button type="button" className="upgrade-fab-cta" onClick={() => navigate('/educator-upgrade')}>
            Upgrade
          </button>
        )}
      </div>
    </div>
  );
}

function TeamPanel() {
  const [status, setStatus] = useState<EducatorBillingStatus | null>(null);
  const [members, setMembers] = useState<OrganizationMember[] | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetchEducatorBillingMe().then(setStatus).catch(() => undefined);
    fetchOrganizationMembers().then(setMembers).catch(() => setMembers([]));
  };

  useEffect(() => {
    load();
  }, []);

  const manage = async () => {
    setBusy(true);
    try {
      window.location.href = await createEducatorBillingPortal();
    } catch (err) {
      setError((err as Error).message || 'Billing portal is unavailable.');
      setBusy(false);
    }
  };

  const invite = async () => {
    if (!inviteEmail.trim()) return;
    setBusy(true);
    setError(null);
    try {
      setMembers(await inviteOrganizationMember(inviteEmail.trim()));
      setInviteEmail('');
    } catch (err) {
      setError((err as Error).message || 'Could not invite that teacher.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (userId: string) => {
    if (!window.confirm('Remove this teacher from the team?')) return;
    setBusy(true);
    setError(null);
    try {
      setMembers(await removeOrganizationMember(userId));
    } catch (err) {
      setError((err as Error).message || 'Could not remove that teacher.');
    } finally {
      setBusy(false);
    }
  };

  if (!status) {
    return (
      <div className="settings-section">
        <div className="settings-section-title">Team</div>
        <p className="settings-row-sub">Loading…</p>
      </div>
    );
  }

  if (!status.hasOrganization) {
    return (
      <div className="settings-section">
        <div className="settings-section-title">Team</div>
        <p className="settings-row-sub">
          Subscribe to an Educator plan to manage your team. <Link to="/educator-upgrade">Upgrade</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="settings-section">
      <div className="settings-section-title">Team</div>
      <p className="settings-row-sub">
        {members?.length ?? 0}/{status.seatLimit} seats used
      </p>
      <div className="settings-row">
        <button type="button" className="settings-btn" onClick={() => void manage()} disabled={busy}>
          {busy ? 'Opening…' : 'Manage billing'}
        </button>
      </div>
      {status.isOwner && status.seatLimit > 1 && (
        <div className="settings-row">
          <input
            type="email"
            placeholder="teacher@school.edu"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <button type="button" className="settings-btn" onClick={() => void invite()} disabled={busy}>
            Invite
          </button>
        </div>
      )}
      {error && <p className="settings-row-sub">{error}</p>}
      {members?.map((member) => (
        <div className="settings-row" key={member.userId}>
          <div className="settings-row-left">
            <div className="settings-row-text">
              <div className="settings-row-label">{member.displayName || member.email || 'Pending'}</div>
              <div className="settings-row-sub">{member.role}</div>
            </div>
          </div>
          {status.isOwner && member.role !== 'owner' && (
            <button type="button" className="settings-btn" onClick={() => void remove(member.userId)} disabled={busy}>
              Remove
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function BillingPanel({ onChanged }: { onChanged: () => void }) {
  const { profile } = useUserProfile();
  const isAdmin = isAdminAccount(profile);
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refundMsg, setRefundMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) return;
    fetchBillingMe()
      .then(setStatus)
      .catch(() => setError('Could not load billing status.'));
  }, [isAdmin]);

  const manage = async () => {
    setBusy(true);
    setError(null);
    try {
      window.location.href = await createBillingPortal();
    } catch (err) {
      setError(billingErrorMessage(err, 'Billing portal is unavailable.'));
      setBusy(false);
    }
  };

  // Razorpay has no customer portal, so its plans are cancelled from here (at the end of the paid period).
  const cancelRazorpay = async () => {
    const duringTrial = status?.status === 'trialing';
    const message = duringTrial
      ? 'Cancel your free trial? Pro ends now and you will not be charged.'
      : 'Cancel your plan? You keep Pro until the end of the current billing period.';
    if (!window.confirm(message)) return;
    setBusy(true);
    setError(null);
    try {
      await cancelRazorpaySubscription();
      setStatus(await fetchBillingMe());
      onChanged();
    } catch (err) {
      setError((err as Error).message || 'Could not cancel your plan.');
    } finally {
      setBusy(false);
    }
  };

  const refund = async () => {
    if (!window.confirm('Request a full refund? Our team reviews every request, and Pro ends once the refund is issued.')) {
      return;
    }
    setBusy(true);
    setRefundMsg(null);
    try {
      const result = await requestRefund();
      if (result.status === 'requested') {
        setRefundMsg('Refund requested. Our team will review it — you keep Pro until the refund is issued.');
        setStatus(await fetchBillingMe());
        onChanged();
      } else {
        setRefundMsg(result.reason || 'Refund declined.');
      }
    } catch (err) {
      setRefundMsg(billingErrorMessage(err, 'Could not submit refund request.'));
    } finally {
      setBusy(false);
    }
  };

  const summary = status ? billingSummary(status) : null;
  const subscribed = status ? hasPaidSubscription(status) : false;
  const canCancelRazorpay = status?.provider === 'razorpay' && subscribed && !status.cancelAtPeriodEnd;

  return (
    <div className="settings-section">
      <div className="settings-section-title">Billing</div>
      {error && (
        <p className="billing-notice billing-notice--error" role="alert">
          {error}
        </p>
      )}
      {isAdmin ? (
        <p className="settings-row-sub">Platform admin — full Pro access with no payment needed.</p>
      ) : !status || !summary ? (
        <p className="settings-row-sub">Loading…</p>
      ) : (
        <>
          <div className="billing-card">
            <div className="billing-card-head">
              <div className="flex min-w-0 items-center gap-2.5">
                {status.pro && (
                  <span className="cuib-pro-chip-icon" aria-hidden>
                    <Crown size={14} strokeWidth={2.2} />
                  </span>
                )}
                <span className="settings-row-label truncate">{summary.title}</span>
              </div>
              <span className={`billing-badge billing-badge--${summary.badge.tone}`}>{summary.badge.text}</span>
            </div>
            {summary.notice && (
              <p className="billing-notice" role="status">
                {summary.notice}
              </p>
            )}
            <dl className="billing-details">
              {summary.rows.map((row) => (
                <div key={row.label} className="billing-detail">
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="billing-actions">
            {!status.pro && (
              <Link className="settings-btn settings-btn--primary" to="/upgrade">
                See plans
              </Link>
            )}
            {status.provider === 'stripe' && (
              <button type="button" className="settings-btn" onClick={() => void manage()} disabled={busy}>
                {busy ? 'Opening…' : 'Manage billing'}
              </button>
            )}
            {canCancelRazorpay && (
              <button type="button" className="settings-btn" onClick={() => void cancelRazorpay()} disabled={busy}>
                {busy ? 'Cancelling…' : status.status === 'trialing' ? 'Cancel free trial' : 'Cancel plan'}
              </button>
            )}
            {status.refundEligible && (
              <button type="button" className="settings-btn" onClick={() => void refund()} disabled={busy}>
                Request {status.refundWindowDays || 14}-day refund
              </button>
            )}
          </div>
          {status.provider === 'stripe' && subscribed && (
            <p className="settings-row-sub">
              Manage billing opens Stripe to update your card, change plan, cancel, or download invoices.
            </p>
          )}
          {refundMsg && <p className="settings-row-sub">{refundMsg}</p>}
        </>
      )}
    </div>
  );
}

function ReferralsPanel() {
  const [data, setData] = useState<ReferralStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReferrals()
      .then(setData)
      .catch(() => setError('Could not load referrals.'));
  }, []);

  const copy = async () => {
    if (!data?.shareUrl) return;
    await navigator.clipboard.writeText(data.shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="settings-section">
      <div className="settings-section-title">Referrals</div>
      {error && <p className="settings-row-sub">{error}</p>}
      {!data ? (
        <p className="settings-row-sub">Loading…</p>
      ) : (
        <>
          <p className="settings-row-sub">Share your code. You both get one free month of Pro (up to 3 months earned).</p>
          <p className="settings-row-label" style={{ fontFamily: 'var(--mono)' }}>{data.code}</p>
          <button type="button" className="settings-btn" onClick={() => void copy()}>
            {copied ? 'Copied' : 'Copy invite link'}
          </button>
          <p className="settings-row-sub">Months earned: {data.monthsEarned} / {data.maxMonths}</p>
        </>
      )}
    </div>
  );
}
