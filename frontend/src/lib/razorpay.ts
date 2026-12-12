import type { CreateOrderResponse } from '@/types/billing';

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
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

export async function openRazorpayCheckout(input: {
  order: CreateOrderResponse;
  prefill?: RazorpayOptions['prefill'];
  onSuccess: (response: RazorpaySuccessResponse) => void;
  onDismiss?: () => void;
}): Promise<void> {
  const Razorpay = await loadCheckoutScript();
  const checkout = new Razorpay({
    key: input.order.razorpay_key_id,
    amount: input.order.amount_paise,
    currency: input.order.currency || 'INR',
    name: 'Infralyze',
    description: input.order.plan_name,
    order_id: input.order.razorpay_order_id,
    prefill: input.prefill,
    handler: input.onSuccess,
    modal: {
      ondismiss: input.onDismiss,
    },
    theme: {
      color: '#0b1b4a',
    },
  });
  checkout.open();
}
