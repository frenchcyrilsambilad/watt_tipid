import { getAxiosErrorMessage } from "@/shared/utils/error";

/** A readable message for a failed admin form submission */
export const toFormErrorText = (error: unknown): string | null => {
  if (!error) return null;
  const message = getAxiosErrorMessage(error);
  // FastAPI validation errors arrive as a list rather than a sentence
  return typeof message === "string"
    ? message
    : "Please check the form and try again.";
};
