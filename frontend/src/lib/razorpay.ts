import type { CreateOrderResponse } from '@/types/billing';

export type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type RazorpayFailureResponse = {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
  theme?: {
    color?: string;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: RazorpayFailureResponse) => void) => void;
};

type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let checkoutPromise: Promise<RazorpayConstructor> | null = null;

function loadCheckoutScript(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (checkoutPromise) return checkoutPromise;

  checkoutPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error('Razorpay checkout failed to load'));
      });
      existing.addEventListener('error', () => reject(new Error('Razorpay checkout failed to load')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = '1';
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay);
      else reject(new Error('Razorpay checkout failed to load'));
    };
    script.onerror = () => reject(new Error('Razorpay checkout failed to load'));
    document.body.appendChild(script);
  });

  return checkoutPromise;
}

export async function loadRazorpayCheckout(): Promise<void> {
  await loadCheckoutScript();
}

export async function openRazorpayCheckout(input: {
  order: CreateOrderResponse;
  keyId?: string;
  prefill?: RazorpayOptions['prefill'];
  onSuccess: (response: RazorpaySuccessResponse) => void | Promise<void>;
  onDismiss?: () => void | Promise<void>;
  onFailed?: (response: RazorpayFailureResponse) => void | Promise<void>;
}): Promise<void> {
  const Razorpay = await loadCheckoutScript();
  let succeeded = false;

  const checkout = new Razorpay({
    key: input.order.razorpay_key_id || input.keyId || '',
    amount: input.order.amount_paise,
    currency: input.order.currency || 'INR',
    name: 'Infralyze',
    description: input.order.plan_name,
    order_id: input.order.razorpay_order_id,
    prefill: input.prefill,
    handler: (response) => {
      succeeded = true;
      void input.onSuccess(response);
    },
    modal: {
      ondismiss: () => {
        if (succeeded) return;
        void input.onDismiss?.();
      },
    },
    theme: {
      color: '#0b1b4a',
    },
  });

  checkout.on('payment.failed', (response) => {
    if (succeeded) return;
    void input.onFailed?.(response);
  });

  checkout.open();
}
