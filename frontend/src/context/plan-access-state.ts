import { createContext } from 'react';
import type { UserAccessSummary } from '@/types/billing';

export type PlanAccessContextValue = {
  access: UserAccessSummary | null;
  ready: boolean;
  lockedSections: string[];
  unlockedSections: string[];
  isSectionLocked: (section: string) => boolean;
  refresh: () => Promise<void>;
};

export const PlanAccessContext = createContext<PlanAccessContextValue | null>(null);
