import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { authService } from '@/services/auth.service';

export function useLoginHistory() {
  const { status } = useAuth();
  return useQuery({
    queryKey: ['login-history'],
    queryFn: () => authService.loginHistory(),
    enabled: status === 'authenticated',
  });
}
