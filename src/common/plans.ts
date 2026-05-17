export enum Plan {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

export const PLAN_DAILY_LIMITS: Record<Plan, number> = {
  [Plan.FREE]: 3,
  [Plan.PRO]: 100,
  [Plan.ENTERPRISE]: Infinity,
};
