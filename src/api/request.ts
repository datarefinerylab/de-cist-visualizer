export type RequestResult<T> = { ok: true; data: T } | { ok: false };

// Runs a backend request and reports a failure to the user, so that a failed request never looks like an empty response.
// On failure `notify` is called with a message that includes the reason (for an `ApiError` the status), the error is
// logged, and `ok` is false.
// NOTE: A successful body can itself be `null` (e.g. `/api/reset/`), so success is reported via `ok`, not via the data.
export async function runRequest<T>(
  what: string,
  request: () => Promise<T>,
  notify: (message: string, color: string) => void
): Promise<RequestResult<T>> {
  try {
    return { ok: true, data: await request() };
  } catch (err) {
    console.error(`${what} failed`, err);
    notify(
      `${what} failed: ${err instanceof Error ? err.message : String(err)}`,
      "negative"
    );
    return { ok: false };
  }
}
