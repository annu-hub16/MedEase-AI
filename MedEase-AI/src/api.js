const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function notifySessionExpired(path, response) {
  const isAuthEndpoint = path.startsWith("/auth/");
  if (response.status === 401 && !isAuthEndpoint && typeof window !== "undefined") {
    window.dispatchEvent(new Event("medease:unauthorized"));
  }
}

async function readError(response) {
  const data = await response.json().catch(() => ({}));
  return data.error || `Request failed (${response.status})`;
}

export async function api(path, { method = "GET", body, headers = {} } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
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
  if (!response.ok) {
    notifySessionExpired(path, response);
    throw new ApiError(await readError(response), response.status);
  }

  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : response.text();
}

export async function apiBlob(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    notifySessionExpired(path, response);
    throw new ApiError(await readError(response), response.status);
  }
  return response.blob();
}
