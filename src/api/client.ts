// A thin wrapper around `fetch` that checks `res.ok` and throws a typed error on failure.

export class ApiError extends Error {
  // The HTTP status, or 0 if no response was received (e.g. a network failure).
  readonly status: number;
  // What the backend said was wrong, or the status text.
  readonly detail: string;

  constructor(status: number, detail: string, options?: ErrorOptions) {
    super((status ? `${status} ${detail}` : detail).slice(0, 300), options);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

// Reads the reason of a failed request from the response. FastAPI sends `{ detail: ... }`.
async function readErrorDetail(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    const detail =
      (body && typeof body === "object" && "detail" in body
        ? body.detail
        : undefined) ?? body;
    return typeof detail === "string" ? detail : JSON.stringify(detail);
  } catch {
    // The error body is not JSON, the status text is all there is.
    return res.statusText || "Request failed";
  }
}

// Performs a request and returns the parsed JSON body. Rejects with an `ApiError` if the request fails, the status is
// not ok, or the body is not JSON.
// NOTE: The backend currently sends GeoJSON as a JSON-encoded string inside the JSON body (double encoded), and will
//       send plain objects in the future. Both are supported: a string body is parsed once more.
export async function requestJson<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    throw new ApiError(0, err instanceof Error ? err.message : String(err), {
      cause: err
    });
  }

  if (!res.ok) {
    throw new ApiError(res.status, await readErrorDetail(res));
  }

  try {
    const body: unknown = await res.json();
    return (typeof body === "string" ? JSON.parse(body) : body) as T;
  } catch (err) {
    throw new ApiError(res.status, "The response is not valid JSON", {
      cause: err
    });
  }
}
