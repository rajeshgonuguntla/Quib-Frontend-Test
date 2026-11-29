import { useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import {
  adjustUserCredits,
  CREDIT_TYPES,
  creditBalance,
  grantSprintPass,
  grantUserPro,
  PRO_PLANS,
  proControlsFor,
  revokeSprintPass,
  revokeUserPro,
  SPRINT_PASS_DAYS,
  sprintControlsFor,
  type AdminUserRow,
  type CreditType,
  type ProPlan,
} from '../api/adminUsersApi';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';

const MAX_CREDIT_CHANGE = 1000;

export type RowAction = (rowId: string, action: () => Promise<AdminUserRow>, fallback: string) => void;

function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : '—';
}

function parseAmount(raw: string): number | null {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 && value <= MAX_CREDIT_CHANGE ? value : null;
}

export function AdminUserAccessDialog({
  row,
  busy,
  error,
  onClose,
  onAction,
}: {
  row: AdminUserRow;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onAction: RowAction;
}) {
  const [plan, setPlan] = useState<ProPlan>('annual');
  const [amounts, setAmounts] = useState<Record<CreditType, string>>({ essay_feedback: '1', mock_test: '1' });

  const pro = proControlsFor(row);
  const sprint = sprintControlsFor(row);
  const selectedPlan = PRO_PLANS.find((p) => p.plan === plan)!;

  const run = (action: () => Promise<AdminUserRow>, fallback: string, confirmMessage?: string) => {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    onAction(row.id, action, fallback);
  };

  const name = row.displayName ?? row.email;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Manage access</DialogTitle>
          <DialogDescription>
            {name}
            {row.displayName && <span className="block text-xs">{row.email}</span>}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {row.refundRequested && (
          <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
            This user has requested a refund. Review it and issue the refund in the Stripe Dashboard —
            their Pro ends automatically once Stripe confirms the refund.
          </p>
        )}

        <Section
          title="Pro plan"
          status={
            row.adminGrantActive
              ? `Admin grant · ${row.adminProPlan ?? 'Pro'} · until ${formatDate(row.adminProUntil)}`
              : (pro.note ?? 'Not on Pro')
          }
        >
          {pro.canGrant && (
            <>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pro tier">
                {PRO_PLANS.map((option) => (
                  <button
                    key={option.plan}
                    type="button"
                    role="radio"
                    aria-checked={plan === option.plan}
                    disabled={busy}
                    onClick={() => setPlan(option.plan)}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:opacity-50 ${
                      plan === option.plan ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <span className="block font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">{option.days} days</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => run(() => grantUserPro(row.id, plan), 'Could not grant Pro.')}
                >
                  {row.adminGrantActive ? `Extend as ${selectedPlan.label}` : `Grant ${selectedPlan.label} Pro`}
                </Button>
                {pro.canRevoke && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => revokeUserPro(row.id),
                        'Could not revoke Pro.',
                        `Revoke the admin-granted Pro plan for ${name}?`,
                      )
                    }
                  >
                    Revoke grant
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Granting never shortens access the user already has from an earlier grant.
              </p>
            </>
          )}
        </Section>

        <Section
          title="Sprint Pass"
          status={
            row.sprintPassActive
              ? `Active until ${formatDate(row.sprintAccessUntil)}${row.paidSprintPassActive ? ' · paid' : ''}`
              : 'Not active'
          }
        >
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={() => run(() => grantSprintPass(row.id), 'Could not grant Sprint Pass.')}
            >
              {row.sprintPassActive ? `Add ${SPRINT_PASS_DAYS} days` : `Grant Sprint Pass (${SPRINT_PASS_DAYS} days)`}
            </Button>
            {sprint.canRemove && (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(
                    () => revokeSprintPass(row.id),
                    'Could not remove Sprint Pass.',
                    `Remove the Sprint Pass for ${name}?`,
                  )
                }
              >
                Remove
              </Button>
            )}
          </div>
          {sprint.note && <p className="text-xs text-muted-foreground">{sprint.note}</p>}
        </Section>

        <Section title="Credits" status="Add-on balances the user can spend.">
          {CREDIT_TYPES.map(({ type, label }) => {
            const balance = creditBalance(row, type);
            const amount = parseAmount(amounts[type]);
            return (
              <div key={type} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">Balance: {balance}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={MAX_CREDIT_CHANGE}
                    step={1}
                    value={amounts[type]}
                    disabled={busy}
                    aria-label={`${label} amount`}
                    aria-invalid={amount === null}
                    onChange={(e) => setAmounts((prev) => ({ ...prev, [type]: e.target.value }))}
                    className="h-8 w-20"
                  />
                  <Button
                    size="sm"
                    disabled={busy || amount === null}
                    onClick={() =>
                      amount !== null && run(() => adjustUserCredits(row.id, type, amount), 'Could not add credits.')
                    }
                  >
                    Add
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || amount === null || amount > balance}
                    onClick={() =>
                      amount !== null &&
                      run(
                        () => adjustUserCredits(row.id, type, -amount),
                        'Could not remove credits.',
                        `Remove ${amount} ${label.toLowerCase()} from ${name}?`,
                      )
                    }
                  >
                    Remove
                  </Button>
                </div>
              </div>
            );
          })}
        </Section>

        {busy && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> Saving…
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, status, children }: { title: string; status: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-border/60 p-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{status}</p>
      </div>
      {children}
    </section>
  );
}
