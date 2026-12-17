import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  fetchBuildings,
  fetchRetrofits,
  predictRetrofits,
  requestJson,
  resetRetrofits,
  runRequest
} from "@/api";

// Replaces `fetch` by a mock that resolves with the given response.
function mockFetch(response: Partial<Response> | Response) {
  const fetchMock = vi.fn(async () => response as Response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function jsonResponse(body: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(body), init);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("requestJson", () => {
  it("rejects with an ApiError on a non-ok response with an unreadable body", async () => {
    // The shape from the issue: no body that could be parsed.
    mockFetch({ ok: false, status: 500 });

    const error: unknown = await requestJson("api/predict/").catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 500,
      message: expect.stringContaining("500")
    });
  });

  it("does not try to parse an empty error body as data", async () => {
    mockFetch(new Response("", { status: 502, statusText: "Bad Gateway" }));

    await expect(requestJson("api/predict/")).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      detail: "Bad Gateway"
    });
  });

  it("reports the detail that the backend sends", async () => {
    mockFetch(jsonResponse({ detail: "Unknown building" }, { status: 422 }));

    await expect(requestJson("api/predict/")).rejects.toMatchObject({
      status: 422,
      detail: "Unknown building",
      message: "422 Unknown building"
    });
  });

  it("stringifies a structured detail", async () => {
    mockFetch(jsonResponse({ detail: [{ msg: "bad" }] }, { status: 422 }));

    await expect(requestJson("api/predict/")).rejects.toMatchObject({
      detail: '[{"msg":"bad"}]'
    });
  });

  it("rejects with an ApiError when the request itself fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      })
    );

    await expect(requestJson("api/predict/")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      detail: "Failed to fetch"
    });
  });

  it("rejects when a successful response is not JSON", async () => {
    mockFetch(new Response("<html>oops</html>", { status: 200 }));

    await expect(requestJson("api/buildings/")).rejects.toBeInstanceOf(
      ApiError
    );
  });

  it("returns a plain JSON object as is", async () => {
    mockFetch(jsonResponse({ type: "FeatureCollection", features: [] }));

    await expect(requestJson("api/buildings/")).resolves.toEqual({
      type: "FeatureCollection",
      features: []
    });
  });

  it("parses a double-encoded JSON string", async () => {
    // The backend currently sends a JSON string inside the JSON.
    const collection = { type: "FeatureCollection", features: [] };
    mockFetch(jsonResponse(JSON.stringify(collection)));

    await expect(requestJson("api/buildings/")).resolves.toEqual(collection);
  });

  it("returns null for a null body", async () => {
    mockFetch(jsonResponse(null));

    await expect(requestJson("api/reset/")).resolves.toBeNull();
  });
});

describe("endpoints", () => {
  it("fetchRetrofits requests the retrofits of the user", async () => {
    const fetchMock = mockFetch(jsonResponse({ "1": { retrofit: {} } }));

    await expect(fetchRetrofits("abc def")).resolves.toEqual({
      "1": { retrofit: {} }
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "api/retrofits/?user_id=abc%20def",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("fetchBuildings posts the square, in both response encodings", async () => {
    const collection = { type: "FeatureCollection", features: [] };
    const outline = [
      [4.1, 51.9],
      [4.2, 51.9],
      [4.2, 52.0],
      [4.1, 51.9]
    ];

    const plain = mockFetch(jsonResponse(collection));
    await expect(fetchBuildings("u1", outline, 7)).resolves.toEqual(collection);
    expect(plain).toHaveBeenCalledWith(
      "api/buildings/?user_id=u1",
      expect.objectContaining({ method: "POST" })
    );
    const [, init] = plain.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({
      coordinates: outline,
      square_id: 7
    });

    mockFetch(jsonResponse(JSON.stringify(collection)));
    await expect(fetchBuildings("u1", outline, 7)).resolves.toEqual(collection);
  });

  it("predictRetrofits posts the request, in both response encodings", async () => {
    const prediction = { "5": { retrofit: { passive: { name: "shallow" } } } };
    const request = {
      buildings: [5],
      r_package: { name: null, values: {} },
      r_active: [],
      square_id: 2
    };

    const plain = mockFetch(jsonResponse(prediction));
    await expect(predictRetrofits("u1", request)).resolves.toEqual(prediction);
    const [url, init] = plain.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("api/predict/?user_id=u1");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual(request);

    mockFetch(jsonResponse(JSON.stringify(prediction)));
    await expect(predictRetrofits("u1", request)).resolves.toEqual(prediction);
  });

  it("resetRetrofits resolves with null", async () => {
    mockFetch(jsonResponse(null));
    await expect(resetRetrofits("u1")).resolves.toBeNull();
  });

  it("surfaces a failing endpoint as an ApiError", async () => {
    mockFetch({ ok: false, status: 500 });
    await expect(fetchBuildings("u1", [], 1)).rejects.toBeInstanceOf(ApiError);
  });
});

describe("runRequest", () => {
  it("returns the data of a successful request without notifying", async () => {
    const notify = vi.fn();
    const result = await runRequest("Loading", async () => 42, notify);

    expect(result).toEqual({ ok: true, data: 42 });
    expect(notify).not.toHaveBeenCalled();
  });

  it("reports a null body as a success", async () => {
    const result = await runRequest("Reset", async () => null, vi.fn());
    expect(result).toEqual({ ok: true, data: null });
  });

  it("notifies the user about a failure, instead of returning no data", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch({ ok: false, status: 500 });
    const notify = vi.fn();

    const result = await runRequest(
      "Loading buildings",
      () => fetchBuildings("u1", [], 1),
      notify
    );

    expect(result).toEqual({ ok: false });
    expect(notify).toHaveBeenCalledOnce();
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining("Loading buildings failed: 500"),
      "negative"
    );
  });
});
