
import { apiRequest } from "./client";

export async function listStories() {
  return apiRequest("/stories");
}

export async function storyDetail(id) {
  return apiRequest(`/stories/${id}`);
}

export async function adminListStories() {
  return apiRequest("/admin/stories", {
    auth: true,
  });
}

export async function adminCreateStory(payload) {
  return apiRequest("/admin/stories", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateStory(id, payload) {
  return apiRequest(`/admin/stories/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteStory(id) {
  return apiRequest(`/admin/stories/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function adminStats() {
  return apiRequest("/admin/stats", {
    auth: true,
  });
}