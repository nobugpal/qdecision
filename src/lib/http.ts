export async function fetchJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });

  const payload = (await response.json()) as T & { error?: string; requestId?: string };
  if (!response.ok) {
    throw new Error(payload.error ? `${payload.error}${payload.requestId ? ` [requestId: ${payload.requestId}]` : ""}` : "Request failed");
  }

  return payload;
}
