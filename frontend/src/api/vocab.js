import {
  apiRequest,
  createQueryString,
} from "./client";

export async function adminList(pos) {
  return apiRequest(
    `/admin/vocab${createQueryString({ pos })}`,
    { auth: true },
  );
}

export async function adminCreate(payload) {
  return apiRequest("/admin/vocab", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminUpdate(id, payload) {
  return apiRequest(`/admin/vocab/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminDelete(id) {
  return apiRequest(`/admin/vocab/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function learnRandom({ pos, limit } = {}) {
  return apiRequest(
    `/vocab${createQueryString({ pos, limit })}`,
  );
}

export async function learnDaily({ pos, n } = {}) {
  return apiRequest(
    `/vocab/daily${createQueryString({ pos, n })}`,
  );
}

export async function searchVocab(
  query,
  direction = "de-en",
) {
  return apiRequest(
    `/vocab/search${createQueryString({
      q: query,
      direction,
    })}`,
  );
}

export async function vocabByLetter(letter) {
  return apiRequest(
    `/vocab/browse${createQueryString({ letter })}`,
  );
}

export async function vocabDetail(id) {
  return apiRequest(`/vocab/${id}`);
}

export async function adminSearchVocab(
  query,
  limit = 20,
) {
  return apiRequest(
    `/admin/vocab/search${createQueryString({
      q: query,
      limit,
    })}`,
    { auth: true },
  );
}
