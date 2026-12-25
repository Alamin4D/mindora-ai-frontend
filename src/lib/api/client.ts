import { env, getApiEndpoint } from "@/lib/env";
import type { StreamChunk } from "@/lib/api/types";

const TOKEN_STORAGE_KEY = "mindora_access_token";
const REFRESH_TOKEN_STORAGE_KEY = "mindora_refresh_token";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      details?: unknown;
      isNetworkError?: boolean;
    } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? 0;
    this.code = options.code ?? "UNKNOWN_ERROR";
    this.details = options.details;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(getApiEndpoint("/auth/refresh"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          setStoredToken(null);
          setStoredRefreshToken(null);
          return null;
        }
        const data = (await res.json()) as {
          accessToken?: string;
          refreshToken?: string;
        };
        if (data.accessToken) {
          setStoredToken(data.accessToken);
          if (data.refreshToken) {
            setStoredRefreshToken(data.refreshToken);
          }
          return data.accessToken;
        }
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let message = `Request failed with status ${response.status}`;
  let code = `HTTP_${response.status}`;
  let details: unknown;

  try {
    const data = await response.json();
    if (typeof data?.detail === "string") {
      message = data.detail;
    } else if (typeof data?.message === "string") {
      message = data.message;
    }
    if (typeof data?.code === "string") {
      code = data.code;
    }
    details = data;
  } catch {
    // Response body is not JSON
  }

  return new ApiError(message, {
    status: response.status,
    code,
    details,
  });
}

export const apiClient = {
  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, headers, skipAuth, ...rest } = options;
    const url = getApiEndpoint(path);

    const requestHeaders = new Headers(headers);
    if (!(body instanceof FormData) && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }

    if (!skipAuth) {
      const token = getStoredToken();
      if (token) {
        requestHeaders.set("Authorization", `Bearer ${token}`);
      }
    }

    let response: Response;
    try {
      response = await fetch(url, {
        ...rest,
        headers: requestHeaders,
        body:
          body === undefined
            ? undefined
            : body instanceof FormData
              ? body
              : JSON.stringify(body),
      });
    } catch (err) {
      throw new ApiError(
        `Unable to reach the Mindora backend at ${env.apiUrl}. Ensure the backend server is running and CORS is configured.`,
        {
          code: "BACKEND_UNREACHABLE",
          details: err,
          isNetworkError: true,
        }
      );
    }

    if (response.status === 401 && !skipAuth) {
      const newToken = await tryRefreshAccessToken();
      if (newToken) {
        requestHeaders.set("Authorization", `Bearer ${newToken}`);
        response = await fetch(url, {
          ...rest,
          headers: requestHeaders,
          body:
            body === undefined
              ? undefined
              : body instanceof FormData
                ? body
                : JSON.stringify(body),
        });
      }
    }

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  },

  /**
   * Streams SSE (`data: {...}`) or NDJSON chunks from a backend AI endpoint.
   * Never calls third-party AI APIs directly from the browser.
   */
  async stream(
    path: string,
    body: unknown,
    onChunk: (chunk: StreamChunk) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const url = getApiEndpoint(path);
    const headers = new Headers({
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    });

    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return;
      }
      throw new ApiError(
        `Unable to connect to AI streaming endpoint at ${env.apiUrl}. Ensure the backend server is running.`,
        {
          code: "STREAM_UNREACHABLE",
          details: err,
          isNetworkError: true,
        }
      );
    }

    if (response.status === 401) {
      const newToken = await tryRefreshAccessToken();
      if (newToken) {
        headers.set("Authorization", `Bearer ${newToken}`);
        response = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal,
        });
      }
    }

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    if (!response.body) {
      throw new ApiError("Streaming response body is empty.", {
        code: "EMPTY_STREAM",
      });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;

          const payload = line.startsWith("data:")
            ? line.slice(5).trim()
            : line;

          if (payload === "[DONE]") {
            onChunk({ type: "done" });
            return;
          }

          try {
            const parsed = JSON.parse(payload) as StreamChunk;
            onChunk(parsed);
          } catch {
            // Fallback for plain text token streams
            onChunk({ type: "token", content: payload });
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  },
};
