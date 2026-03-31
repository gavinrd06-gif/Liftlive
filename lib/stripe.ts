import { Linking } from 'react-native';
import { supabase } from './supabase';

export async function openStripeCheckout(
  priceId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Calls a Supabase Edge Function that creates a Stripe Checkout session.
    // Deploy /supabase/functions/create-checkout/index.ts with the Stripe SDK.
    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: {
        priceId,
        userId,
        successUrl: 'liftlive://plans?session=success',
        cancelUrl: 'liftlive://plans?session=cancelled',
      },
    });

    if (error) throw new Error(error.message);
    if (!data?.url) throw new Error('No checkout URL returned');

    const supported = await Linking.canOpenURL(data.url);
    if (!supported) throw new Error('Cannot open checkout URL');

    await Linking.openURL(data.url);
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Checkout failed',
    };
  }
}

export async function getSubscriptionStatus(userId: string): Promise<{
  planId?: string;
  planName?: string;
  status?: string;
  currentPeriodEnd?: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('get-subscription', {
      body: { userId },
    });
    if (error) return {};
    return data ?? {};
  } catch {
    return {};
  }
}

export async function openCustomerPortal(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('customer-portal', {
      body: {
        userId,
        returnUrl: 'liftlive://profile',
      },
    });

    if (error) throw new Error(error.message);
    if (!data?.url) throw new Error('No portal URL returned');

    await Linking.openURL(data.url);
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Portal unavailable',
    };
  }
}
