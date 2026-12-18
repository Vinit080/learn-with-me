import { createContext, useContext, type ReactNode } from 'react';
import {
  useActivePlanLive,
  type ActivePlanState,
} from '@/hooks/useActivePlan';
import {
  usePlanWorkspaceStateLive,
  type PlanWorkspaceState,
} from '@/hooks/usePlanWorkspaceState';

interface CombinedPlanContextValue {
  activePlanState: ActivePlanState;
  workspaceState: PlanWorkspaceState;
}

const PlanWorkspaceContext = createContext<CombinedPlanContextValue | null>(null);

export function PlanWorkspaceProvider({ children }: { children: ReactNode }) {
  const activePlanState = useActivePlanLive();
  const workspaceState = usePlanWorkspaceStateLive(
    activePlanState.activePlan?.plan_id ?? null,
  );

  return (
    <PlanWorkspaceContext.Provider value={{ activePlanState, workspaceState }}>
      {children}
    </PlanWorkspaceContext.Provider>
  );
}

export function useSharedActivePlanContext(): ActivePlanState | null {
  return useContext(PlanWorkspaceContext)?.activePlanState ?? null;
}

export function useSharedWorkspaceContext(planId: string | null): PlanWorkspaceState | null {
  const ctx = useContext(PlanWorkspaceContext);
  if (!ctx) return null;
  if ((ctx.activePlanState.activePlan?.plan_id ?? null) !== planId) return null;
  return ctx.workspaceState;
}
