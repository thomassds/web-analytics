'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  MySubscription,
  getMySubscription,
  isActiveSubscription,
} from '@/lib/api';
import { useAuth } from './AuthProvider';

interface SubscriptionContextValue {
  subscription: MySubscription | null;
  isSubscribed: boolean;
  ready: boolean; // já resolveu o status (evita piscar paywall)
  refresh: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error('useSubscription deve ser usado dentro de <SubscriptionProvider>');
  }
  return ctx;
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const [subscription, setSubscription] = useState<MySubscription | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setSubscription(null);
      setReady(true);
      return;
    }
    try {
      setSubscription(await getMySubscription());
    } catch {
      setSubscription(null);
    } finally {
      setReady(true);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    setReady(false);
    refresh();
  }, [authReady, refresh]);

  return (
    <SubscriptionContext.Provider
      value={{
        subscription,
        isSubscribed: isActiveSubscription(subscription),
        ready,
        refresh,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}
