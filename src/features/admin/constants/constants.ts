export const ADMIN_USERS_PAGE_SIZE = 20;

export const ADMIN_KEYS = {
  USERS: ["adminUsers"],
  USER_SUMMARY: ["adminUserSummary"],
  CONTENT: ["adminContent"],
  CONTENT_SUMMARY: ["adminContentSummary"],
  PRESETS: ["adminAppliancePresets"],
  RATES: ["adminElectricityRates"],
  HOUSEHOLD: ["adminHousehold"],
  REPORT: ["adminReport"],
  REPORT_OPTIONS: ["adminReportOptions"],
  SUBSCRIBER_REPORT: ["adminSubscriberReport"],
  SUBSCRIPTION_OVERVIEW: ["adminSubscriptionOverview"],
  CURRENT_PLANS: ["adminCurrentPlans"],
  SYSTEM_SETTINGS: ["adminSystemSettings"],
  SYSTEM_OVERVIEW: ["adminSystemOverview"],
  AUDIT_LOG: ["adminAuditLog"],
  SUPPORT_SUMMARY: ["adminSupportSummary"],
  SUPPORT_TICKETS: ["adminSupportTickets"],
  SUPPORT_TICKET: ["adminSupportTicket"],
} as const;

export const CONTENT_TYPE_LABELS = {
  tip: { singular: "Tip", plural: "Energy-saving tips", tab: "Tips" },
  faq: { singular: "Question", plural: "FAQs", tab: "FAQs" },
  announcement: {
    singular: "Announcement",
    plural: "Announcements",
    tab: "Announcements",
  },
} as const;

/** Maximum lengths per content type, matching the backend rules */
export const CONTENT_LIMITS = {
  tip: { title: 120, body: 1000 },
  faq: { title: 200, body: 2000 },
  announcement: { title: 120, body: 500 },
} as const;

export const ROLE_LABELS = {
  user: "Household",
  admin: "Admin",
} as const;

export const ADMIN_LOGIN_ROUTE = "/admin/login";
