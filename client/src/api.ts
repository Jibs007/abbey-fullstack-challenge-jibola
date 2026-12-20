export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

export async function api<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const offline = new ApiError(0, 'OFFLINE', 'Could not reach Mirror. Check that the server is running and try again.');
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw offline;
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => {
    throw offline; // the dev proxy answers with plain text when the API is down
  });
  if (!res.ok) throw new ApiError(res.status, data.error.code, data.error.message, data.error.field);
  return data;
}
