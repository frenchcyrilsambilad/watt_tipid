import { isAxiosError } from "axios";

export interface DemoAttempt<T> {
  identity: string;
  input: T;
}

/** Preserve the entire confirmed payload across uncertain outcomes, including its versions. */
export function getDemoAttempt<T>(
  previous: DemoAttempt<T> | null,
  identity: string,
  create: () => T,
): DemoAttempt<T> {
  return previous?.identity === identity ? previous : { identity, input: create() };
}

/** A lost response or server failure can happen after the database committed. */
export function shouldRetainDemoRequest(error: unknown): boolean {
  if (!isAxiosError(error) || !error.response) return true;
  return error.response.status >= 500 || error.response.status === 408;
}

/** A conflict or retired plan requires fresh catalogue/state data before a new confirmation. */
export function needsSubscriptionReload(error: unknown): boolean {
  return isAxiosError(error) && (error.response?.status === 409 || error.response?.status === 404);
}
