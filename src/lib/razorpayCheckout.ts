const CHECKOUT_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

/** Order checkouts return razorpay_order_id; subscription checkouts return razorpay_subscription_id. */
export type RazorpayPaymentResponse = {
  razorpay_payment_id: string;
  razorpay_signature: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
};

export type RazorpayFailureResponse = {
  error: {
    code: string;
    description: string;
    reason?: string;
  };
};

export type RazorpayCheckoutOptions = {
  key: string;
  amount?: number;
  currency?: string;
  order_id?: string;
  subscription_id?: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  handler: (response: RazorpayPaymentResponse) => void;
  modal?: { ondismiss?: () => void };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: RazorpayFailureResponse) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

let scriptPromise: Promise<boolean> | null = null;

/** Loads checkout.js once and caches the result; safe to call on every button click. */
export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (scriptPromise) {
    return scriptPromise;
  }
  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${CHECKOUT_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = CHECKOUT_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
  return scriptPromise;
}

export class RazorpayCheckoutDismissed extends Error {
  constructor() {
    super('Checkout was closed before payment.');
  }
}

/**
 * Opens Razorpay's modal and resolves with the signed payment. A failed attempt leaves the modal
 * open so the customer can retry with another method; only closing it rejects — with the last
 * failure's reason if there was one, otherwise RazorpayCheckoutDismissed.
 */
export async function openRazorpayCheckout(
  options: Omit<RazorpayCheckoutOptions, 'handler' | 'modal'>,
): Promise<RazorpayPaymentResponse> {
  if (!(await loadRazorpayCheckoutScript()) || !window.Razorpay) {
    throw new Error('Could not load Razorpay checkout. Check your connection and try again.');
  }
  const RazorpayCtor = window.Razorpay;
  return new Promise((resolve, reject) => {
    let lastFailure: string | null = null;
    const checkout = new RazorpayCtor({
      ...options,
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () =>
          reject(lastFailure ? new Error(`${lastFailure} No money was taken.`) : new RazorpayCheckoutDismissed()),
      },
    });
    checkout.on('payment.failed', (failure) => {
      lastFailure = failure.error?.description || 'Payment failed.';
    });
    checkout.open();
  });
}
