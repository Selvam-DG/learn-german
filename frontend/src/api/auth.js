
import {
  apiRequest,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  getToken,
  isLoggedIn,
  refreshAccessToken,
  setTokens,
} from "./client";

export {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  getToken,
  isLoggedIn,
  refreshAccessToken,
  setTokens,
};

export async function login(username, password) {
  const data = await apiRequest("/admin/login", {
    method: "POST",
    body: JSON.stringify({
      username,
      password,
    }),
  });

  setTokens(data);

  return data;
}

export function logout() {
  clearTokens();

  if (typeof window !== "undefined") {
    window.location.assign("/login");
  }
}