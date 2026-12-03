import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { ADMIN_KEYS } from "../constants/constants";

export interface PaymentTotals {
  payments: number;
  amount_centavos: number;
  /** Confirmed live payments only; test amounts are never revenue */
  revenue_centavos: number;
}

export interface SubscriptionOverview {
  mode: "test" | "live";
  generated_at: string;
  households: number;
  by_plan: { free: number; standard: number; premium: number };
  paying_subscribers: number;
  expiring_within_7_days: number;
  /** First day of the current Philippine month, YYYY-MM-DD */
  month_start: string;
  this_month: PaymentTotals;
  all_time: PaymentTotals;
}

export interface CurrentPlan {
  user_id: string;
  plan_code: "free" | "standard" | "premium" | string;
  plan_name: string;
  period_end: string | null;
  days_remaining: number;
}

export const adminSubscriptionService = {
  async getOverview(): Promise<SubscriptionOverview> {
    const response = await apiClient.get<SubscriptionOverview>("/admin/subscriptions/overview");
    return response.data;
  },

  async getCurrentPlans(userIds: string[]): Promise<CurrentPlan[]> {
    const response = await apiClient.get<CurrentPlan[]>("/admin/subscriptions/current", {
      params: { user_ids: userIds.join(",") },
    });
    return response.data;
  },
};

/** Households on each plan now and confirmed payments this month and in total */
export const useSubscriptionOverview = () => {
  const query = useQuery({
    queryKey: ADMIN_KEYS.SUBSCRIPTION_OVERVIEW,
    queryFn: () => adminSubscriptionService.getOverview(),
  });
  return { overview: query.data, isLoading: query.isLoading, error: query.error };
};

/** Current plan of each listed account, keyed by user id; empty while loading or on error */
export const useCurrentPlans = (userIds: string[]) => {
  const ids = [...new Set(userIds)].slice(0, 100);
  const query = useQuery({
    queryKey: [...ADMIN_KEYS.CURRENT_PLANS, ids],
    queryFn: () => adminSubscriptionService.getCurrentPlans(ids),
    enabled: ids.length > 0,
  });
  const plans: Record<string, CurrentPlan> = {};
  for (const plan of query.data ?? []) plans[plan.user_id] = plan;
  return { plans, isLoading: query.isLoading, error: query.error };
};
