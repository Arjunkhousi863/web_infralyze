import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/context/auth-context';
import { PermissionsProvider } from '@/context/permissions-context';
import { PlanAccessProvider } from '@/context/plan-access-context';
import { ToastProvider } from '@/components/ui/toast';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <PermissionsProvider>
            <PlanAccessProvider>{children}</PlanAccessProvider>
          </PermissionsProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
