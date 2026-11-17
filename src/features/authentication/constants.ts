export const AUTH_ENDPOINTS = {
  REGISTER: "/auth/register",
  LOGIN: "/auth/login",
  PASSWORD_RESET_REQUEST: "/auth/password-reset/request",
  PASSWORD_RESET_CONFIRM: "/auth/password-reset/confirm",
} as const;

/** The backend accepts one reset email per address per minute; later requests are quietly ignored */
export const PASSWORD_RESET_RESEND_SECONDS = 60;

export const AUTH_KEYS = {
  ME: ["authMe"],
} as const;
