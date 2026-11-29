// Copy this file into your Vite app (for example: src/api.js).
const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export async function api(path, { method = "GET", body, headers = {} } = {}) {
  const isFormData = body instanceof FormData;
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(body != null && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body == null ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
