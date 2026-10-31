# Dashboard request recovery — 31 October 2026

An actual iPhone user reported the dashboard error telling them to check their connection despite working Wi-Fi. The prior page used the same generic error screen for every summary failure, including session, rate-limit and server errors. Refreshing the whole page supplied no diagnostic reference.

## Change

- Distinguish HTTP 401, 403, 429, 5xx, a device-reported offline state, and a request with no server response.
- Show only the HTTP status and a validated Vercel request reference when available. Raw server exceptions, URLs, request headers and cookies are not displayed.
- Refetch the dashboard in place instead of reloading every page request. Disable the action while refetching.
- Offer the existing logout/fresh-login flow for an unverifiable session. Do not automatically sign users out on a temporary service failure.
- Keep previously loaded figures during transient refresh failures, clearly marked as potentially out of date. Never render those figures for 401/403 responses.
- Automatically retry transient summary failures once; do not repeat 4xx requests after the API client's existing authentication refresh handling.
- Give other callers of the shared error screen neutral default advice rather than assuming an internet problem.

## Evidence and limits

Public read-only checks: frontend /api/health and direct backend /health returned healthy with Redis connected. Unauthenticated /api/dashboard/summary, /api/auth/me and direct /dashboard/summary returned expected 401 JSON responses. The public compiled API client uses /api, so the live deployment does not send these calls to an obviously cross-site API base.

The retained 30-minute error logs did not reveal a dashboard exception. The first one-hour query failed due the plan's retention window and was corrected to 30 minutes; that first failure is not evidence of missing logs. The broader retained backend logs showed startup dependencies, not the failing signed-in dashboard response. A legacy observability-schema endpoint was unavailable. No live account session or database credentials were accessed.

Independent checks: 34 frontend regressions, TypeScript and changed-file lint pass. Eight new checks cover error classification, bounded retries, request-reference validation, in-place recovery, explicit sign-in recovery and retaining stale data only for transient failures.

The original iPhone request's status and root cause remain unconfirmed. This change corrects the misleading message and adds recovery/diagnostics; it is not evidence that the underlying backend or device failure is resolved. Real-device and signed-in acceptance still require the user. Ask for the exact new title, HTTP status and request reference if it recurs, without passwords, tokens or cookies.
