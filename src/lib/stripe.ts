import { loadStripe } from '@stripe/stripe-js';

export function getStripe(publishableKey: string) {
  return loadStripe(publishableKey);
}
