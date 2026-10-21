export const ADMIN_USERS_PAGE_SIZE = 20;

export const ADMIN_KEYS = {
  USERS: ["adminUsers"],
  USER_SUMMARY: ["adminUserSummary"],
} as const;

export const ROLE_LABELS = {
  user: "Household",
  admin: "Admin",
} as const;

export const ADMIN_LOGIN_ROUTE = "/admin/login";
