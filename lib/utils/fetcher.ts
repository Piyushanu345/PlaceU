export class ClientApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Typed fetch for our `{ data } | { error }` API contract. */
export async function api<T>(url: string, init?: Omit<RequestInit, "body"> & { body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  let json: { data?: T; error?: { code: string; message: string } } = {};
  try {
    json = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok || json.error) {
    if (res.status === 401 && typeof window !== "undefined") window.location.href = "/login";
    throw new ClientApiError(res.status, json.error?.code ?? "error", json.error?.message ?? "Something went wrong. Please try again.");
  }
  return json.data as T;
}
