import { useContext } from 'react';
import { PlanAccessContext } from '@/context/plan-access-state';

export function usePlanAccess() {
  const value = useContext(PlanAccessContext);
  if (!value) throw new Error('usePlanAccess must be used inside PlanAccessProvider');
  return value;
}
