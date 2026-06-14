const API = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
console.log(API);
export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "ApiError";
    this.status = options.status || 0;
    this.fields = options.fields || {};
    this.data = options.data || null;
  }
}

export function getAccessToken() {
  return localStorage.getItem("access_token");
}

export function getRefreshToken() {
  return localStorage.getItem("refresh_token");
}

export function setTokens({ access_token, refresh_token }) {
  if (access_token) {
    localStorage.setItem("access_token", access_token);
  }

  if (refresh_token) {
    localStorage.setItem("refresh_token", refresh_token);
  }
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("token");
}

export function getToken() {
  return getAccessToken();
}

export function isLoggedIn() {
  return Boolean(getAccessToken() || getRefreshToken());
}

function makeUrl(path) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${API}${normalizedPath}`;
}

async function parseResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => ({}));
  }

  const text = await response.text().catch(() => "");

  return text ? { error: text } : {};
}

function redirectToLogin() {
  clearTokens();

  if (
    typeof window !== "undefined" &&
    window.location.pathname !== "/login"
  ) {
    window.location.assign("/login");
  }
}

export async function refreshAccessToken() {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new ApiError("No refresh token available.");
  }

  const response = await fetch(makeUrl("/admin/refresh"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${refreshToken}`,
    },
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    clearTokens();

    throw new ApiError(
      data?.error || data?.msg || "Refresh failed.",
      {
        status: response.status,
        data,
      },
    );
  }

  setTokens({
    access_token: data.access_token,
  });

  return data.access_token;
}

export async function apiRequest(
  path,
  {
    auth = false,
    retry = true,
    headers: suppliedHeaders,
    ...options
  } = {},
) {
  const headers = new Headers(suppliedHeaders || {});

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const accessToken = getAccessToken();

    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  let response = await fetch(makeUrl(path), {
    ...options,
    headers,
  });

  if (auth && response.status === 401 && retry) {
    try {
      const newAccessToken = await refreshAccessToken();

      headers.set("Authorization", `Bearer ${newAccessToken}`);

      response = await fetch(makeUrl(path), {
        ...options,
        headers,
      });
    } catch {
      redirectToLogin();

      throw new ApiError(
        "Session expired. Please log in again.",
        { status: 401 },
      );
    }
  }

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new ApiError(
      data?.error ||
        data?.msg ||
        `Request failed with status ${response.status}.`,
      {
        status: response.status,
        fields: data?.fields || {},
        data,
      },
    );
  }

  return data;
}

export function createQueryString(values = {}) {
  const query = new URLSearchParams();

  Object.entries(values).forEach(([key, value]) => {
    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return;
    }

    query.set(key, String(value));
  });

  const result = query.toString();

  return result ? `?${result}` : "";
}
