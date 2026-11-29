import { afterEach, describe, expect, it } from 'vitest';
import {
  openRazorpayCheckout,
  RazorpayCheckoutDismissed,
  type RazorpayCheckoutOptions,
  type RazorpayFailureResponse,
} from './razorpayCheckout';

type FakeModal = {
  options: RazorpayCheckoutOptions;
  fail: (description: string) => void;
  succeed: () => void;
  close: () => void;
};

let modal: FakeModal | null = null;

/** Stands in for checkout.js: lets each test drive the modal like a customer would. */
function installFakeRazorpay() {
  window.Razorpay = class {
    private failureHandler: ((r: RazorpayFailureResponse) => void) | null = null;

    constructor(options: RazorpayCheckoutOptions) {
      modal = {
        options,
        fail: (description) => this.failureHandler?.({ error: { code: 'BAD_REQUEST_ERROR', description } }),
        succeed: () => options.handler({ razorpay_payment_id: 'pay_1', razorpay_signature: 'sig', razorpay_order_id: 'order_1' }),
        close: () => options.modal?.ondismiss?.(),
      };
    }

    on(_event: 'payment.failed', handler: (r: RazorpayFailureResponse) => void) {
      this.failureHandler = handler;
    }

    open() {}
  } as unknown as typeof window.Razorpay;
}

const options = { key: 'rzp_test', order_id: 'order_1', amount: 29_900, currency: 'INR', name: 'Cubit' };

afterEach(() => {
  delete window.Razorpay;
  modal = null;
});

describe('openRazorpayCheckout', () => {
  it('resolves with the signed payment', async () => {
    installFakeRazorpay();
    const result = openRazorpayCheckout(options);
    await Promise.resolve();
    modal!.succeed();
    await expect(result).resolves.toMatchObject({ razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1' });
  });

  it('keeps the modal open after a failed attempt so a retry can still succeed', async () => {
    installFakeRazorpay();
    const result = openRazorpayCheckout(options);
    await Promise.resolve();
    modal!.fail('Card declined.');
    modal!.succeed();
    await expect(result).resolves.toMatchObject({ razorpay_payment_id: 'pay_1' });
  });

  it('reports the last failure when the customer gives up', async () => {
    installFakeRazorpay();
    const result = openRazorpayCheckout(options);
    await Promise.resolve();
    modal!.fail('Card declined.');
    modal!.close();
    await expect(result).rejects.toThrow('Card declined. No money was taken.');
  });

  it('treats closing the modal without trying as a dismissal, not an error', async () => {
    installFakeRazorpay();
    const result = openRazorpayCheckout(options);
    await Promise.resolve();
    modal!.close();
    await expect(result).rejects.toBeInstanceOf(RazorpayCheckoutDismissed);
  });
});
