import type { AxiosError } from "axios";

export type ResetField = "code" | "newPassword" | "confirmPassword";

export interface ResetProblem {
  /** Shown above the form */
  form: string | null;
  /** Shown under a field */
  fields: Partial<Record<ResetField, string>>;
  /** The code can't be used again, so the boxes are emptied */
  clearCode: boolean;
}

interface ValidationIssue {
  loc?: (string | number)[];
  msg?: string;
}

type ApiError = AxiosError<{ detail?: string | ValidationIssue[] }>;

export const RESET_RATE_LIMITED = "Too many attempts. Wait a minute, then try again.";
export const RESET_OFFLINE = "Couldn't reach WattTipid. Check your connection and try again.";
export const RESET_CODE_REJECTED =
  "That code didn't work. It may be mistyped, expired or already used. Check the newest email, or send a new code.";

const FIELD_BY_NAME: Record<string, ResetField> = {
  code: "code",
  new_password: "newPassword",
  confirm_password: "confirmPassword",
};

const statusOf = (error: unknown) => (error as ApiError)?.response?.status;
const detailText = (error: unknown) => {
  const detail = (error as ApiError)?.response?.data?.detail;
  return typeof detail === "string" ? detail : null;
};

/** Why sending a reset code failed. The backend answers 202 for every address, so this is only rate limits and outages. */
export function describeResetRequestError(error: unknown): string | null {
  if (!error) return null;
  const status = statusOf(error);
  if (status === undefined) return RESET_OFFLINE;
  if (status === 429) return RESET_RATE_LIMITED;
  if (status === 422) return "Enter a valid email address.";
  return detailText(error) ?? "Couldn't send a code. Try again in a minute.";
}

/** Why setting the new password failed, split into a form message and field messages */
export function describeResetConfirmError(error: unknown): ResetProblem {
  const problem: ResetProblem = { form: null, fields: {}, clearCode: false };
  const status = statusOf(error);
  if (status === undefined) return { ...problem, form: RESET_OFFLINE };
  if (status === 429) return { ...problem, form: RESET_RATE_LIMITED };
  if (status === 400) return { ...problem, form: RESET_CODE_REJECTED, clearCode: true };

  const detail = (error as ApiError).response?.data?.detail;
  if (status === 422 && Array.isArray(detail)) {
    for (const issue of detail) {
      // Pydantic prefixes custom messages with "Value error, "
      const message = (issue.msg ?? "").replace(/^Value error,\s*/i, "");
      const field = FIELD_BY_NAME[String(issue.loc?.at(-1))];
      if (/do not match/i.test(message)) problem.fields.confirmPassword = "Passwords don't match.";
      else if (field === "code") problem.fields.code = "Enter the 6-digit code from the email.";
      else if (field && message) problem.fields[field] ??= message.endsWith(".") ? message : `${message}.`;
      else problem.form ??= "Check the details below and try again.";
    }
    if (!problem.form && Object.keys(problem.fields).length === 0) {
      problem.form = "Check the details below and try again.";
    }
    return problem;
  }
  return { ...problem, form: detailText(error) ?? "Couldn't reset your password. Try again." };
}
