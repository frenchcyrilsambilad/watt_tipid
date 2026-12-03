import { apiClient } from "@/shared/api";
import {
  CheckoutInput,
  CheckoutSession,
  DemoActivationInput,
  DemoCancelInput,
  DemoHistory,
  DemoPlan,
  DemoReceipt,
  PlanCreateInput,
  PlanUpdateInput,
  SubscriptionState,
} from "../types";

export const subscriptionService = {
  async getPlans(): Promise<DemoPlan[]> {
    const response = await apiClient.get<DemoPlan[]>("/subscriptions/plans");
    return response.data;
  },

  async getMine(): Promise<SubscriptionState> {
    const response = await apiClient.get<SubscriptionState>("/subscriptions/me");
    return response.data;
  },

  async getHistory(offset = 0, limit = 20): Promise<DemoHistory> {
    const response = await apiClient.get<DemoHistory>("/subscriptions/history", {
      params: { offset, limit },
    });
    return response.data;
  },

  async activate(data: DemoActivationInput): Promise<DemoReceipt> {
    const response = await apiClient.post<DemoReceipt>("/subscriptions/demo/activate", data);
    return response.data;
  },

  async cancel(data: DemoCancelInput): Promise<DemoReceipt> {
    const response = await apiClient.post<DemoReceipt>("/subscriptions/demo/cancel", data);
    return response.data;
  },
};

/** PayMongo Hosted Checkout. Access changes only after the backend verifies the payment. */
export const checkoutService = {
  async start(data: CheckoutInput): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>("/subscriptions/checkout", data);
    return response.data;
  },

  /** The household's open checkout in this payment mode, or null */
  async getOpen(): Promise<CheckoutSession | null> {
    const response = await apiClient.get<CheckoutSession | null>("/subscriptions/checkout");
    return response.data ?? null;
  },

  async get(id: string): Promise<CheckoutSession> {
    const response = await apiClient.get<CheckoutSession>(`/subscriptions/checkout/${encodeURIComponent(id)}`);
    return response.data;
  },

  async cancel(id: string): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>(
      `/subscriptions/checkout/${encodeURIComponent(id)}/cancel`,
    );
    return response.data;
  },

  /** Test mode simulator only: a listed test card, or a GCash/Maya test authorization */
  async simulatePayment(
    id: string,
    payment: { method: "card"; card_number: string } | { method: "gcash" | "paymaya"; outcome: "paid" | "failed" },
  ): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>(
      `/subscriptions/checkout/${encodeURIComponent(id)}/simulate-payment`,
      payment,
    );
    return response.data;
  },
};

export const adminSubscriptionService = {
  async getPlans(): Promise<DemoPlan[]> {
    const response = await apiClient.get<DemoPlan[]>("/admin/subscriptions/plans");
    return response.data;
  },

  async createPlan(data: PlanCreateInput): Promise<DemoPlan> {
    const response = await apiClient.post<DemoPlan>("/admin/subscriptions/plans", data);
    return response.data;
  },

  async updatePlan(code: string, data: PlanUpdateInput): Promise<DemoPlan> {
    const response = await apiClient.put<DemoPlan>(`/admin/subscriptions/plans/${code}`, data);
    return response.data;
  },
};
