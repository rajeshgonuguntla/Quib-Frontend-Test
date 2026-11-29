import { Link } from 'react-router';
import { useTheme } from './ThemeContext';
import { LandingNav } from './landing/LandingNav';
import { LandingPanelOverlay, useLandingPanel } from './landing/LandingPanelOverlay';

export function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const { isDark } = useTheme();
  const { panel, setPanel } = useLandingPanel();
  const title = kind === 'terms' ? 'Terms of Service' : 'Privacy Policy';
  return (
    <div className={`landing-page min-h-screen ${isDark ? '' : 'light'}`}>
      <LandingNav
        isDark={isDark}
        activePanel={panel}
        onOpenPanel={(id) => setPanel((prev) => (prev === id ? null : id))}
        onClosePanel={() => setPanel(null)}
      />
      <article className="mx-auto max-w-2xl px-5 pb-16 pt-24 text-[var(--landing-fg)]">
        <p className="landing-mono-label mb-2">Legal</p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {kind === 'terms' ? (
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--landing-muted)]">
            <p>
              Cubit Student and Educator plans are subscriptions for course generation and access. Catalog browse and
              enroll are free. Cancel anytime from Settings → Billing — access continues until the end of the paid
              period if you cancel.
            </p>
            <p>
              Refunds: Monthly subscriptions may request a full refund within 7 days of first payment. Quarterly and
              Annual subscriptions may request a full refund within 14 days of first payment. The Exam Sprint Pass
              and add-ons (essay feedback pack, extra mock test) are one-time purchases and are final sale.
            </p>
            <p>
              The AI tutor may switch to a lighter model after heavy use in a billing period to keep the service
              running for everyone; this does not change what plan you're on. The Sprint Pass gives Pro access for a
              fixed 90 days from purchase, does not auto-renew, and does not carry over if unused.
            </p>
          </div>
        ) : (
          <p className="mt-6 text-sm leading-relaxed text-[var(--landing-muted)]">
            We use your Google account email to create your Cubit login, Stripe to process payments, and
            course-generation providers to turn YouTube URLs into knowledge sets. We do not store full card numbers.
            See Stripe’s privacy policy for payment processing.
          </p>
        )}
        <Link to="/" className="mt-8 inline-block text-sm underline">Back to home</Link>
      </article>
      <LandingPanelOverlay panel={panel} onClose={() => setPanel(null)} />
    </div>
  );
}
