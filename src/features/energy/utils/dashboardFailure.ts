import { isAxiosError } from "axios";

export function dashboardFailure(error: unknown, online?: boolean) {
  const response = isAxiosError(error) ? error.response : undefined;
  const status = response?.status;
  const requestId = response?.headers?.["x-vercel-id"];
  const safeId = typeof requestId === "string" && /^[a-zA-Z0-9:._-]{1,200}$/.test(requestId)
    ? requestId : undefined;
  const reference = status
    ? `HTTP ${status}${safeId ? ` · Request ${safeId}` : ""}`
    : undefined;
  const common = { reference, signIn: false, accessDenied: false };

  if (status === 401) return { ...common, signIn: true, accessDenied: true,
    title: "Please sign in again",
    description: "Your dashboard session could not be verified. Sign in again to reconnect your account." };
  if (status === 403) return { ...common, accessDenied: true,
    title: "Dashboard access unavailable",
    description: "The service refused access to this account. If this continues, contact WattTipid support with the reference below." };
  if (status === 429) return { ...common,
    title: "Too many requests",
    description: "WattTipid is temporarily limiting requests. Wait a minute, then try again." };
  if (status && status >= 500) return { ...common,
    title: "Dashboard service unavailable",
    description: "The service could not load your overview. Try again in a moment. If it continues, share the reference below with WattTipid support." };
  if (!response && online === false) return { ...common,
    title: "Your device reports it is offline",
    description: "Reconnect your device, then try loading the dashboard again." };
  if (error && !response) return { ...common,
    title: "Dashboard request did not complete",
    description: "The app could not get a response from its service. Your Wi-Fi may still be working. Try again; if it continues, tell WattTipid support which device and browser you used." };
  return { ...common, title: "Couldn't load your dashboard",
    description: "Try loading the overview again. If it continues, share any reference below with WattTipid support." };
}

/** Authentication already refreshes once in the API client. Do not repeat 4xx requests. */
export function retryDashboardRequest(failureCount: number, error: unknown): boolean {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return failureCount < 1 && (!status || status >= 500);
}
